/**
 * The free text filter, Arabic aware (MKT-040 row 6, MKT-021 acceptance).
 *
 * AS BUILT: the shared normalizer that folds Arabic for search stays in i18n/normalize.ts
 * (normalizeForSearch), and callers keep taking a `(text) => { clean, isClean }` function, so
 * online/index.ts filterContentSafety delegates here and every existing caller is unchanged.
 *
 * This is a filter, not a classifier. It matches a short list of terms and their common Arabic
 * spellings, transliterations and diacritic variants, and it will miss things. Its job is to catch the
 * lazy cases and to make the Arabic path as covered as the English one, not to decide intent.
 */

/** Arabic abuse arrives in several spellings, so each category lists the ones in common use. */
export const BLOCKED_TERMS: readonly { category: string; terms: readonly string[] }[] = [
  { category: 'spam', terms: ['spam', 'spammer', 'سبام', 'سبم', 'سپام'] },
  {
    category: 'scam',
    terms: ['scam', 'scammer', 'scamming', 'احتيال', 'نصاب', 'سكام', 'نصب واحتيال'],
  },
  {
    category: 'phishing',
    terms: ['phishing', 'phish', 'تصيد', 'تصيد احتيالي', 'فيشينج', 'فيشنغ'],
  },
  { category: 'hack', terms: ['hack', 'hacker', 'hacking', 'هاك', 'هكر', 'تهكير', 'اختراق'] },
  { category: 'exploit', terms: ['exploit', 'exploits', 'اكسبلويت', 'استغلال ثغرة'] },
  {
    category: 'malware',
    terms: ['malware', 'malicious', 'تروجان', 'مالوير', 'برمجيات خبيثة', 'برنامج خبيث'],
  },
  { category: 'warez', terms: ['warez', 'crack', 'cracked', 'كراك', 'مقرصن', 'مقرصنة', 'ويرز'] },
]

/** Zero width characters used to break a word up so a filter misses it. */
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g

/** Arabic marks, tatweel and Latin combining marks: dropped before matching. */
const MARKS = /^[\u064B-\u065F\u0670\u0640\u0300-\u036F]$/

export interface IndexedText {
  /** Normalized text used for matching. */
  text: string
  /** For each normalized character, the index it started at in the original string. */
  origin: number[]
}

/**
 * Normalize the way the rest of the codebase does (i18n/normalize.ts folds alef, teh marbuta and
 * alef maqsura) and additionally collapse a run of the same letter to one, so `scaaaam` matches
 * `scam` while the index map still points at the original span.
 */
export function indexText(input: string): IndexedText {
  let text = ''
  const origin: number[] = []
  let last = ''
  for (let index = 0; index < input.length; index += 1) {
    let character = input[index]
    if (INVISIBLE.test(character)) continue
    if (MARKS.test(character)) continue
    character = character
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .toLowerCase()
    if (character === last) continue
    text += character
    origin.push(index)
    last = character
  }
  return { text, origin }
}

/** The same treatment applied to a term, so both sides compare like for like. */
export function normalizeTerm(term: string): string {
  return indexText(term).text
}

export interface SafetyHit {
  category: string
  term: string
  /** Span in the original string, so a caller can redact or highlight it. */
  start: number
  end: number
}

const PATTERNS = BLOCKED_TERMS.flatMap(({ category, terms }) =>
  terms
    .map((term) => ({ category, term, needle: normalizeTerm(term) }))
    .filter((entry) => entry.needle.length > 0),
)

/** Every blocked term found in the text, in order of appearance. */
export function findBlockedTerms(input: string): SafetyHit[] {
  const { text, origin } = indexText(input)
  const hits: SafetyHit[] = []
  for (const pattern of PATTERNS) {
    let from = 0
    for (;;) {
      const at = text.indexOf(pattern.needle, from)
      if (at === -1) break
      const start = origin[at]
      const lastIndex = at + pattern.needle.length - 1
      const end = lastIndex + 1 < origin.length ? origin[lastIndex + 1] : input.length
      hits.push({ category: pattern.category, term: pattern.term, start, end })
      from = at + pattern.needle.length
    }
  }
  return hits.sort((a, b) => a.start - b.start || a.end - b.end)
}

export interface SafetyResult {
  clean: string
  isClean: boolean
  /** One entry per category that matched, so a caller can log a reason without the text. */
  categories: string[]
}

/** The replacement every caller already expects from filterContentSafety. */
export const REDACTION = '***'

/** Redact every hit, right to left so earlier spans keep their offsets. */
export function filterContentSafetyText(input: string): SafetyResult {
  const hits = findBlockedTerms(input)
  if (hits.length === 0) return { clean: input, isClean: true, categories: [] }
  let clean = input
  for (const hit of [...hits].reverse()) {
    clean = clean.slice(0, hit.start) + REDACTION + clean.slice(hit.end)
  }
  const categories = [...new Set(hits.map((hit) => hit.category))]
  return { clean, isClean: false, categories }
}
