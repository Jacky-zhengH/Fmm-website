import { json, submissionsEnabled } from '../../_shared/guestbook.js'

export function onRequestGet({ request, env }) {
  if (!submissionsEnabled(env) || new URL(request.url).hostname !== env.TURNSTILE_HOSTNAME) {
    return json({ enabled: false })
  }
  return json({ enabled: true, siteKey: env.TURNSTILE_SITE_KEY })
}
