/**
 * Learning HUB: Latin-to-Arabic transliteration for exam answer fields
 * (ARE-060). A local, self-built engine: a letter table with the usual chat
 * conventions (3, 7, 5, 2, 9, 6), a small lexicon of common words and a
 * device-local frequency table fed by the user's own accepted choices.
 * Nothing here talks to a service and nothing leaves the device.
 */

/** Arabic spellings that are promoted when a generated candidate folds to them. */
export const LEXICON: readonly string[] = [
  'كتاب',
  'كتابة',
  'مدرسة',
  'سلام',
  'شكرا',
  'بيت',
  'قلم',
  'طالب',
  'معلم',
  'مرحبا',
  'صباح',
  'ليل',
  'نهار',
  'يوم',
  'شمس',
  'قمر',
  'كبير',
  'صغير',
  'جميل',
  'عربي',
  'قراءة',
  'امتحان',
  'جواب',
  'درس',
  'مدينة',
  'والد',
  'ولد',
  'بنت',
  'علم',
  'لغة',
  'تاريخ',
  'رياضيات',
  'مصر',
  'أحمد',
  'محمد',
  'ماء',
  'سؤال',
  'مكتبة',
  'حساب',
  'خبز',
]

const DIGRAPHS: Record<string, string[]> = {
  sh: ['ش'],
  th: ['ث', 'ذ'],
  kh: ['خ'],
  dh: ['ذ', 'ض'],
  gh: ['غ'],
  aa: ['ا'],
  ii: ['ي'],
  ee: ['ي'],
  uu: ['و'],
  oo: ['و'],
  ou: ['و'],
  ai: ['ي'],
  ay: ['ي'],
  aw: ['و'],
}

const CONSONANTS: Record<string, string[]> = {
  b: ['ب'],
  t: ['ت', 'ط'],
  j: ['ج'],
  h: ['ه', 'ح'],
  d: ['د', 'ض'],
  r: ['ر'],
  z: ['ز', 'ظ'],
  s: ['س', 'ص'],
  f: ['ف'],
  q: ['ق'],
  k: ['ك'],
  l: ['ل'],
  m: ['م'],
  n: ['ن'],
  w: ['و'],
  y: ['ي'],
  g: ['ج', 'غ'],
  p: ['ب'],
  v: ['ف'],
  x: ['كس'],
  c: ['ك', 'س'],
  '3': ['ع'],
  '7': ['ح'],
  '5': ['خ'],
  '2': ['ء'],
  '9': ['ص', 'ق'],
  '6': ['ط'],
  '8': ['غ'],
  "'": ['ع', 'ء'],
}

const VOWELS: Record<string, { mid: string[]; initial: string[] }> = {
  a: { mid: ['', 'ا'], initial: ['ا', 'أ'] },
  e: { mid: ['', 'ي'], initial: ['ا', 'إ'] },
  i: { mid: ['', 'ي'], initial: ['ا', 'إ'] },
  o: { mid: ['', 'و'], initial: ['ا', 'أ'] },
  u: { mid: ['', 'و'], initial: ['ا', 'أ'] },
}

const FINAL_VOWEL: Record<string, string[]> = {
  a: ['ة', 'ا', ''],
  ah: ['ة', 'اه', 'اح'],
  e: ['ة', 'ي', ''],
  i: ['ي', ''],
  o: ['و', ''],
  u: ['و', ''],
}

const MAX_CANDIDATES = 400
const MAX_WORD = 24

interface Token {
  options: string[]
}

function tokenize(word: string): Token[] | null {
  const w = word.toLowerCase()
  const out: Token[] = []
  let i = 0
  while (i < w.length) {
    const rest = w.slice(i)
    const atStart = out.length === 0
    const two = w.slice(i, i + 2)
    if (two in DIGRAPHS && !(atStart && VOWELS[two[0]!])) {
      // "ay" or "aw" mid-word are glides, but "ah" is handled below
      out.push({ options: DIGRAPHS[two]! })
      i += 2
      continue
    }
    if (rest === 'ah' || (rest === 'eh' && !atStart)) {
      out.push({ options: FINAL_VOWEL.ah! })
      i += 2
      continue
    }
    if (rest === 'an' && !atStart) {
      // tanween alif is usually written as a bare final alif
      out.push({ options: ['ا', 'ان'] })
      i += 2
      continue
    }
    const ch = w[i]!
    if (ch === w[i + 1] && CONSONANTS[ch]) {
      // a doubled consonant is one letter with a shadda
      out.push({ options: CONSONANTS[ch]! })
      i += 2
      continue
    }
    const v = VOWELS[ch]
    if (v) {
      const last = i === w.length - 1
      if (atStart) out.push({ options: v.initial })
      else if (last) out.push({ options: FINAL_VOWEL[ch] ?? v.mid })
      else out.push({ options: v.mid })
      i += 1
      continue
    }
    const c = CONSONANTS[ch]
    if (!c) return null
    out.push({ options: c })
    i += 1
  }
  return out
}

const ALIF_FOLD = /[أإآٱ]/g

/** Folds alif variants and ta marbuta so a candidate matches its lexicon form. */
export function foldKey(arabic: string): string {
  return arabic.replace(ALIF_FOLD, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
}

const LEX_BY_KEY: Map<string, { word: string; rank: number }> = new Map(
  LEXICON.map((w, i) => [foldKey(w), { word: w, rank: i }]),
)

/** Looks a folded key up in the built-in lexicon. */
export function lexiconLookup(arabic: string): string | null {
  return LEX_BY_KEY.get(foldKey(arabic))?.word ?? null
}

/** Frequency table built from the user's own accepted choices. Device-local. */
export class FrequencyTable {
  private counts = new Map<string, number>()

  constructor(initial?: Record<string, number>) {
    for (const [k, v] of Object.entries(initial ?? {})) {
      if (Number.isFinite(v) && v > 0) this.counts.set(k, Math.floor(v))
    }
  }

  record(word: string): void {
    this.counts.set(word, (this.counts.get(word) ?? 0) + 1)
  }

  count(word: string): number {
    return this.counts.get(word) ?? 0
  }

  toJSON(): Record<string, number> {
    return Object.fromEntries(this.counts)
  }
}

function expand(tokens: Token[]): string[] {
  let acc: string[] = ['']
  for (const t of tokens) {
    const next: string[] = []
    for (const prefix of acc) {
      for (const o of t.options) {
        next.push(prefix + o)
        if (next.length >= MAX_CANDIDATES * 4) break
      }
    }
    acc = [...new Set(next)]
    if (acc.length > MAX_CANDIDATES * 4) acc = acc.slice(0, MAX_CANDIDATES * 4)
  }
  return acc.filter((s) => s.length > 0)
}

export interface Candidate {
  text: string
  /** Where the rank came from, for tests and debugging. */
  source: 'learned' | 'lexicon' | 'generated'
}

/**
 * Ranked candidates for one Latin word. Learned choices come first, then
 * lexicon words, then generated spellings with fewer letters first.
 */
export function candidatesFor(
  latin: string,
  table: FrequencyTable = new FrequencyTable(),
  limit = 5,
): Candidate[] {
  const word = latin.trim()
  if (!word || word.length > MAX_WORD) return []
  const tokens = tokenize(word)
  if (!tokens) return []
  const seen = new Set<string>()
  const scored: { c: Candidate; score: number }[] = []
  for (const raw of expand(tokens)) {
    const lex = LEX_BY_KEY.get(foldKey(raw))
    const text = lex ? lex.word : raw
    if (seen.has(text)) continue
    seen.add(text)
    const learned = table.count(text)
    if (learned > 0) {
      scored.push({ c: { text, source: 'learned' }, score: 1_000_000 + learned })
    } else if (lex) {
      scored.push({ c: { text, source: 'lexicon' }, score: 10_000 - lex.rank })
    } else {
      scored.push({ c: { text, source: 'generated' }, score: -text.length })
    }
  }
  scored.sort((a, b) => b.score - a.score || a.c.text.localeCompare(b.c.text))
  return scored.slice(0, Math.max(1, limit)).map((s) => s.c)
}

/** Transliterates a phrase word by word, taking the top candidate of each. */
export function transliteratePhrase(
  input: string,
  table: FrequencyTable = new FrequencyTable(),
): string {
  return input
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s*$/.test(part)) return part
      return candidatesFor(part, table, 1)[0]?.text ?? part
    })
    .join('')
}

export interface CommitInput {
  /** What the learner picked, or null for the escape hatch. */
  chosen: string | null
  /** The Latin text as typed. */
  typed: string
}

export interface Committed {
  text: string
  /** True when the Latin text was kept on purpose (names, loanwords). */
  escaped: boolean
}

/** Commits a pick. The escape hatch keeps the Latin text as typed. */
export function commit(input: CommitInput, table?: FrequencyTable): Committed {
  if (input.chosen === null) return { text: input.typed, escaped: true }
  table?.record(input.chosen)
  return { text: input.chosen, escaped: false }
}

const LATIN = /[A-Za-z]/

export function containsLatin(text: string): boolean {
  return LATIN.test(text)
}

/**
 * The graded payload must be Arabic. Latin survives only when the learner
 * used the escape hatch on that answer.
 */
export function gradedPayloadIsArabic(text: string, escaped: boolean): boolean {
  return escaped || !containsLatin(text)
}
