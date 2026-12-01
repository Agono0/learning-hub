/**
 * Learning HUB: Latin-to-Arabic transliteration for answer fields (ARE-060) and
 * the layout hint that offers it (ARE-061).
 *
 * Self-built on purpose. Yamli's terms restrict use of its content and API, so
 * nothing here is copied from or sent to it; the behaviour the spec names,
 * flexible spellings and ranked candidates, is re-implemented. Every function is
 * local and pure: the learned frequency table is passed in, nothing leaves the
 * device, and the graded text is always Arabic unless the learner asks for the
 * Latin form on purpose (rule 5).
 */

export const TRANSLITERATION_MODES = ['off', 'on'] as const
export type TransliterationMode = (typeof TRANSLITERATION_MODES)[number]

export interface TransliterationOptions {
  /** Accepted-choice counts learned on this device (ARE-060 rule 3). */
  frequencies?: Readonly<Record<string, number>>
  /** How many candidates to return. Default 5, clamped to 1..20. */
  limit?: number
}

/**
 * Digraphs first, so `kh` never reads as k then h. The first entry of each list
 * is the plain reading; the rest are the flexible-spelling alternatives the
 * candidate list offers.
 */
const DIGRAPHS: Readonly<Record<string, readonly string[]>> = {
  kh: ['خ'],
  sh: ['ش'],
  th: ['ث'],
  dh: ['ذ'],
  gh: ['غ'],
  aa: ['ا', 'ع'],
  ee: ['ي'],
  oo: ['و'],
  ch: ['تش'],
  ph: ['ف'],
  ss: ['س'],
  tt: ['ت'],
  dd: ['د'],
  kk: ['ك'],
  ll: ['ل'],
  mm: ['م'],
  nn: ['ن'],
  rr: ['ر'],
  bb: ['ب'],
}

/**
 * Single letters. `a`, `i` and `u` carry an empty alternative because short
 * vowels are usually unwritten in Arabic; `t`, `s`, `d`, `z`, `h` and `g` carry
 * the emphatic or homorganic letter that a learner may have meant.
 */
const SINGLES: Readonly<Record<string, readonly string[]>> = {
  a: ['ا', ''],
  b: ['ب'],
  t: ['ت', 'ط'],
  s: ['س', 'ص'],
  j: ['ج'],
  h: ['ه', 'ح', 'ة'],
  d: ['د', 'ض'],
  r: ['ر'],
  z: ['ز', 'ظ', 'ذ'],
  f: ['ف'],
  q: ['ق'],
  k: ['ك'],
  l: ['ل'],
  m: ['م'],
  n: ['ن'],
  w: ['و'],
  y: ['ي'],
  i: ['ي', ''],
  u: ['و', ''],
  e: ['', 'ي'],
  o: ['و'],
  p: ['ب'],
  v: ['ف'],
  g: ['غ', 'ج'],
  c: ['ك'],
}

/**
 * Words common enough in exam answers that the plain reading is not good
 * enough: the learner typed the word they meant, and the engine should not make
 * them pick it out of variants. Small on purpose, extended by the on-device
 * frequency table rather than by growing this list.
 */
const LEXICON: Readonly<Record<string, string>> = {
  kitab: 'كتاب',
  kutub: 'كتب',
  qalam: 'قلم',
  madrasa: 'مدرسة',
  madrasah: 'مدرسة',
  talib: 'طالب',
  taliba: 'طالبة',
  mudarris: 'مدرس',
  ustadh: 'أستاذ',
  salam: 'سلام',
  shukran: 'شكرا',
  marhaba: 'مرحبا',
  ahlan: 'أهلا',
  naem: 'نعم',
  la: 'لا',
  yawm: 'يوم',
  usbu: 'أسبوع',
  shahr: 'شهر',
  sana: 'سنة',
  saea: 'ساعة',
  waqt: 'وقت',
  dars: 'درس',
  darss: 'درس',
  imtihan: 'امتحان',
  ikhtibar: 'اختبار',
  sual: 'سؤال',
  jawab: 'جواب',
  sahih: 'صحيح',
  khata: 'خطأ',
  maealuma: 'معلومة',
  malum: 'معلوم',
  mafhum: 'مفهوم',
  fikra: 'فكرة',
  raqm: 'رقم',
  adad: 'عدد',
  jame: 'جمع',
  tarh: 'طرح',
  darb: 'ضرب',
  qisma: 'قسمة',
  nisba: 'نسبة',
  mithal: 'مثال',
  natija: 'نتيجة',
  jadwal: 'جدول',
  khutwa: 'خطوة',
  marhala: 'مرحلة',
  mustawa: 'مستوى',
  mawdu: 'موضوع',
  nass: 'نص',
  faqra: 'فقرة',
  jumla: 'جملة',
  kalima: 'كلمة',
  harf: 'حرف',
  luga: 'لغة',
  arabiyya: 'عربية',
  injliziyya: 'إنجليزية',
  riyadiyyat: 'رياضيات',
  ulum: 'علوم',
  tarikh: 'تاريخ',
  joghrafiya: 'جغرافيا',
  kimiya: 'كيمياء',
  fiziya: 'فيزياء',
  ahaa: 'أحياء',
  handasa: 'هندسة',
  tib: 'طب',
  qanun: 'قانون',
  iqtisad: 'اقتصاد',
}

/** The letters the engine understands, for the "is this Latin typing" check. */
const LATIN_LETTER = /^[A-Za-z'’-]+$/

/** Lowercased letters only: apostrophes and hyphens are typing noise here. */
export function transliterationKey(input: string): string {
  return input.toLowerCase().replace(/[^a-z]/g, '')
}

/** True when the text is Latin letters, the trigger for the hint (ARE-061). */
export function isLatinTyping(input: string): boolean {
  return LATIN_LETTER.test(input.trim())
}

function tokenize(key: string): string[] {
  const tokens: string[] = []
  let i = 0
  while (i < key.length) {
    const two = key.slice(i, i + 2)
    if (two.length === 2 && DIGRAPHS[two]) {
      tokens.push(two)
      i += 2
      continue
    }
    tokens.push(key[i])
    i += 1
  }
  return tokens
}

function readings(token: string): readonly string[] {
  return DIGRAPHS[token] ?? SINGLES[token] ?? []
}

/**
 * The plain reading: first option of every token, unknown letters kept as they
 * were typed so a name or a loanword still comes back as something the learner
 * can recognise.
 */
function baseReading(tokens: readonly string[]): string {
  let out = ''
  for (const token of tokens) {
    const options = readings(token)
    out += options.length > 0 ? options[0] : token
  }
  return out
}

/**
 * The consonant skeleton: short vowels dropped, which is how most Arabic words
 * are actually written. "safar" gives سفر, not سافار, and that is the reading a
 * learner means far more often than the fully spelled one.
 */
function consonantReading(tokens: readonly string[]): string {
  let out = ''
  for (const token of tokens) {
    if (token === 'a' || token === 'i' || token === 'u' || token === 'e' || token === 'o') continue
    const options = readings(token)
    out += options.length > 0 ? options[0] : token
  }
  return out
}

/**
 * One alternative per flexible position, capped: a word with four flexible
 * letters gives four variants, not sixteen. This is what keeps the candidate
 * strip readable while still covering the spellings a learner actually means.
 */
function variants(tokens: readonly string[], cap: number): string[] {
  const out: string[] = []
  const base = tokens.map((token) => readings(token)[0] ?? token)
  for (let i = 0; i < tokens.length && out.length < cap; i += 1) {
    const options = readings(tokens[i])
    for (let option = 1; option < options.length && out.length < cap; option += 1) {
      const copy = base.slice()
      copy[i] = options[option]
      out.push(copy.join(''))
    }
  }
  return out
}

/**
 * Ranked candidates for what the learner typed (ARE-060 rule 3): the lexicon
 * word they meant first, then anything this device has chosen before, then the
 * plain reading, then the flexible spellings. Duplicates are dropped, so the
 * same Arabic word never appears twice.
 */
export function transliterate(input: string, options: TransliterationOptions = {}): string[] {
  const key = transliterationKey(input)
  if (key.length === 0) return []
  const limit = Math.min(20, Math.max(1, options.limit ?? 5))
  const frequencies = options.frequencies ?? {}

  const candidates: string[] = []
  const known = LEXICON[key]
  if (known) candidates.push(known)

  const tokens = tokenize(key)
  candidates.push(baseReading(tokens))
  candidates.push(consonantReading(tokens))
  candidates.push(...variants(tokens, limit * 2))

  const unique: string[] = []
  for (const candidate of candidates) {
    if (candidate.length > 0 && !unique.includes(candidate)) unique.push(candidate)
  }

  const rank = (word: string, index: number): number => {
    const learned = frequencies[word] ?? 0
    const isKnown = known && word === known ? 1 : 0
    return isKnown * 1000 + learned * 10 - index * 0.001
  }
  return unique
    .map((word, index) => ({ word, score: rank(word, index) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.word)
}

export interface TransliterationHintInput {
  /** The language the field expects, from the question or the profile. */
  expectedLanguage: string
  /** What the learner has typed so far. */
  typed: string
  /** The learner dismissed the hint for this deck (ARE-061 rule 2). */
  dismissedForDeck?: boolean
  /** The device already has an Arabic system keyboard (rule 4). */
  arabicSystemKeyboard?: boolean
  /** Transliteration is already on for this field. */
  mode?: TransliterationMode
}

/**
 * Whether to offer the transliteration mode (ARE-061). Detection never switches
 * anything by itself: it only says whether the one-line hint belongs on screen.
 * Nothing here reads or infers the physical keyboard layout, only the characters
 * the learner actually typed (rule 3).
 */
export function shouldOfferTransliteration(input: TransliterationHintInput): boolean {
  if (input.mode === 'on') return false
  if (input.dismissedForDeck === true) return false
  if (input.arabicSystemKeyboard === true) return false
  const expected = input.expectedLanguage.toLowerCase()
  const expectsArabic = expected === 'ar' || expected.startsWith('ar-')
  if (!expectsArabic) return false
  const typed = input.typed.trim()
  if (typed.length === 0) return false
  return isLatinTyping(typed)
}

export interface CommitTextInput {
  mode: TransliterationMode
  /** Exactly what the learner typed in Latin. */
  latin: string
  /** The candidate the learner accepted, when they accepted one. */
  accepted?: string | null
  /** Rule 5: commit the Latin text as typed, for names and loanwords. */
  keepLatin?: boolean
}

/**
 * The text that goes into the answer (ARE-060 rules 4 and 5). With the mode on
 * and a candidate accepted, the committed text is real Arabic and grading never
 * sees the Latin form. `keepLatin` is the learner's escape hatch.
 */
export function commitTransliteratedText(input: CommitTextInput): string {
  if (input.mode === 'off') return input.latin
  if (input.keepLatin === true) return input.latin
  const accepted = input.accepted?.trim()
  if (accepted && accepted.length > 0) return accepted
  return input.latin
}
