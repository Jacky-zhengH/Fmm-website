const maxAssertionLength = 12000
const keyCacheLifetime = 5 * 60 * 1000
const keyAlgorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

function configuredIssuer(value) {
  if (typeof value !== 'string') return undefined
  const issuer = value.trim().toLowerCase().replace(/\/$/, '')
  return /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) ? issuer : undefined
}

function emailAddress(value) {
  if (typeof value !== 'string') return undefined
  const email = value.trim().toLowerCase()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : undefined
}

function bytes(part) {
  if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error('Invalid base64url')
  return Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0))
}

function objectFromPart(part) {
  const value = JSON.parse(decoder.decode(bytes(part)))
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid JWT object')
  return value
}

export function createAccessVerifier(fetchKeys = (...args) => fetch(...args), clock = Date.now) {
  const keySets = new Map()

  async function signingKey(issuer, keyId, now) {
    const cached = keySets.get(issuer)
    if (cached && cached.expiresAt > now && cached.keys.has(keyId)) return cached.keys.get(keyId)

    const response = await fetchKeys(`${issuer}/cdn-cgi/access/certs`, {
      redirect: 'manual',
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error('Access certificates unavailable')
    const { keys } = await response.json()
    if (!Array.isArray(keys) || keys.length === 0) throw new Error('Access certificates unavailable')
    const validKeys = new Map()
    for (const key of keys) {
      if (key?.kty !== 'RSA' || key.alg !== 'RS256' || key.use !== 'sig' || typeof key.kid !== 'string') continue
      validKeys.set(key.kid, await crypto.subtle.importKey('jwk', key, keyAlgorithm, false, ['verify']))
    }
    if (!validKeys.size) throw new Error('Access certificates unavailable')
    keySets.set(issuer, { keys: validKeys, expiresAt: now + keyCacheLifetime })
    return validKeys.get(keyId)
  }

  return async function verifyAccess(request, env) {
    const issuer = configuredIssuer(env.ACCESS_TEAM_DOMAIN)
    const audience = typeof env.ACCESS_AUD === 'string' ? env.ACCESS_AUD.trim() : ''
    const owner = emailAddress(env.OWNER_EMAIL)
    const streamer = emailAddress(env.STREAMER_EMAIL)
    if (!issuer || !audience || !owner || !streamer || owner === streamer) return { status: 503 }

    const assertion = request.headers.get('Cf-Access-Jwt-Assertion')
    if (!assertion || assertion.length > maxAssertionLength) return { status: 401 }
    const parts = assertion.split('.')
    if (parts.length !== 3) return { status: 401 }
    const [encodedHeader, encodedPayload, encodedSignature] = parts
    let header, payload, signature
    try {
      header = objectFromPart(encodedHeader)
      payload = objectFromPart(encodedPayload)
      signature = bytes(encodedSignature)
    } catch {
      return { status: 401 }
    }

    const now = clock()
    const seconds = Math.floor(now / 1000)
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
    if (header.alg !== 'RS256' || header.crit !== undefined || typeof header.kid !== 'string' || !header.kid ||
        payload.iss !== issuer || !audiences.includes(audience) ||
        !Number.isSafeInteger(payload.exp) || payload.exp <= seconds ||
        (payload.nbf !== undefined && (!Number.isSafeInteger(payload.nbf) || payload.nbf > seconds))) {
      return { status: 401 }
    }

    let key
    try {
      key = await signingKey(issuer, header.kid, now)
    } catch {
      return { status: 503 }
    }
    if (!key || !await crypto.subtle.verify(keyAlgorithm, key, signature, encoder.encode(`${encodedHeader}.${encodedPayload}`))) {
      return { status: 401 }
    }

    const email = emailAddress(payload.email)
    if (email === owner) return { role: 'owner' }
    if (email === streamer) return { role: 'streamer' }
    return { status: 403 }
  }
}
