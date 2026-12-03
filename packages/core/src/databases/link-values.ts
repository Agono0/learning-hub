/**
 * Link values for database cells: URL and email (DBS-016.1 and DBS-016.2).
 *
 * The rules are pure: a raw cell text goes in, a decision comes out. A value that checks out
 * becomes a clickable link with a safe target. A value that does not check out is never dropped:
 * it is kept as the text the person typed, with a warning code the UI shows as a chip, and it gets
 * no target at all. Only `http:` and `https:` targets are ever produced for a URL, and only
 * `mailto:` for an email. Every other scheme (`javascript:`, `data:`, `file:` and the rest) is
 * refused as a link.
 *
 * Phone (DBS-016.3) is not covered here: country-aware formatting needs its own rules and data.
 * The property type itself is not added to `PROPERTY_TYPES` by this module, so the cell editor
 * and the grid do not use these rules yet.
 */

export const LINK_KINDS = ['url', 'email'] as const
export type LinkKind = (typeof LINK_KINDS)[number]

/** Longest web address kept as a link. Longer values are kept as text with a warning. */
export const MAX_URL_LENGTH = 2000
/** Longest email address (RFC 5321 path limit). */
export const MAX_EMAIL_LENGTH = 254

/** Why a value is not a link. `empty` is not a warning: an empty cell simply has no link. */
export type LinkWarning = 'unsafe_scheme' | 'invalid_url' | 'invalid_email' | 'too_long'

export type LinkCheck =
  | { status: 'empty' }
  | {
      status: 'link'
      kind: LinkKind
      /** The trimmed value as stored. */
      value: string
      /** The safe target the cell opens. */
      href: string
    }
  | {
      status: 'text'
      kind: LinkKind
      /** The text the person typed, kept as is (trimmed of outer spaces only). */
      value: string
      /** Always set: the reason the value is shown as plain text with a warning chip. */
      warning: LinkWarning
    }

export type LinkLocale = 'en' | 'ar'

/**
 * The chip text for each warning, in both languages. The wording says what is wrong with the
 * value and that it is kept as text, without repeating an unsafe value back to the reader.
 */
const WARNING_MESSAGES: Record<LinkWarning, Record<LinkLocale, string>> = {
  unsafe_scheme: {
    en: 'This link uses a type that is not allowed. It is kept as text and will not open.',
    ar: 'هذا الرابط من نوع غير مسموح به. يُحفظ كنص ولن يُفتح.',
  },
  invalid_url: {
    en: 'This is not a valid web address. It starts with http:// or https://. It is kept as text.',
    ar: 'هذا ليس عنوان ويب صالحا. يجب أن يبدأ بـ http:// أو https://. يُحفظ كنص.',
  },
  invalid_email: {
    en: 'This is not a valid email address. It is kept as text.',
    ar: 'هذا ليس عنوان بريد إلكترونيا صالحا. يُحفظ كنص.',
  },
  too_long: {
    en: `This value is too long. A web address can be ${MAX_URL_LENGTH} characters at most, an email address ${MAX_EMAIL_LENGTH}. It is kept as text.`,
    ar: `هذه القيمة طويلة جدا. أقصى طول لعنوان الويب ${MAX_URL_LENGTH} حرف، ولعنوان البريد ${MAX_EMAIL_LENGTH} حرفا. تُحفظ كنص.`,
  },
}

export function linkWarningMessage(warning: LinkWarning, locale: LinkLocale): string {
  return WARNING_MESSAGES[warning][locale]
}

const URL_SCHEMES = ['http:', 'https:'] as const
/** Characters that never belong in a typed web address: controls and whitespace inside the value. */
const URL_FORBIDDEN = /[\u0000-\u001f\u007f\s]/
/** A scheme as the start of the text, `name:`. Used to tell a refused scheme from a bad address. */
const SCHEME_PREFIX = /^[a-z][a-z0-9+.-]*:/i

/**
 * Email local part: a conservative subset (letters, digits and `. _ + -`). The characters that
 * change what a `mailto:` link means (`? & = / %` and the rest) are refused, not escaped.
 */
const EMAIL_LOCAL = /^[A-Za-z0-9](?:[A-Za-z0-9._+-]{0,62}[A-Za-z0-9])?$/
const EMAIL_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/
const EMAIL_TLD = /^[A-Za-z]{2,63}$/

function textOf(kind: LinkKind, raw: unknown, warning: LinkWarning): LinkCheck {
  return { status: 'text', kind, value: typeof raw === 'string' ? raw.trim() : '', warning }
}

/** Checks a web address. Only http and https are links; the target is the value itself. */
function checkUrl(trimmed: string): LinkCheck {
  if (trimmed.length > MAX_URL_LENGTH) return textOf('url', trimmed, 'too_long')
  if (URL_FORBIDDEN.test(trimmed)) return textOf('url', trimmed, 'invalid_url')
  const scheme = SCHEME_PREFIX.exec(trimmed)?.[0].toLowerCase()
  if (scheme && !(URL_SCHEMES as readonly string[]).includes(scheme))
    return textOf('url', trimmed, 'unsafe_scheme')
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return textOf('url', trimmed, 'invalid_url')
  }
  if (!(URL_SCHEMES as readonly string[]).includes(url.protocol)) {
    return textOf('url', trimmed, 'unsafe_scheme')
  }
  // A link needs a real host. Embedded credentials are refused: they would show as a plain link.
  if (!url.hostname || url.username || url.password) return textOf('url', trimmed, 'invalid_url')
  return { status: 'link', kind: 'url', value: trimmed, href: url.href }
}

/** Checks an email address for a `mailto:` link. Ascii only; the domain needs a dot and a TLD. */
function checkEmail(trimmed: string): LinkCheck {
  if (trimmed.length > MAX_EMAIL_LENGTH) return textOf('email', trimmed, 'too_long')
  const at = trimmed.indexOf('@')
  if (at <= 0 || trimmed.indexOf('@', at + 1) !== -1)
    return textOf('email', trimmed, 'invalid_email')
  const local = trimmed.slice(0, at)
  const domain = trimmed.slice(at + 1)
  if (!EMAIL_LOCAL.test(local) || local.includes('..'))
    return textOf('email', trimmed, 'invalid_email')
  const labels = domain.split('.')
  if (labels.length < 2 || !labels.every((label) => EMAIL_LABEL.test(label))) {
    return textOf('email', trimmed, 'invalid_email')
  }
  if (!EMAIL_TLD.test(labels[labels.length - 1] ?? ''))
    return textOf('email', trimmed, 'invalid_email')
  return { status: 'link', kind: 'email', value: trimmed, href: `mailto:${trimmed}` }
}

/**
 * Checks one raw cell text for a link kind. An empty or whitespace-only value is `empty`, which is
 * not a warning. Anything that is not a safe link is `text` with the reason, never silently dropped.
 */
export function checkLinkValue(kind: LinkKind, raw: unknown): LinkCheck {
  if (typeof raw !== 'string')
    return textOf(kind, raw, kind === 'url' ? 'invalid_url' : 'invalid_email')
  const trimmed = raw.trim()
  if (trimmed === '') return { status: 'empty' }
  if (kind === 'email') return checkEmail(trimmed)
  return checkUrl(trimmed)
}

/** The target to open for a stored value, or `null` when the value is not a safe link. */
export function linkHref(kind: LinkKind, raw: unknown): string | null {
  const check = checkLinkValue(kind, raw)
  return check.status === 'link' ? check.href : null
}
