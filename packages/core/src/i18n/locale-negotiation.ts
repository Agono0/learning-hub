/**
 * Learning HUB: locale resolution and Accept-Language matching (FMT-005,
 * FMT-006). The fallback steps follow the ICU order: drop the variant, the
 * country, the script, then use the default. Unicode keywords such as the
 * numbering system survive every step except the default.
 */

export interface LocaleParts {
  language: string
  script?: string
  region?: string
  variants: string[]
  /** The `-u-...` extension as written, lowercase, or an empty string. */
  keywords: string
}

const TAG =
  /^([a-z]{2,3})(?:-([a-z]{4}))?(?:-([a-z]{2}|\d{3}))?((?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*)((?:-u(?:-[a-z\d]{2,8})+)?)$/

/** Splits a BCP 47 tag, or returns null when it is not well formed. */
export function parseLocaleTag(tag: string): LocaleParts | null {
  const m = TAG.exec(tag.trim().replace(/_/g, '-').toLowerCase())
  if (!m) return null
  return {
    language: m[1]!,
    script: m[2] ? m[2][0]!.toUpperCase() + m[2].slice(1) : undefined,
    region: m[3] ? m[3].toUpperCase() : undefined,
    variants: m[4] ? m[4].slice(1).split('-') : [],
    keywords: m[5] ?? '',
  }
}

function build(p: LocaleParts, keywords: boolean): string {
  return (
    [p.language, p.script, p.region, ...p.variants].filter(Boolean).join('-') +
    (keywords ? p.keywords : '')
  )
}

/**
 * The candidates to try for a tag, in ICU order, ending at the default locale
 * (FMT-005 rule 1). Keywords stay on every step before the default (rule 2).
 * A tag that is not well formed gives just the default.
 */
export function fallbackSteps(tag: string, defaultLocale = 'en'): string[] {
  const p = parseLocaleTag(tag)
  if (!p) return [defaultLocale]
  const steps: string[] = []
  const add = (parts: LocaleParts) => {
    const value = build(parts, true)
    if (!steps.includes(value)) steps.push(value)
  }
  add(p)
  if (p.variants.length > 0) add({ ...p, variants: [] })
  if (p.region) add({ ...p, variants: [], region: undefined })
  if (p.script) add({ ...p, variants: [], region: undefined, script: undefined })
  if (!steps.includes(defaultLocale)) steps.push(defaultLocale)
  return steps
}

export interface ResolvedLocale {
  requested: string
  /** The supported locale whose data renders, without keywords. */
  valid: string
  /** `valid` plus the keywords the request carried. */
  actual: string
  /** True when nothing matched and the default was used: log it, never an error page (rule 5). */
  fellBack: boolean
}

/**
 * Resolves a request against the supported list. ar-EG-u-nu-latn on a list
 * that has ar-EG keeps the Egyptian data and the Latin digits (rule 4). The
 * result names the valid and the actual locale for dev responses (rule 3).
 */
export function resolveLocale(
  requested: string,
  supported: readonly string[],
  defaultLocale = 'en',
): ResolvedLocale {
  const p = parseLocaleTag(requested)
  const have = new Map(supported.map((s) => [s.toLowerCase(), s]))
  if (p) {
    for (const step of fallbackSteps(requested, defaultLocale)) {
      const bare = step.replace(/-u(-[a-z\d]{2,8})+$/i, '')
      const hit = have.get(bare.toLowerCase())
      if (hit && bare.toLowerCase() !== defaultLocale.toLowerCase()) {
        return { requested, valid: hit, actual: hit + p.keywords, fellBack: false }
      }
    }
  }
  return {
    requested,
    valid: defaultLocale,
    actual: defaultLocale,
    fellBack: !(p && p.language === defaultLocale.toLowerCase()),
  }
}

export interface LanguageRange {
  tag: string
  q: number
}

/** Parses an Accept-Language header: highest q first, equal q keep header order, q=0 and bad tags dropped. */
export function parseAcceptLanguage(header: string): LanguageRange[] {
  const out: (LanguageRange & { i: number })[] = []
  header.split(',').forEach((part, i) => {
    const [tagRaw, ...params] = part.trim().split(';')
    const tag = (tagRaw ?? '').trim()
    if (tag === '' || tag === '*') return
    const qParam = params.map((s) => s.trim()).find((s) => /^q=/i.test(s))
    const q = qParam === undefined ? 1 : Number(qParam.slice(2))
    if (!Number.isFinite(q) || q <= 0 || q > 1 || parseLocaleTag(tag) === null) return
    out.push({ tag, q, i })
  })
  return out.sort((a, b) => b.q - a.q || a.i - b.i).map(({ tag, q }) => ({ tag, q }))
}

/**
 * The supported locale for a header. Each preference is tried down its own
 * chain before the next preference, so a supported match beats a closer
 * unsupported one (FMT-006 rule 2). No match gives the default.
 */
export function matchAcceptLanguage(
  header: string,
  supported: readonly string[],
  defaultLocale = 'en',
): string {
  for (const { tag } of parseAcceptLanguage(header)) {
    const r = resolveLocale(tag, supported, defaultLocale)
    if (!r.fellBack && r.valid.toLowerCase() !== defaultLocale.toLowerCase()) return r.valid
    if (
      r.valid.toLowerCase() === defaultLocale.toLowerCase() &&
      parseLocaleTag(tag)?.language === defaultLocale.toLowerCase()
    ) {
      return r.valid
    }
  }
  return defaultLocale
}

/** The header only suggests a first-visit locale: a saved explicit choice always wins (FMT-006 rule 3). */
export function initialLocale(
  explicit: string | null | undefined,
  header: string,
  supported: readonly string[],
  defaultLocale = 'en',
): string {
  if (explicit && supported.some((s) => s.toLowerCase() === explicit.toLowerCase())) return explicit
  return matchAcceptLanguage(header, supported, defaultLocale)
}
