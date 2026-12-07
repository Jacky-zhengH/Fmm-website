import { createAccessVerifier } from './access.mjs'
import { inboxPage } from './page.mjs'

const messageId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const messageFields = 'id, nickname, body, visibility, state, created_at AS createdAt, updated_at AS updatedAt'
const pageSize = 20
const headers = {
  'Cache-Control': 'private, no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
}

function json(value, status = 200, extraHeaders) {
  return Response.json(value, { status, headers: { ...headers, ...extraHeaders } })
}

function error(status, code, extraHeaders) {
  return json({ error: code }, status, extraHeaders)
}

async function listMessages(db, url, role) {
  const cursor = url.searchParams.get('cursor')
  const [time, id, extra] = cursor?.split('.') ?? []
  const createdAt = Number(time)
  if (cursor !== null && (extra !== undefined || !messageId.test(id ?? '') || !/^\d+$/.test(time ?? '') ||
      !Number.isSafeInteger(createdAt))) return error(400, 'invalid_cursor')

  const select = `SELECT ${messageFields} FROM guestbook_messages`
  const order = 'ORDER BY created_at DESC, id DESC LIMIT ?'
  const query = cursor === null
    ? db.prepare(`${select} ${order}`).bind(pageSize + 1)
    : db.prepare(`${select} WHERE (created_at, id) < (?, ?) ${order}`).bind(createdAt, id, pageSize + 1)
  const { results } = await query.all()
  const messages = results.slice(0, pageSize)
  const last = messages.at(-1)
  const nextCursor = last && results.length > pageSize ? `${last.createdAt}.${last.id}` : null
  return json({ role, messages, nextCursor })
}

async function moderateMessage(db, url, request, id) {
  if (!messageId.test(id)) return error(404, 'not_found')
  if (request.headers.get('Origin') !== url.origin) return error(403, 'forbidden_origin')
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) {
    return error(415, 'invalid_content_type')
  }

  const body = await request.json().catch(() => null)
  const state = body?.state
  if (state !== 'published' && state !== 'hidden') return error(400, 'invalid_state')

  const { meta } = await db.prepare(`
    UPDATE guestbook_messages
    SET state = ?, updated_at = ?
    WHERE id = ? AND visibility = 'public' AND (
      (? = 'published' AND state IN ('pending', 'hidden')) OR
      (? = 'hidden' AND state = 'published')
    )
  `).bind(state, Date.now(), id, state, state).run()

  return meta.changes === 1 ? json({ id, state }) : error(409, 'invalid_transition')
}

async function exportMessages(db) {
  const exportedAt = new Date().toISOString()
  const { results: messages } = await db.prepare(`
    SELECT ${messageFields} FROM guestbook_messages ORDER BY created_at DESC, id DESC
  `).all()
  return json({ version: 1, exportedAt, messages }, 200, {
    'Content-Disposition': `attachment; filename="guestbook-${exportedAt.slice(0, 10)}.json"`,
  })
}

export function createInboxHandler(verifyAccess = createAccessVerifier()) {
  return async function handleInbox(request, env) {
    const { role, status } = await verifyAccess(request, env)
    if (status === 401) return error(401, 'unauthorized')
    if (status === 403) return error(403, 'forbidden')
    if (!role || !env.GUESTBOOK_DB) return error(503, 'unavailable')

    const url = new URL(request.url)
    const method = request.method
    try {
      if (url.pathname === '/') {
        if (method !== 'GET') return error(405, 'method_not_allowed', { Allow: 'GET' })
        const nonce = crypto.randomUUID()
        return new Response(inboxPage(nonce, role), {
          headers: {
            ...headers,
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Security-Policy': `${headers['Content-Security-Policy']}; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'`,
          },
        })
      }

      if (url.pathname === '/api/messages') {
        if (method !== 'GET') return error(405, 'method_not_allowed', { Allow: 'GET' })
        return await listMessages(env.GUESTBOOK_DB, url, role)
      }

      if (url.pathname === '/api/export') {
        if (role !== 'owner') return error(403, 'forbidden')
        if (method !== 'GET') return error(405, 'method_not_allowed', { Allow: 'GET' })
        return await exportMessages(env.GUESTBOOK_DB)
      }

      const target = /^\/api\/messages\/([^/]+)$/.exec(url.pathname)
      if (target) {
        if (role !== 'owner') return error(403, 'forbidden')
        if (method !== 'PATCH') return error(405, 'method_not_allowed', { Allow: 'PATCH' })
        return await moderateMessage(env.GUESTBOOK_DB, url, request, target[1])
      }

      return error(404, 'not_found')
    } catch {
      return error(503, 'unavailable')
    }
  }
}

export default { fetch: createInboxHandler() }
