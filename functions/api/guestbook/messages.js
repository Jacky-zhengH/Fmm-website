import { json, messageIdPattern, submissionsEnabled } from '../../_shared/guestbook.js'

const pageSize = 12
const maxRequestBytes = 16 * 1024
const rateWindowMs = 10 * 60 * 1000
const maxAttempts = 5
const encoder = new TextEncoder()

function cursorFrom(query) {
  if (query === null) return null
  const match = /^(\d{1,16}):(.+)$/.exec(query)
  if (!match || !messageIdPattern.test(match[2])) return undefined
  const time = Number(match[1])
  return Number.isSafeInteger(time) && time <= 8.64e15 ? { time, id: match[2] } : undefined
}

export async function onRequestGet({ request, env }) {
  if (!submissionsEnabled(env)) return json({ messages: [], nextCursor: null })
  const cursor = cursorFrom(new URL(request.url).searchParams.get('cursor'))
  if (cursor === undefined) return json({ error: 'invalid_cursor' }, 400)

  try {
    const statement = env.GUESTBOOK_DB.prepare(`
      SELECT id, nickname, body, created_at
      FROM guestbook_messages
      WHERE visibility = 'public' AND state = 'published'
      ${cursor ? 'AND (created_at, id) < (?, ?)' : ''}
      ORDER BY created_at DESC, id DESC LIMIT ?
    `)
    const bindings = cursor ? [cursor.time, cursor.id, pageSize + 1] : [pageSize + 1]
    const { results } = await statement.bind(...bindings).all()
    const entries = results.slice(0, pageSize)
    const last = entries.at(-1)
    return json({
      messages: entries.map(entry => ({
        id: entry.id,
        nickname: entry.nickname,
        body: entry.body,
        createdAt: new Date(entry.created_at).toISOString(),
      })),
      nextCursor: results.length > pageSize && last ? `${last.created_at}:${last.id}` : null,
    })
  } catch {
    return json({ error: 'unavailable' }, 503)
  }
}

async function readLimitedJson(request) {
  if (Number(request.headers.get('Content-Length')) > maxRequestBytes) return { tooLarge: true }
  if (!request.body) return { value: null }

  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let text = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxRequestBytes) {
        await reader.cancel().catch(() => {})
        return { tooLarge: true }
      }
      text += decoder.decode(value, { stream: true })
    }
    return { value: JSON.parse(text + decoder.decode()) }
  } catch {
    return { value: null }
  } finally {
    reader.releaseLock()
  }
}

function submissionFrom(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const { nickname = '', body, visibility, requestId, turnstileToken } = value
  if (typeof nickname !== 'string' || typeof body !== 'string' || typeof requestId !== 'string' ||
      (visibility !== 'private' && visibility !== 'public') || !messageIdPattern.test(requestId) ||
      typeof turnstileToken !== 'string' || turnstileToken.length > 2048) return undefined

  const name = nickname.trim()
  const message = body.replace(/\r\n?/g, '\n').trim()
  if (!message || [...message].length > 500 || [...name].length > 40 ||
      /[\u0000-\u001f\u007f]/.test(name) || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(message)) return undefined
  return { nickname: name, body: message, visibility, requestId, turnstileToken }
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
}

async function fingerprint(key, purpose, value) {
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`${purpose}\n${value}`))
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function existingSubmission(db, id, hash, state) {
  const row = await db.prepare('SELECT submission_fingerprint FROM guestbook_messages WHERE id = ?').bind(id).first()
  if (!row) return undefined
  return row.submission_fingerprint === hash ? json({ status: state }) : json({ error: 'conflict' }, 409)
}

async function attemptAllowed(db, start, hash) {
  const [quota] = await db.batch([
    db.prepare(`
      INSERT INTO guestbook_rate_limits (window_start, fingerprint, attempts) VALUES (?, ?, 1)
      ON CONFLICT (window_start, fingerprint) DO UPDATE SET attempts = attempts + 1
      WHERE attempts < ? RETURNING attempts
    `).bind(start, hash, maxAttempts),
    db.prepare('DELETE FROM guestbook_rate_limits WHERE window_start < ?').bind(start - rateWindowMs),
  ])
  return quota.results.length > 0
}

async function verifyTurnstile(env, token) {
  if (!token) return false
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
    signal: AbortSignal.timeout(6000),
  })
  if (!response.ok) throw new Error('Turnstile unavailable')
  const result = await response.json()
  return result.success === true && result.hostname === env.TURNSTILE_HOSTNAME && result.action === 'guestbook'
}

export async function onRequestPost({ request, env }) {
  if (!submissionsEnabled(env)) return json({ error: 'disabled' }, 503)
  const url = new URL(request.url)
  if (request.headers.get('Origin') !== url.origin || url.hostname !== env.TURNSTILE_HOSTNAME) {
    return json({ error: 'origin' }, 403)
  }
  const contentType = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  if (contentType !== 'application/json') return json({ error: 'unsupported_content_type' }, 415)
  const parsed = await readLimitedJson(request)
  if (parsed.tooLarge) return json({ error: 'too_large' }, 413)
  const submission = submissionFrom(parsed.value)
  if (!submission) return json({ error: 'invalid_message' }, 400)

  const { requestId, nickname, body, visibility, turnstileToken } = submission
  const state = visibility === 'public' ? 'pending' : 'received'
  const db = env.GUESTBOOK_DB
  try {
    const key = await hmacKey(env.GUESTBOOK_RATE_SECRET)
    const hash = await fingerprint(key, 'submission', JSON.stringify([requestId, nickname, body, visibility]))
    const prior = await existingSubmission(db, requestId, hash, state)
    if (prior) return prior

    const submittedAt = Date.now()
    const windowStart = submittedAt - (submittedAt % rateWindowMs)
    const source = request.headers.get('CF-Connecting-IP') || 'unknown'
    const rateHash = await fingerprint(key, 'rate', `${windowStart}\n${source}`)
    if (!await attemptAllowed(db, windowStart, rateHash)) {
      const retryAfter = Math.ceil((windowStart + rateWindowMs - submittedAt) / 1000)
      return json({ error: 'rate_limit' }, 429, { 'Retry-After': String(retryAfter) })
    }
    if (!await verifyTurnstile(env, turnstileToken)) return json({ error: 'verification_failed' }, 403)

    const inserted = await db.prepare(`
      INSERT INTO guestbook_messages (id, nickname, body, visibility, state, created_at, updated_at, submission_fingerprint)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING RETURNING id
    `).bind(requestId, nickname, body, visibility, state, submittedAt, submittedAt, hash).first()
    if (inserted) return json({ status: state }, 201)
    return await existingSubmission(db, requestId, hash, state) ?? json({ error: 'unavailable' }, 503)
  } catch {
    return json({ error: 'unavailable' }, 503)
  }
}
