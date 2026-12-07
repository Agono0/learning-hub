/**
 * Contact-property comparison (DBS-117): URL, email and phone values are compared after a
 * type-specific normalization, so `example.com/page` finds a URL stored with its scheme and path.
 * Only the comparison normalizes; the stored string and what a reader sees are untouched.
 *
 * The rules are numbered as the spec numbers them:
 * 1. URL: scheme and host lowercased, default ports dropped, a trailing slash on a bare path
 *    ignored.
 * 2. Email: the domain is lowercased and the local part keeps its case, because some systems treat
 *    the local part as case-sensitive.
 * 3. Phone: spaces, dashes and parentheses stripped and a leading plus kept; country codes are
 *    never guessed.
 * 4. `contains` compares the normalized stored form, which is what makes rule 1 worth having.
 * 5. A value that does not parse is compared as raw text, so import junk still matches what
 *    someone typed.
 * 6. Emptiness is not decided here: `contact.is_empty` and `contact.is_not_empty` go through the
 *    same classifier every other type uses (DBS-124).
 */

export type ContactKind = 'url' | 'email' | 'phone'

const URL_SHAPE = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/?#]*)(.*)$/
const PHONE_SHAPE = /^\+?[0-9]+$/

/** Rule 1, with rule 5 as the fallback: an unparseable value is compared as it was stored. */
export function normalizeUrl(raw: string): string {
  const text = raw.trim()
  const match = URL_SHAPE.exec(text)
  if (!match) return text
  const scheme = match[1]!.toLowerCase()
  const authority = match[2]!
  const rest = match[3]!
  const at = authority.lastIndexOf('@')
  const userinfo = at === -1 ? '' : authority.slice(0, at + 1)
  const hostPort = at === -1 ? authority : authority.slice(at + 1)
  const portAt = hostPort.lastIndexOf(':')
  const host = (portAt === -1 ? hostPort : hostPort.slice(0, portAt)).toLowerCase()
  const port = portAt === -1 ? '' : hostPort.slice(portAt + 1)
  const defaultPort = (scheme === 'http' && port === '80') || (scheme === 'https' && port === '443')
  const tail = rest === '/' ? '' : rest
  return `${scheme}://${userinfo}${host}${port === '' || defaultPort ? '' : `:${port}`}${tail}`
}

/** Rule 2, with rule 5 as the fallback. */
export function normalizeEmail(raw: string): string {
  const text = raw.trim()
  const at = text.lastIndexOf('@')
  if (at <= 0 || at === text.length - 1) return text
  return `${text.slice(0, at)}@${text.slice(at + 1).toLowerCase()}`
}

/** Rule 3, with rule 5 as the fallback: anything that is not digits and a plus stays raw. */
export function normalizePhone(raw: string): string {
  const text = raw.trim()
  const stripped = text.replace(/[\s\-()]/g, '')
  return PHONE_SHAPE.test(stripped) ? stripped : text
}

export function normalizeContact(raw: string, kind: ContactKind): string {
  if (kind === 'url') return normalizeUrl(raw)
  if (kind === 'email') return normalizeEmail(raw)
  return normalizePhone(raw)
}

/** The family a property type compares under. `null` means the type is not a contact type. */
export function contactKindFor(type: string): ContactKind | null {
  if (type === 'url') return 'url'
  if (type === 'email') return 'email'
  return null
}

export type ContactMatchMode = 'equals' | 'contains' | 'starts_with' | 'ends_with'

/** Rule 4: both sides are normalized, then compared. Equality stays case-sensitive on an email's
 * local part because rule 2 keeps that part as typed. */
export function contactMatches(
  stored: string,
  operand: string,
  kind: ContactKind,
  mode: ContactMatchMode,
): boolean {
  const left = normalizeContact(stored, kind)
  const right = normalizeContact(operand, kind)
  switch (mode) {
    case 'equals':
      return left === right
    case 'contains':
      return left.includes(right)
    case 'starts_with':
      return left.startsWith(right)
    case 'ends_with':
      return left.endsWith(right)
  }
}
