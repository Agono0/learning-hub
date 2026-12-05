/**
 * Natural-language dates and repeat phrases in English and Arabic (spec 19, PLN-102).
 *
 * The short syntax grammar (`@tom`, `@+3`, `@every w`) needs a sigil. This module finds plain
 * phrases in a title ("call Sam tomorrow", "ادفع الفاتورة بعد ثلاثة ايام" with digits, "كل جمعة")
 * and returns where they are and what they mean, so the add bar can highlight them and OFFER them.
 * Nothing here applies a phrase by itself: a phrase is a suggestion until the user accepts it
 * (`stripPhrase` removes it from the title on acceptance), because guessing a date from prose can
 * silently move a task.
 *
 * Rules:
 * 1. Matches carry exact offsets into the original text, even when the Arabic text has tashkeel,
 *    tatweel or digits in another script, because the text is folded with an offset map.
 * 2. Folding: tashkeel and tatweel are dropped, alef variants become alef, alef maqsura becomes
 *    ya, ta marbuta becomes ha, Arabic-Indic and Persian digits become ASCII, Latin is lower cased.
 *    The title itself keeps its original language, script and direction.
 * 3. Text inside double quotes, and a word right after a backslash, is never matched.
 * 4. A phrase must be whole words. Tokens that already use the sigils `@ # + !` are not phrases.
 * 5. Bare weekday names are `suggest` confidence (is it this week or next?); phrases with an
 *    explicit word ("next", "this", القادم) and numbers are `exact`.
 * 6. "Next week" is the first day of next week under the given week start; "next month" is the
 *    first of the next month; "in N months" clamps to the month end (Jan 31 plus 1 is Feb 28).
 * 7. A bare weekday means the next one strictly after today; "this <weekday>" may be today.
 *
 * Pure: the clock is the injected `now` (ISO), days are UTC calendar days like the rest of the
 * short syntax parser.
 */

const DAY_MS = 86_400_000

export type NaturalKind = 'date' | 'repeat'
export type NaturalConfidence = 'exact' | 'suggest'

/** A repeat phrase. `weekday` is 0 (Sunday) to 6 when the rule is "every <weekday>". */
export interface NaturalRepeat {
  cycle: 'd' | 'w' | 'm' | 'y'
  interval: number
  weekday: number | null
  /** "every weekday": Monday to Friday. Regional work weeks differ, so the caller decides the set. */
  weekdaysOnly: boolean
}

export interface NaturalMatch {
  kind: NaturalKind
  /** [start, end) in the original text, covering the whole phrase. */
  start: number
  end: number
  raw: string
  /** Resolved calendar day (`YYYY-MM-DD`): the due day, or the first day of a repeat. */
  day: string
  repeat: NaturalRepeat | null
  confidence: NaturalConfidence
  lang: 'en' | 'ar'
}

export interface NaturalOptions {
  /** First day of the week, 0 = Sunday to 6 = Saturday. Default Monday (1). */
  weekStart?: number
}

// ── Folding with an offset map ──────────────────────────────────────────────

/** Characters dropped when folding: Arabic tashkeel, superscript alef and tatweel. */
const DROPPED = /[\u064B-\u065F\u0670\u0640]/

function foldChar(c: string): string {
  const code = c.charCodeAt(0)
  if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660)
  if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0)
  switch (c) {
    case '\u0623':
    case '\u0625':
    case '\u0622':
    case '\u0671':
      return '\u0627'
    case '\u0649':
      return '\u064A'
    case '\u0629':
      return '\u0647'
    default:
      return c.toLowerCase()
  }
}

/** Fold `text` and return the folded string with, for each folded index, the original index. */
export function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (DROPPED.test(c)) continue
    const f = foldChar(c)
    for (let k = 0; k < f.length; k++) {
      folded += f[k]
      map.push(i)
    }
  }
  return { folded, map }
}

/** Fold a phrase for comparison (no offsets). */
export function foldText(text: string): string {
  return foldWithMap(text).folded
}

// ── Vocabulary (already folded) ─────────────────────────────────────────────

const EN_WEEKDAYS: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
}

/** Arabic weekdays with and without the article, and common colloquial spellings. */
const AR_WEEKDAYS: Record<string, number> = {
  الاحد: 0,
  احد: 0,
  الاثنين: 1,
  اثنين: 1,
  الاتنين: 1,
  الثلاثاء: 2,
  ثلاثاء: 2,
  الثلاثا: 2,
  الاربعاء: 3,
  اربعاء: 3,
  الاربعا: 3,
  الخميس: 4,
  خميس: 4,
  الجمعه: 5,
  جمعه: 5,
  السبت: 6,
  سبت: 6,
}

const AR_NEXT = new Set(['القادم', 'القادمه', 'المقبل', 'المقبله', 'الجاي', 'الجايه'])
const AR_TODAY = new Set(['اليوم'])
const AR_TOMORROW = new Set(['غدا', 'بكره', 'بكرا', 'غد'])

type Unit = 'd' | 'w' | 'm' | 'y'
interface UnitWord {
  unit: Unit
  /** The word means a count of 2 (the Arabic dual) without a number. */
  dual?: boolean
}
const EN_UNITS: Record<string, UnitWord> = {
  day: { unit: 'd' },
  days: { unit: 'd' },
  week: { unit: 'w' },
  weeks: { unit: 'w' },
  month: { unit: 'm' },
  months: { unit: 'm' },
  year: { unit: 'y' },
  years: { unit: 'y' },
}
const AR_UNITS: Record<string, UnitWord> = {
  يوم: { unit: 'd' },
  ايام: { unit: 'd' },
  يومين: { unit: 'd', dual: true },
  اسبوع: { unit: 'w' },
  اسابيع: { unit: 'w' },
  اسبوعين: { unit: 'w', dual: true },
  شهر: { unit: 'm' },
  اشهر: { unit: 'm' },
  شهور: { unit: 'm' },
  شهرين: { unit: 'm', dual: true },
  سنه: { unit: 'y' },
  سنين: { unit: 'y' },
  سنوات: { unit: 'y' },
  سنتين: { unit: 'y', dual: true },
  عام: { unit: 'y' },
}
/** Spelled numbers one to ten, so "بعد ثلاثة ايام" works without digits. */
const AR_NUMBERS: Record<string, number> = {
  واحد: 1,
  اثنين: 2,
  ثلاثه: 3,
  ثلاث: 3,
  اربعه: 4,
  اربع: 4,
  خمسه: 5,
  خمس: 5,
  سته: 6,
  ست: 6,
  سبعه: 7,
  سبع: 7,
  ثمانيه: 8,
  ثمان: 8,
  تسعه: 9,
  تسع: 9,
  عشره: 10,
  عشر: 10,
}
const EN_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
}

// ── Day arithmetic (UTC calendar days) ──────────────────────────────────────

function dayKey(ms: number): string {
  const d = new Date(ms)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function startOfDay(nowIso: string): number {
  return new Date(nowIso).setUTCHours(0, 0, 0, 0)
}

/** Add months to a day, clamping to the end of the target month (Jan 31 plus 1 is Feb 28). */
function addMonths(ms: number, months: number): number {
  const d = new Date(ms)
  const total = d.getUTCFullYear() * 12 + d.getUTCMonth() + months
  const y = Math.floor(total / 12)
  const m = total - y * 12
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last))
}

function addUnit(ms: number, unit: Unit, n: number): number {
  if (unit === 'd') return ms + n * DAY_MS
  if (unit === 'w') return ms + n * 7 * DAY_MS
  if (unit === 'm') return addMonths(ms, n)
  return addMonths(ms, n * 12)
}

/** The next given weekday after `ms` (strictly after), or on it when `includeToday`. */
function nextWeekday(ms: number, weekday: number, includeToday: boolean): number {
  const today = new Date(ms).getUTCDay()
  let delta = (weekday - today + 7) % 7
  if (delta === 0 && !includeToday) delta = 7
  return ms + delta * DAY_MS
}

function startOfNextWeek(ms: number, weekStart: number): number {
  const today = new Date(ms).getUTCDay()
  let delta = (weekStart - today + 7) % 7
  if (delta === 0) delta = 7
  return ms + delta * DAY_MS
}

function startOfNextMonth(ms: number): number {
  const d = new Date(ms)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)
}

// ── Words and protected ranges ──────────────────────────────────────────────

interface Word {
  /** Folded text of the word. */
  w: string
  /** Original offsets [start, end). */
  start: number
  end: number
}

/** Split folded text into words and map them back to original offsets. */
function wordsOf(text: string): Word[] {
  const { folded, map } = foldWithMap(text)
  const out: Word[] = []
  const re = /[^\s.,;:!?\u060C\u061B\u061F()"'\u201C\u201D[\]{}]+/g
  for (let m = re.exec(folded); m !== null; m = re.exec(folded)) {
    const s = map[m.index]!
    const lastIdx = m.index + m[0].length - 1
    // The end is one past the original char of the last folded char (dropped marks stay inside).
    let e = map[lastIdx]! + 1
    while (e < text.length && DROPPED.test(text[e]!)) e++
    out.push({ w: m[0], start: s, end: e })
  }
  return out
}

/** Ranges the matcher must not touch: double quoted spans and a word after a backslash. */
function protectedRanges(text: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = []
  const quote = /"[^"]*"/g
  for (let m = quote.exec(text); m !== null; m = quote.exec(text)) {
    ranges.push([m.index, m.index + m[0].length])
  }
  const esc = /\\(\S+)/g
  for (let m = esc.exec(text); m !== null; m = esc.exec(text)) {
    ranges.push([m.index, m.index + m[0].length])
  }
  return ranges
}

function overlaps(ranges: Array<[number, number]>, start: number, end: number): boolean {
  return ranges.some(([a, b]) => start < b && end > a)
}

// ── Matching ────────────────────────────────────────────────────────────────

interface Hit {
  len: number
  kind: NaturalKind
  day: number
  repeat: NaturalRepeat | null
  confidence: NaturalConfidence
  lang: 'en' | 'ar'
  /** Extra words to swallow before the first word (Arabic "يوم" before a weekday). */
  lead?: number
}

const isNum = (w: string | undefined): number | null =>
  w !== undefined && /^\d{1,3}$/.test(w) ? Number(w) : null

function repeatOf(unit: Unit, interval = 1, weekday: number | null = null): NaturalRepeat {
  return { cycle: unit, interval, weekday, weekdaysOnly: false }
}

/** Try every pattern at word index `i`; the longest hit wins. */
function matchAt(words: Word[], i: number, today: number, weekStart: number): Hit | null {
  const w = (k: number) => words[i + k]?.w
  const w0 = w(0)!
  const hits: Hit[] = []

  // ── English ──
  if (w0 === 'today') {
    hits.push({ len: 1, kind: 'date', day: today, repeat: null, confidence: 'exact', lang: 'en' })
  }
  if (w0 === 'tomorrow') {
    hits.push({
      len: 1,
      kind: 'date',
      day: today + DAY_MS,
      repeat: null,
      confidence: 'exact',
      lang: 'en',
    })
  }
  if (w0 === 'day' && w(1) === 'after' && w(2) === 'tomorrow') {
    hits.push({
      len: 3,
      kind: 'date',
      day: today + 2 * DAY_MS,
      repeat: null,
      confidence: 'exact',
      lang: 'en',
    })
  }
  if (w0 === 'in') {
    const n = isNum(w(1)) ?? (w(1) !== undefined ? (EN_NUMBERS[w(1)!] ?? null) : null)
    const u = w(2) !== undefined ? EN_UNITS[w(2)!] : undefined
    if (n !== null && u && n >= 1) {
      hits.push({
        len: 3,
        kind: 'date',
        day: addUnit(today, u.unit, n),
        repeat: null,
        confidence: 'exact',
        lang: 'en',
      })
    }
  }
  if (w0 === 'next') {
    const wd = w(1) !== undefined ? EN_WEEKDAYS[w(1)!] : undefined
    if (wd !== undefined) {
      hits.push({
        len: 2,
        kind: 'date',
        day: nextWeekday(today, wd, false),
        repeat: null,
        confidence: 'exact',
        lang: 'en',
      })
    } else if (w(1) === 'week') {
      hits.push({
        len: 2,
        kind: 'date',
        day: startOfNextWeek(today, weekStart),
        repeat: null,
        confidence: 'exact',
        lang: 'en',
      })
    } else if (w(1) === 'month') {
      hits.push({
        len: 2,
        kind: 'date',
        day: startOfNextMonth(today),
        repeat: null,
        confidence: 'exact',
        lang: 'en',
      })
    }
  }
  if (w0 === 'this' && w(1) !== undefined && EN_WEEKDAYS[w(1)!] !== undefined) {
    hits.push({
      len: 2,
      kind: 'date',
      day: nextWeekday(today, EN_WEEKDAYS[w(1)!]!, true),
      repeat: null,
      confidence: 'exact',
      lang: 'en',
    })
  }
  if (EN_WEEKDAYS[w0] !== undefined) {
    hits.push({
      len: 1,
      kind: 'date',
      day: nextWeekday(today, EN_WEEKDAYS[w0]!, false),
      repeat: null,
      confidence: 'suggest',
      lang: 'en',
    })
  }
  if (w0 === 'every') {
    const u = w(1) !== undefined ? EN_UNITS[w(1)!] : undefined
    const wd = w(1) !== undefined ? EN_WEEKDAYS[w(1)!] : undefined
    if (w(1) === 'weekday') {
      hits.push({
        len: 2,
        kind: 'repeat',
        day: today,
        repeat: { cycle: 'w', interval: 1, weekday: null, weekdaysOnly: true },
        confidence: 'exact',
        lang: 'en',
      })
    } else if (u && !w(1)!.endsWith('s')) {
      hits.push({
        len: 2,
        kind: 'repeat',
        day: today,
        repeat: repeatOf(u.unit),
        confidence: 'exact',
        lang: 'en',
      })
    } else if (wd !== undefined) {
      hits.push({
        len: 2,
        kind: 'repeat',
        day: nextWeekday(today, wd, true),
        repeat: repeatOf('w', 1, wd),
        confidence: 'exact',
        lang: 'en',
      })
    } else {
      // "every 2 weeks", "every three days"
      const n = isNum(w(1)) ?? (w(1) !== undefined ? (EN_NUMBERS[w(1)!] ?? null) : null)
      const un = w(2) !== undefined ? EN_UNITS[w(2)!] : undefined
      if (n !== null && un && n >= 1) {
        hits.push({
          len: 3,
          kind: 'repeat',
          day: today,
          repeat: repeatOf(un.unit, n),
          confidence: 'exact',
          lang: 'en',
        })
      }
    }
  }

  // ── Arabic ──
  if (AR_TODAY.has(w0)) {
    hits.push({ len: 1, kind: 'date', day: today, repeat: null, confidence: 'exact', lang: 'ar' })
  }
  if (w0 === 'بعد' && (w(1) === 'غد' || w(1) === 'بكره' || w(1) === 'بكرا')) {
    hits.push({
      len: 2,
      kind: 'date',
      day: today + 2 * DAY_MS,
      repeat: null,
      confidence: 'exact',
      lang: 'ar',
    })
  } else if (AR_TOMORROW.has(w0)) {
    hits.push({
      len: 1,
      kind: 'date',
      day: today + DAY_MS,
      repeat: null,
      confidence: 'exact',
      lang: 'ar',
    })
  }
  if (w0 === 'بعد') {
    // "بعد 3 ايام", "بعد ثلاثه ايام", "بعد اسبوع", "بعد شهرين"
    const n1 = isNum(w(1)) ?? (w(1) !== undefined ? (AR_NUMBERS[w(1)!] ?? null) : null)
    const u2 = w(2) !== undefined ? AR_UNITS[w(2)!] : undefined
    const u1 = w(1) !== undefined ? AR_UNITS[w(1)!] : undefined
    if (n1 !== null && u2 && n1 >= 1) {
      hits.push({
        len: 3,
        kind: 'date',
        day: addUnit(today, u2.unit, n1),
        repeat: null,
        confidence: 'exact',
        lang: 'ar',
      })
    } else if (u1) {
      hits.push({
        len: 2,
        kind: 'date',
        day: addUnit(today, u1.unit, u1.dual ? 2 : 1),
        repeat: null,
        confidence: 'exact',
        lang: 'ar',
      })
    }
  }
  const awd = AR_WEEKDAYS[w0]
  if (awd !== undefined) {
    const lead = i > 0 && words[i - 1]!.w === 'يوم' ? 1 : 0
    if (w(1) !== undefined && AR_NEXT.has(w(1)!)) {
      hits.push({
        len: 2,
        kind: 'date',
        day: nextWeekday(today, awd, false),
        repeat: null,
        confidence: 'exact',
        lang: 'ar',
        lead,
      })
    } else if (w0.startsWith('ال')) {
      hits.push({
        len: 1,
        kind: 'date',
        day: nextWeekday(today, awd, false),
        repeat: null,
        confidence: 'suggest',
        lang: 'ar',
        lead,
      })
    }
  }
  if ((w0 === 'الاسبوع' || w0 === 'الاسبوعيه') && w(1) !== undefined && AR_NEXT.has(w(1)!)) {
    hits.push({
      len: 2,
      kind: 'date',
      day: startOfNextWeek(today, weekStart),
      repeat: null,
      confidence: 'exact',
      lang: 'ar',
    })
  }
  if (w0 === 'الشهر' && w(1) !== undefined && AR_NEXT.has(w(1)!)) {
    hits.push({
      len: 2,
      kind: 'date',
      day: startOfNextMonth(today),
      repeat: null,
      confidence: 'exact',
      lang: 'ar',
    })
  }
  if (w0 === 'كل') {
    const u = w(1) !== undefined ? AR_UNITS[w(1)!] : undefined
    const wd = w(1) !== undefined ? AR_WEEKDAYS[w(1)!] : undefined
    if (u && !u.dual) {
      hits.push({
        len: 2,
        kind: 'repeat',
        day: today,
        repeat: repeatOf(u.unit),
        confidence: 'exact',
        lang: 'ar',
      })
    } else if (wd !== undefined) {
      hits.push({
        len: 2,
        kind: 'repeat',
        day: nextWeekday(today, wd, true),
        repeat: repeatOf('w', 1, wd),
        confidence: 'exact',
        lang: 'ar',
      })
    } else {
      // "كل 2 اسبوع", "كل ثلاثه ايام"
      const n = isNum(w(1)) ?? (w(1) !== undefined ? (AR_NUMBERS[w(1)!] ?? null) : null)
      const un = w(2) !== undefined ? AR_UNITS[w(2)!] : undefined
      if (n !== null && un && n >= 1) {
        hits.push({
          len: 3,
          kind: 'repeat',
          day: today,
          repeat: repeatOf(un.unit, n),
          confidence: 'exact',
          lang: 'ar',
        })
      }
    }
  }

  if (hits.length === 0) return null
  hits.sort((a, b) => b.len - a.len || (a.confidence === 'exact' ? -1 : 1))
  return hits[0]!
}

/**
 * Find date and repeat phrases in `text`, in text order, never overlapping. Returns suggestions
 * only: the caller decides whether to apply one.
 */
export function findNaturalPhrases(
  text: string,
  now: string,
  opts: NaturalOptions = {},
): NaturalMatch[] {
  const src = String(text ?? '')
  if (src.length === 0) return []
  const weekStart = opts.weekStart !== undefined ? ((opts.weekStart % 7) + 7) % 7 : 1
  const today = startOfDay(now)
  if (Number.isNaN(today)) return []
  const words = wordsOf(src)
  const guarded = protectedRanges(src)
  const out: NaturalMatch[] = []
  let i = 0
  while (i < words.length) {
    const hit = matchAt(words, i, today, weekStart)
    if (!hit) {
      i++
      continue
    }
    const first = words[i - (hit.lead ?? 0)]!
    const last = words[i + hit.len - 1]!
    if (overlaps(guarded, first.start, last.end)) {
      i++
      continue
    }
    out.push({
      kind: hit.kind,
      start: first.start,
      end: last.end,
      raw: src.slice(first.start, last.end),
      day: dayKey(hit.day),
      repeat: hit.repeat,
      confidence: hit.confidence,
      lang: hit.lang,
    })
    i += hit.len
  }
  return out
}

/** Remove an accepted phrase from the title and tidy the spaces it leaves. */
export function stripPhrase(text: string, match: Pick<NaturalMatch, 'start' | 'end'>): string {
  const before = text.slice(0, match.start)
  const after = text.slice(match.end)
  return `${before} ${after}`.replace(/\s+/g, ' ').trim()
}

/**
 * Resolve one sigil-free date word for the `@` token: `@غدا`, `@اليوم`, `@بكره`, `@+٣`. Returns a
 * day key or null. Latin words stay with `resolveDateWord`; this covers Arabic words and
 * Arabic-Indic digits so a keyboard in another language works in the same grammar.
 */
export function resolveArabicDateWord(word: string, now: string): string | null {
  const w = foldText(word)
  const today = startOfDay(now)
  if (Number.isNaN(today)) return null
  if (AR_TODAY.has(w)) return dayKey(today)
  if (AR_TOMORROW.has(w)) return dayKey(today + DAY_MS)
  const rel = /^\+(\d{1,3})$/.exec(w)
  if (rel) return dayKey(today + Number(rel[1]) * DAY_MS)
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(w)
  if (iso) {
    const ms = Date.parse(`${w}T00:00:00.000Z`)
    return Number.isNaN(ms) || dayKey(ms) !== w ? null : w
  }
  return null
}
