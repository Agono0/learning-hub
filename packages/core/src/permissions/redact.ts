/**
 * One redaction pass for logs and error payloads (PRM-078). It runs at the boundary, not at
 * each call site: whatever a caller hands to the logger or the error screen goes through here
 * first, so a token cannot leak because someone forgot one `delete`.
 *
 * Covered: the ten key names in {@link SECRET_KEYS}, in headers, in a query string and in a
 * nested body, plus absolute paths in a stack trace (rule 4).
 */
export const REDACTED = '[redacted]'

/** Key names whose value never leaves the process. Matched case-insensitively, as a substring. */
export const SECRET_KEYS = [
  'authorization',
  'cookie',
  'set-cookie',
  'token',
  'api_key',
  'secret',
  'password',
  'passphrase',
  'priv_key',
  'session',
] as const

function isSecretKey(key: string): boolean {
  const k = key.toLowerCase()
  return SECRET_KEYS.some((needle) => k.includes(needle))
}

/** Deep redaction of any value. Objects and arrays are walked; a secret key's value is dropped. */
export function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 8) return REDACTED
  if (Array.isArray(value)) return value.map((v) => redactValue(v, depth + 1))
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = isSecretKey(k) ? REDACTED : redactValue(v, depth + 1)
    }
    return out
  }
  return value
}

/** Headers, as a plain record, with every secret header redacted. */
export function redactHeaders(headers: Record<string, string> | Headers): Record<string, string> {
  const entries =
    headers instanceof Headers ? [...headers.entries()] : Object.entries(headers ?? {})
  const out: Record<string, string> = {}
  for (const [k, v] of entries) out[k] = isSecretKey(k) ? REDACTED : v
  return out
}

/** A URL or query string with every secret parameter's value redacted. */
export function redactQueryString(input: string): string {
  const q = input.indexOf('?')
  // No `?` and no `=` means there is no query here at all: a bare address, not a bare query
  // string. It is returned as it came in, because reading it as a query string would hand back
  // the whole address percent-encoded.
  if (q === -1 && !input.includes('=')) return input
  const base = q === -1 ? '' : input.slice(0, q)
  const query = q === -1 ? input.replace(/^\?/, '') : input.slice(q + 1)
  if (!query) return input
  const params = new URLSearchParams(query)
  for (const key of [...params.keys()]) {
    if (isSecretKey(key)) params.set(key, REDACTED)
  }
  const out = params.toString()
  return q === -1 ? out : `${base}?${out}`
}

/**
 * Free text with the value of a secret-shaped pair replaced: `?token=abc`, `Bearer abc`,
 * `password: hunter2`. Used on an error message before it is echoed, since a message can carry
 * a URL or a header fragment even when no field name says "secret".
 */
export function redactText(text: string): string {
  let out = text.replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, `$1 ${REDACTED}`)
  out = out.replace(
    /\b([a-z0-9_-]*(?:token|secret|api_key|apikey|password|passphrase|session|authorization|cookie)[a-z0-9_-]*)\s*[=:]\s*("[^"]*"|'[^']*'|[^\s&,;]+)/gi,
    `$1=${REDACTED}`,
  )
  return out
}

/** A stack trace with absolute paths reduced to file names (rule 4). */
export function stripAbsolutePaths(stack: string): string {
  return stack.replace(/(?:\/[^\s()/:]+)+\/([^\s()/:]+)/g, '$1')
}

/** What the error screen and the log get: a code and a catalog key, never the raw message. */
export interface SafeError {
  code: string
  messageKey: string
}

export function safeError(err: unknown): SafeError {
  const name = err instanceof Error && err.name ? err.name : 'Error'
  return { code: name, messageKey: 'error.unexpected' }
}
