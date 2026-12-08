export const messageIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export function submissionsEnabled(env) {
  return env.GUESTBOOK_ENABLED === 'true' && Boolean(
    env.GUESTBOOK_DB && env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY &&
    env.TURNSTILE_HOSTNAME && env.GUESTBOOK_RATE_SECRET,
  )
}

export function json(payload, status = 200, headers = {}) {
  return Response.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  })
}
