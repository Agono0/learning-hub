/**
 * @file joining-drills.ts
 * @description OI-T3 (spec 23, original ideas): joining-type drills teach where
 * the pen lifts, generated from the Unicode joining data rather than a
 * hand-made table (AC-03).
 *
 * The letter property table below is pinned from ArabicShaping.txt and carries
 * the file version it was taken from; the drill generator reads this table and
 * nothing else, so a curriculum change is a data change. Diacritics are
 * transparent to joining: a mark between two letters never breaks the visual
 * connection, and the drill never implies it does.
 *
 * Pure, no I/O.
 */

export type JoiningType = 'D' | 'R' | 'T' | 'C' | 'U'

export interface LetterJoining {
  /** Code point. */
  cp: number
  name: string
  /** D dual, R right-joining, T transparent, C join-causing, U non-joining. */
  joiningType: JoiningType
  joiningGroup: string
}

/**
 * The pinned rows of ArabicShaping.txt the drills use. Unicode 16.0. ALEF is
 * right-joining: it connects to the preceding letter and never to the
 * following one, which is a data fact of this file, not an inference.
 */
export const JOINING_DATA = {
  file: 'ArabicShaping.txt',
  unicodeVersion: '16.0',
  entries: [
    { cp: 0x0621, name: 'HAMZA', joiningType: 'U', joiningGroup: 'NO JOINING GROUP' },
    { cp: 0x0622, name: 'ALEF WITH MADDA ABOVE', joiningType: 'R', joiningGroup: 'ALEF' },
    { cp: 0x0623, name: 'ALEF WITH HAMZA ABOVE', joiningType: 'R', joiningGroup: 'ALEF' },
    { cp: 0x0624, name: 'WAW WITH HAMZA ABOVE', joiningType: 'R', joiningGroup: 'WAW' },
    { cp: 0x0625, name: 'ALEF WITH HAMZA BELOW', joiningType: 'R', joiningGroup: 'ALEF' },
    { cp: 0x0626, name: 'YEH WITH HAMZA ABOVE', joiningType: 'D', joiningGroup: 'YEH' },
    { cp: 0x0627, name: 'ALEF', joiningType: 'R', joiningGroup: 'ALEF' },
    { cp: 0x0628, name: 'BEH', joiningType: 'D', joiningGroup: 'BEH' },
    { cp: 0x0629, name: 'TEH MARBUTA', joiningType: 'R', joiningGroup: 'TEH MARBUTA' },
    { cp: 0x062a, name: 'TEH', joiningType: 'D', joiningGroup: 'BEH' },
    { cp: 0x062b, name: 'THEH', joiningType: 'D', joiningGroup: 'BEH' },
    { cp: 0x062c, name: 'JEEM', joiningType: 'D', joiningGroup: 'JEEM' },
    { cp: 0x062d, name: 'HAH', joiningType: 'D', joiningGroup: 'HAH' },
    { cp: 0x062e, name: 'KHAH', joiningType: 'D', joiningGroup: 'HAH' },
    { cp: 0x062f, name: 'DAL', joiningType: 'R', joiningGroup: 'DAL' },
    { cp: 0x0630, name: 'THAL', joiningType: 'R', joiningGroup: 'DAL' },
    { cp: 0x0631, name: 'REH', joiningType: 'R', joiningGroup: 'REH' },
    { cp: 0x0632, name: 'ZAIN', joiningType: 'R', joiningGroup: 'REH' },
    { cp: 0x0633, name: 'SEEN', joiningType: 'D', joiningGroup: 'SEEN' },
    { cp: 0x0634, name: 'SHEEN', joiningType: 'D', joiningGroup: 'SEEN' },
    { cp: 0x0635, name: 'SAD', joiningType: 'D', joiningGroup: 'SAD' },
    { cp: 0x0636, name: 'DAD', joiningType: 'D', joiningGroup: 'SAD' },
    { cp: 0x0637, name: 'TAH', joiningType: 'D', joiningGroup: 'TAH' },
    { cp: 0x0638, name: 'ZAH', joiningType: 'D', joiningGroup: 'TAH' },
    { cp: 0x0639, name: 'AIN', joiningType: 'D', joiningGroup: 'AIN' },
    { cp: 0x063a, name: 'GHAIN', joiningType: 'D', joiningGroup: 'AIN' },
    { cp: 0x0640, name: 'TATWEEL', joiningType: 'C', joiningGroup: 'NO JOINING GROUP' },
    { cp: 0x0641, name: 'FEH', joiningType: 'D', joiningGroup: 'FEH' },
    { cp: 0x0642, name: 'QAF', joiningType: 'D', joiningGroup: 'QAF' },
    { cp: 0x0643, name: 'KAF', joiningType: 'D', joiningGroup: 'KAF' },
    { cp: 0x0644, name: 'LAM', joiningType: 'D', joiningGroup: 'LAM' },
    { cp: 0x0645, name: 'MEEM', joiningType: 'D', joiningGroup: 'MEEM' },
    { cp: 0x0646, name: 'NOON', joiningType: 'D', joiningGroup: 'NOON' },
    { cp: 0x0647, name: 'HEH', joiningType: 'D', joiningGroup: 'HEH' },
    { cp: 0x0648, name: 'WAW', joiningType: 'R', joiningGroup: 'WAW' },
    { cp: 0x0649, name: 'ALEF MAQSURA', joiningType: 'R', joiningGroup: 'ALEF MAQSURA' },
    { cp: 0x064a, name: 'YEH', joiningType: 'D', joiningGroup: 'YEH' },
    { cp: 0x0671, name: 'ALEF WASLA', joiningType: 'R', joiningGroup: 'ALEF' },
  ],
} as const satisfies { file: string; unicodeVersion: string; entries: readonly LetterJoining[] }

const BY_CP = new Map<number, LetterJoining>(JOINING_DATA.entries.map((e) => [e.cp, e]))

/** The joining properties of one code point, or null when the table has no row. */
export function letterJoining(cp: number): LetterJoining | null {
  return BY_CP.get(cp) ?? null
}

function codePoint(ch: string): number {
  return ch.codePointAt(0) ?? 0
}

/** T marks (harakat) are transparent: they never break a connection. */
export function isTransparentLetter(ch: string): boolean {
  const cp = codePoint(ch)
  // The harakat range is transparent by class even where the pinned table has
  // no row for the individual mark.
  return (cp >= 0x064b && cp <= 0x065f) || cp === 0x0670 || BY_CP.get(cp)?.joiningType === 'T'
}

/** True when this letter connects to the FOLLOWING letter (dual or join-causing). */
export function connectsForward(ch: string): boolean {
  const type = BY_CP.get(codePoint(ch))?.joiningType
  return type === 'D' || type === 'C'
}

/** True when this letter accepts a connection from the preceding letter. */
export function connectsBackward(ch: string): boolean {
  const type = BY_CP.get(codePoint(ch))?.joiningType
  return type === 'D' || type === 'R'
}

/**
 * The connection flags between the visible letters of `word`: one flag per
 * gap, true where the pen does not lift. Marks are skipped, so a vowel between
 * two letters never splits a gap (AC-03).
 */
export function wordConnectionFlags(word: string): boolean[] {
  const letters = [...word].filter((ch) => !isTransparentLetter(ch) && !/\s/.test(ch))
  const flags: boolean[] = []
  for (let i = 0; i + 1 < letters.length; i += 1) {
    flags.push(connectsForward(letters[i]!) && connectsBackward(letters[i + 1]!))
  }
  return flags
}

/** One drill item for one letter: what it joins and where the pen lifts. */
export interface JoiningDrillItem {
  letter: string
  name: string
  joiningType: JoiningType
  joinsPrevious: boolean
  joinsNext: boolean
}

export function buildJoiningDrill(letter: string): JoiningDrillItem | null {
  const row = letterJoining(codePoint(letter))
  if (!row) return null
  return {
    letter,
    name: row.name,
    joiningType: row.joiningType,
    joinsPrevious: connectsBackward(letter),
    joinsNext: connectsForward(letter),
  }
}

/** A "spot the break" exercise: mark every gap where the pen lifts. */
export interface SpotTheBreakDrill {
  word: string
  /** One entry per gap between visible letters. */
  gaps: { between: [string, string]; penLifts: boolean }[]
}

export function spotTheBreakDrill(word: string): SpotTheBreakDrill {
  const letters = [...word].filter((ch) => !isTransparentLetter(ch) && !/\s/.test(ch))
  const flags = wordConnectionFlags(word)
  return {
    word,
    gaps: flags.map((flag, i) => ({
      between: [letters[i]!, letters[i + 1]!],
      penLifts: !flag,
    })),
  }
}

export type JoiningDrillError =
  'wrong_connection' | 'presentation_form_input' | 'isolated_form_used'

export interface SpotTheBreakResult {
  correct: boolean
  /** Gap indexes the learner marked that do not lift, or missed that do. */
  wrongGaps: number[]
  errorType: JoiningDrillError | null
}

/** Grades one attempt: the learner marked the gaps where they think the pen lifts. */
export function gradeSpotTheBreak(
  drill: SpotTheBreakDrill,
  markedGaps: readonly number[],
): SpotTheBreakResult {
  const expected = new Set(drill.gaps.map((g, i) => (g.penLifts ? i : -1)).filter((i) => i >= 0))
  const marked = new Set(markedGaps)
  const wrongGaps: number[] = []
  for (let i = 0; i < drill.gaps.length; i += 1) {
    if (expected.has(i) !== marked.has(i)) wrongGaps.push(i)
  }
  return {
    correct: wrongGaps.length === 0,
    wrongGaps,
    errorType: wrongGaps.length === 0 ? null : 'wrong_connection',
  }
}

export interface PresentationFormFinding {
  /** The code point found. */
  cp: number
  /** Its index in the submission. */
  index: number
  /** Arabic Presentation Forms-A or -B. */
  block: 'A' | 'B'
}

/**
 * Finds code points in the Arabic Presentation Forms blocks. Typing those looks
 * right on screen but breaks search and grading, so a submission is checked
 * before it is graded (and the client warns first).
 */
export function checkPresentationForms(text: string): PresentationFormFinding[] {
  const findings: PresentationFormFinding[] = []
  let index = 0
  for (const ch of text) {
    const cp = codePoint(ch)
    if (cp >= 0xfb50 && cp <= 0xfdff) findings.push({ cp, index, block: 'A' })
    else if (cp >= 0xfe70 && cp <= 0xfeff) findings.push({ cp, index, block: 'B' })
    index += ch.length
  }
  return findings
}

/** True when `text` carries presentation-form characters. */
export function hasPresentationForms(text: string): boolean {
  return checkPresentationForms(text).length > 0
}
