import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { onRequestGet as config } from '../functions/api/guestbook/config.js'
import { onRequestGet as listMessages, onRequestPost as submit } from '../functions/api/guestbook/messages.js'

const base = 'https://board.example.test'
const endpoint = `${base}/api/guestbook/messages`
const migration = readFileSync(new URL('../migrations/0001_guestbook.sql', import.meta.url), 'utf8')

function database(t) {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(migration)
  t.after(() => sqlite.close())
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql)
      return {
        bind(...arguments_) {
          return {
            async first() { return statement.get(...arguments_) ?? null },
            async all() { return { results: statement.all(...arguments_) } },
          }
        },
      }
    },
    async batch(statements) {
      sqlite.exec('BEGIN')
      try {
        const rows = []
        for (const statement of statements) rows.push(await statement.all())
        sqlite.exec('COMMIT')
        return rows
      } catch (error) {
        sqlite.exec('ROLLBACK')
        throw error
      }
    },
  }
}

function environment(t) {
  return {
    GUESTBOOK_DB: database(t),
    GUESTBOOK_ENABLED: 'true',
    GUESTBOOK_RATE_SECRET: 'test-secret-rate-key',
    TURNSTILE_SITE_KEY: 'test-key',
    TURNSTILE_SECRET_KEY: 'test-secret',
    TURNSTILE_HOSTNAME: new URL(base).hostname,
  }
}

function payload(values = {}) {
  return { body: '海风依旧温柔', nickname: '', requestId: crypto.randomUUID(), visibility: 'private', turnstileToken: 'token-demo', ...values }
}

function post(body, overrides = {}) {
  return new Request(endpoint, {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.71', ...overrides },
    body: JSON.stringify(body),
  })
}

function turnstile(t, values = {}) {
  return t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.equal(options.method, 'POST')
    assert.equal(JSON.parse(options.body).secret, 'test-secret')
    return Response.json({ success: true, hostname: new URL(base).hostname, action: 'guestbook', ...values })
  })
}

test('guestbook is unavailable until configured and on the selected hostname', async t => {
  const env = environment(t)
  const request = new Request(`${base}/api/guestbook/config`)
  assert.deepEqual(await config({ request, env }).json(), { enabled: true, siteKey: 'test-key' })
  assert.deepEqual(await config({ request, env: { ...env, TURNSTILE_SECRET_KEY: undefined } }).json(), { enabled: false })
  assert.deepEqual(await config({ request: new Request('https://alias.example.test/api/guestbook/config'), env }).json(), { enabled: false })

  env.GUESTBOOK_ENABLED = 'false'
  const response = await submit({ request: post(payload()), env })
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { error: 'disabled' })
})

test('public visibility requires both consent and approval', async t => {
  const env = environment(t)
  turnstile(t)
  const privateNote = payload()
  const publicNote = payload({ visibility: 'public', nickname: '夜航者' })
  for (const note of [privateNote, publicNote]) {
    const response = await submit({ request: post(note), env })
    assert.equal(response.status, 201)
    assert.deepEqual(await response.json(), { status: note.visibility === 'private' ? 'received' : 'pending' })
  }
  assert.deepEqual(await (await listMessages({ request: new Request(endpoint), env })).json(), { messages: [], nextCursor: null })
  const publish = env.GUESTBOOK_DB.prepare("UPDATE guestbook_messages SET state = 'published' WHERE id = ? RETURNING id")
  await assert.rejects(publish.bind(privateNote.requestId).first(), /CHECK constraint/)
  await publish.bind(publicNote.requestId).first()
  const response = await listMessages({ request: new Request(endpoint), env })
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  const list = (await response.json()).messages
  assert.equal(list.length, 1)
  assert.equal(list[0].id, publicNote.requestId)
  assert.deepEqual(Object.keys(list[0]), ['id', 'nickname', 'body', 'createdAt'])
  await env.GUESTBOOK_DB.prepare("UPDATE guestbook_messages SET state = 'hidden' WHERE id = ? RETURNING id").bind(publicNote.requestId).first()
  assert.deepEqual(await (await listMessages({ request: new Request(endpoint), env })).json(), { messages: [], nextCursor: null })
})

test('rejects incorrect origins, content, oversize requests and Turnstile claims', async t => {
  const env = environment(t)
  const verify = turnstile(t, { action: 'elsewhere' })
  assert.equal((await submit({ request: post(payload(), { Origin: 'https://other.example.test' }), env })).status, 403)
  assert.equal((await submit({ request: post(payload(), { 'Content-Type': 'text/plain' }), env })).status, 415)
  assert.equal((await submit({ request: post(payload({ body: '🌙'.repeat(501) })), env })).status, 400)
  assert.equal((await submit({ request: post(payload({ body: '字'.repeat(18_000) })), env })).status, 413)
  assert.equal(verify.mock.callCount(), 0)
  const response = await submit({ request: post(payload()), env })
  assert.equal(response.status, 403)
  assert.deepEqual(await response.json(), { error: 'verification_failed' })
})

test('safe retry reuses a saved request ID and neither verifies nor creates a second note', async t => {
  const env = environment(t)
  const verify = turnstile(t)
  const note = payload({ visibility: 'public' })
  assert.equal((await submit({ request: post(note), env })).status, 201)
  const replay = await submit({ request: post({ ...note, turnstileToken: '' }), env })
  assert.equal(replay.status, 200)
  assert.deepEqual(await replay.json(), { status: 'pending' })
  assert.equal((await submit({ request: post({ ...note, body: '另外的留言' }), env })).status, 409)
  assert.equal(verify.mock.callCount(), 1)
  assert.equal((await env.GUESTBOOK_DB.prepare('SELECT count(*) AS count FROM guestbook_messages').bind().first()).count, 1)
})

test('rate counter is capped per source and discards the raw address', async t => {
  t.mock.method(Date, 'now', () => 1_234_567_000)
  const env = environment(t)
  const verify = turnstile(t)
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal((await submit({ request: post(payload()), env })).status, 201)
  }
  const denied = await submit({ request: post(payload()), env })
  assert.equal(denied.status, 429)
  assert.equal(verify.mock.callCount(), 5)
  assert.ok(Number(denied.headers.get('Retry-After')) > 0)
  const stored = await env.GUESTBOOK_DB.prepare('SELECT fingerprint, attempts FROM guestbook_rate_limits').bind().first()
  assert.match(stored.fingerprint, /^[0-9a-f]{64}$/)
  assert.equal(stored.attempts, 5)
  assert.equal((await submit({ request: post(payload(), { 'CF-Connecting-IP': '192.0.2.72' }), env })).status, 201)
})

test('public pagination handles equal timestamps without repeating notes', async t => {
  const env = environment(t)
  const insert = env.GUESTBOOK_DB.prepare(`
    INSERT INTO guestbook_messages (id, body, visibility, state, created_at, updated_at, submission_fingerprint)
    VALUES (?, '夜晚的星星', 'public', 'published', 12345, 12345, 'seed') RETURNING id
  `)
  for (let n = 0; n < 15; n++) await insert.bind(crypto.randomUUID()).first()
  const first = await (await listMessages({ request: new Request(endpoint), env })).json()
  assert.equal(first.messages.length, 12)
  const second = await (await listMessages({ request: new Request(`${endpoint}?cursor=${encodeURIComponent(first.nextCursor)}`), env })).json()
  assert.equal(second.messages.length, 3)
  assert.equal(second.nextCursor, null)
  assert.equal(new Set([...first.messages, ...second.messages].map(note => note.id)).size, 15)
})
