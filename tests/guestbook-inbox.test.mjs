import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { Script } from 'node:vm'
import { createAccessVerifier } from '../workers/guestbook-inbox/access.mjs'
import { createInboxHandler } from '../workers/guestbook-inbox/index.mjs'

const env = {
  ACCESS_TEAM_DOMAIN: 'https://guestbook-test.cloudflareaccess.com',
  ACCESS_AUD: 'guestbook-test-audience',
  OWNER_EMAIL: 'owner@example.test',
  STREAMER_EMAIL: 'streamer@example.test',
}
const inboxOrigin = 'https://inbox.example.test'
const now = 1770000000000
const encoder = new TextEncoder()
const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
const keyPair = await crypto.subtle.generateKey({
  ...algorithm, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]),
}, true, ['sign', 'verify'])
const publicKey = { ...await crypto.subtle.exportKey('jwk', keyPair.publicKey), kid: 'test-key', use: 'sig', alg: 'RS256' }

async function token(email, overrides = {}) {
  const header = Buffer.from(JSON.stringify({ kid: 'test-key', alg: 'RS256' })).toString('base64url')
  const claims = {
    iss: env.ACCESS_TEAM_DOMAIN, aud: [env.ACCESS_AUD], email,
    exp: now / 1000 + 60, nbf: now / 1000, ...overrides,
  }
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
  const signature = await crypto.subtle.sign(algorithm, keyPair.privateKey, encoder.encode(`${header}.${payload}`))
  return `${header}.${payload}.${Buffer.from(signature).toString('base64url')}`
}

function request(path, assertion, { method = 'GET', origin = inboxOrigin, body } = {}) {
  const headers = { Origin: origin, 'Content-Type': 'application/json' }
  if (assertion) headers['Cf-Access-Jwt-Assertion'] = assertion
  return new Request(`${inboxOrigin}${path}`, { method, headers, body: body && JSON.stringify(body) })
}

function verifier() {
  return createAccessVerifier(async (url, init) => {
    assert.equal(url, `${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`)
    assert.equal(init.redirect, 'manual')
    return Response.json({ keys: [publicKey] })
  }, () => now)
}

function fixture() {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(readFileSync(new URL('../migrations/0001_guestbook.sql', import.meta.url), 'utf8'))
  return { sqlite, binding: {
    prepare(sql) {
      const statement = sqlite.prepare(sql)
      const query = params => ({
        all: async () => ({ results: statement.all(...params) }),
        run: async () => ({ meta: { changes: Number(statement.run(...params).changes) } }),
      })
      return { ...query([]), bind: (...params) => query(params) }
    },
  } }
}

function insert(sqlite, visibility, state, offset = 0) {
  const id = crypto.randomUUID()
  sqlite.prepare(`INSERT INTO guestbook_messages
    (id, nickname, body, visibility, state, created_at, updated_at, submission_fingerprint)
    VALUES (?, '', '测试留言', ?, ?, ?, ?, ?)`)
    .run(id, visibility, state, now + offset, now + offset, id)
  return id
}

test('Access rejects unverified identity, invalid assertions, and unlisted email', async () => {
  const verify = verifier()
  const unsigned = new Request(inboxOrigin, { headers: { 'Cf-Access-Authenticated-User-Email': env.OWNER_EMAIL } })
  assert.deepEqual(await verify(unsigned, env), { status: 401 })
  for (const claim of [
    { exp: now / 1000 }, { aud: ['other-app'] }, { nbf: now / 1000 + 40 }, { iss: 'https://another.cloudflareaccess.com' },
  ]) {
    assert.deepEqual(await verify(request('/', await token(env.OWNER_EMAIL, claim)), env), { status: 401 })
  }
  const valid = await token(env.OWNER_EMAIL)
  const tampered = `${valid.slice(0, valid.lastIndexOf('.') + 1)}${'A'.repeat(342)}`
  assert.deepEqual(await verify(request('/', tampered), env), { status: 401 })
  assert.deepEqual(await verify(request('/', await token('unknown@example.test')), env), { status: 403 })
  assert.deepEqual(await verify(request('/', valid), { ...env, STREAMER_EMAIL: env.OWNER_EMAIL }), { status: 503 })
  assert.deepEqual(await verify(request('/', await token(' OWNER@EXAMPLE.TEST ')), env), { role: 'owner' })
  assert.deepEqual(await verify(request('/', await token(env.STREAMER_EMAIL)), env), { role: 'streamer' })
})

test('streamer can page all messages, while owner alone can moderate and export', async () => {
  const { sqlite, binding } = fixture()
  try {
    const privateId = insert(sqlite, 'private', 'received')
    const pendingId = insert(sqlite, 'public', 'pending', 100)
    for (let i = 0; i < 22; i++) insert(sqlite, 'private', 'received', -100)
    const handle = createInboxHandler(verifier())
    const bound = { ...env, GUESTBOOK_DB: binding }
    const owner = await token(env.OWNER_EMAIL)
    const streamer = await token(env.STREAMER_EMAIL)
    const patch = (id, assertion, state, origin) => handle(request(`/api/messages/${id}`, assertion, {
      method: 'PATCH', body: { state }, origin,
    }), bound)

    assert.equal((await handle(request('/api/messages'), bound)).status, 401)
    const pageResponse = await handle(request('/', streamer), bound)
    assert.match(pageResponse.headers.get('Cache-Control'), /no-store/)
    const page = await pageResponse.text()
    assert.match(page, /只读访问/)
    assert.doesNotMatch(page, /导出 JSON/)
    new Script(page.match(/<script nonce="[^"]+">([\s\S]+?)<\/script>/)[1])

    const firstResponse = await handle(request('/api/messages', streamer), bound)
    const first = await firstResponse.json()
    assert.equal(first.role, 'streamer')
    assert.equal(first.messages.length, 20)
    assert.equal(first.messages[0].id, pendingId)
    assert.equal(first.messages[1].id, privateId)
    const secondResponse = await handle(request(`/api/messages?cursor=${first.nextCursor}`, streamer), bound)
    const second = await secondResponse.json()
    assert.equal(second.nextCursor, null)
    assert.equal(new Set([...first.messages, ...second.messages].map(message => message.id)).size, 24)
    assert.equal((await handle(request('/api/messages?cursor=', streamer), bound)).status, 400)

    assert.equal((await patch(pendingId, streamer, 'published')).status, 403)
    assert.equal((await patch(pendingId, owner, 'published', 'https://unrelated.example.test')).status, 403)
    assert.equal((await patch(privateId, owner, 'published')).status, 409)
    assert.equal((await patch(pendingId, owner, 'published')).status, 200)
    assert.equal((await patch(pendingId, owner, 'hidden')).status, 200)
    assert.equal((await patch(pendingId, owner, 'hidden')).status, 409)

    assert.equal((await handle(request('/api/export', streamer), bound)).status, 403)
    const response = await handle(request('/api/export', owner), bound)
    assert.match(response.headers.get('Content-Disposition'), /^attachment;/)
    const backup = await response.json()
    assert.equal(backup.messages.length, 24)
    assert.equal(backup.messages[0].state, 'hidden')
    assert.equal(backup.messages[1].state, 'received')
    assert.equal('submission_fingerprint' in backup.messages[0], false)
  } finally {
    sqlite.close()
  }
})
