/**
 * @file normalization-ladder.ts
 * @description OI-M1 (spec 23, original ideas): a visible normalization ladder
 * instead of one fuzzy match (AC-02).
 *
 * Matching runs as an ordered ladder. Each rung is a named, inspectable
 * transformation and the verdict records which rung produced the match:
 *
 *  - R0 exact, after NFC.
 *  - R1 tashkeel-insensitive (marks removed for comparison only).
 *  - R2 tatweel and repeated-mark noise removed.
 *  - R3 hamza and alef variant folding (أ إ آ ٱ to ا, hamza carriers to the
 *    bare letter).
 *  - R4 ta marbuta and ha folded, alef maqsura and ya folded.
 *  - R5 Arabic-Indic, Eastern Arabic-Indic and European digits unified.
 *  - R6 one-key adjacency tolerance, from a keyboard layout table.
 *
 * R0 to R2 count as correct with no note. R3 to R5 count as correct with an
 * orthography note attached to the attempt. R6 counts as a typo, is logged
 * separately, and never changes the knowledge estimate. Folding is an app
 * policy, presented as such, never as "these are the same letter".
 *
 * The character-level folds delegate to i18n/arabic-text (ARB-001) so the
 * ladder and search normalize with the same rules. Pure, no I/O.
 */

import { normalizeArabic, westernDigit, type ArabicNormalizeOptions } from '../i18n/arabic-text'

export const LADDER_RUNGS = ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6'] as const
export type LadderRung = (typeof LADDER_RUNGS)[number]

/** Rungs that accept the answer outright, with nothing to note. */
export const SILENT_RUNGS: readonly LadderRung[] = ['R0', 'R1', 'R2']
/** Rungs that accept with an orthography note on the attempt. */
export const NOTE_RUNGS: readonly LadderRung[] = ['R3', 'R4', 'R5']
/** The typo rung: logged, never counted as knowledge. */
export const TYPO_RUNG: LadderRung = 'R6'

/**
 * The versioned fold table: one row per transformation family, with the
 * Unicode version it was checked against. Folding is study policy, not
 * canonical equivalence - NFC recomposes أ from ا plus U+0654, so R3 is a
 * decision the app makes and names.
 */
export const FOLD_TABLE = {
  unicodeVersion: '16.0',
  rows: [
    { rung: 'R1', name: 'tashkeel-insensitive', folds: 'U+064B..U+065F, U+0670' },
    { rung: 'R2', name: 'tatweel-and-mark-noise', folds: 'U+0640, repeated mark runs' },
    { rung: 'R3', name: 'hamza-alef-variants', folds: 'أ إ آ ٱ → ا, ؤ → و, ئ → ي' },
    { rung: 'R4', name: 'ta-marbuta-ha-alef-maqsura-ya', folds: 'ة → ه, ى → ي' },
    { rung: 'R5', name: 'digit-systems', folds: 'U+0660..U+0669, U+06F0..U+06F9 → 0..9' },
    { rung: 'R6', name: 'keyboard-adjacency', folds: 'one key over on the stored layout' },
  ],
} as const

/** Per-deck grading policy: where the ladder stops for this deck. */
export interface LadderGradePolicy {
  /** The highest rung a match may come from. */
  maxRung: LadderRung
  /** Rungs that attach an orthography note. Defaults to NOTE_RUNGS. */
  noteRungs?: readonly LadderRung[]
}

/**
 * The policy a deck kind grades with by default (the risk notes of OI-M1):
 * math and science decks stop at R2 so digit folding cannot hide a real error,
 * an orthography deck stops at R1, a vocabulary deck may allow R4.
 */
export function ladderPolicyForDeckKind(
  kind: 'general' | 'vocabulary' | 'orthography' | 'math' | 'science',
): LadderGradePolicy {
  switch (kind) {
    case 'orthography':
      return { maxRung: 'R1' }
    case 'math':
    case 'science':
      return { maxRung: 'R2' }
    case 'vocabulary':
      return { maxRung: 'R4' }
    default:
      return { maxRung: 'R6' }
  }
}

/** One character a rung folded, named so the learner can see exactly what moved. */
export interface FoldedChar {
  /** The character as typed or stored. */
  from: string
  /** What the rung folded it to. */
  to: string
  /** Which side it was found on. */
  side: 'reference' | 'answer'
}

export type LadderVerdict = 'correct' | 'correct-with-note' | 'typo' | 'incorrect'

export interface LadderGrade {
  /** The rung that produced the match, or null when nothing matched. */
  rung: LadderRung | null
  verdict: LadderVerdict
  /** The characters the winning rung folded, for the side-by-side verdict line. */
  folded: FoldedChar[]
  /** Plain-words note for the answer card, when the rung carries one. */
  note?: string
  /** The comparison key at the winning rung (at maxRung when nothing matched). */
  key: string
  /** False for typos: an R6 match never moves the knowledge estimate. */
  affectsKnowledgeEstimate: boolean
}

const HAMZA_ALEF_FOLDS: Record<string, string> = {
  'أ': 'ا',
  'إ': 'ا',
  'آ': 'ا',
  'ٱ': 'ا',
  'ؤ': 'و',
  'ئ': 'ي',
}
const ORTHO_FOLDS: Record<string, string> = { 'ة': 'ه', 'ى': 'ي' }
const TATWEEL = 'ـ'

function optionsForRung(rung: LadderRung): ArabicNormalizeOptions {
  return {
    stripMarks: rung !== 'R0',
    stripTatweel: rung !== 'R0' && rung !== 'R1',
    foldAlef: rung === 'R3' || rung === 'R4' || rung === 'R5' || rung === 'R6',
    foldHamzaCarriers: rung === 'R3' || rung === 'R4' || rung === 'R5' || rung === 'R6',
    foldTaMarbuta: rung === 'R4' || rung === 'R5' || rung === 'R6',
    foldYa: rung === 'R4' || rung === 'R5' || rung === 'R6',
    mapDigits: rung === 'R5' || rung === 'R6',
    lowercase: true,
  }
}

/** The comparison key for `input` at `rung`. */
export function ladderKey(input: string, rung: LadderRung): string {
  if (rung === 'R0') return input.normalize('NFC')
  return normalizeArabic(input, optionsForRung(rung))
}

/** The characters `rung`'s own transformation folds, found in either input. */
function listFolds(rung: LadderRung, reference: string, answer: string): FoldedChar[] {
  const out: FoldedChar[] = []
  const scan = (text: string, side: FoldedChar['side'], table: Record<string, string>) => {
    for (const ch of text) {
      const to = table[ch]
      if (to !== undefined) out.push({ from: ch, to, side })
    }
  }
  if (rung === 'R3') {
    scan(reference, 'reference', HAMZA_ALEF_FOLDS)
    scan(answer, 'answer', HAMZA_ALEF_FOLDS)
  } else if (rung === 'R4') {
    scan(reference, 'reference', ORTHO_FOLDS)
    scan(answer, 'answer', ORTHO_FOLDS)
  } else if (rung === 'R5') {
    for (const [text, side] of [
      [reference, 'reference'],
      [answer, 'answer'],
    ] as const) {
      for (const ch of text) {
        const digit = westernDigit(ch)
        if (digit !== null) out.push({ from: ch, to: digit, side })
      }
    }
  } else if (rung === 'R2') {
    for (const [text, side] of [
      [reference, 'reference'],
      [answer, 'answer'],
    ] as const) {
      for (const ch of text) {
        if (ch === TATWEEL) out.push({ from: ch, to: '', side })
      }
    }
  }
  return out
}

/**
 * The standard Arabic keyboard layout, one string per row. R6 tolerance reads
 * adjacency from this table; a device on an unknown layout gets no tolerance.
 */
export const ARABIC_KEYBOARD_LAYOUT = {
  id: 'arabic-standard',
  rows: ['ضصثقفغعهخحجد', 'شسيبلاتنمكط', 'ئءؤرلاىةوزظ'],
} as const

export function keysAdjacent(layout: { rows: readonly string[] }, a: string, b: string): boolean {
  for (const row of layout.rows) {
    const ia = row.indexOf(a)
    const ib = row.indexOf(b)
    if (ia >= 0 && ib >= 0) return Math.abs(ia - ib) === 1
  }
  return false
}

/** R6: same key length, exactly one position differs, and the pair is adjacent. */
function isTypoOf(referenceKey: string, answerKey: string): boolean {
  if (referenceKey.length !== answerKey.length) return false
  let diff = -1
  for (let i = 0; i < referenceKey.length; i += 1) {
    if (referenceKey[i] === answerKey[i]) continue
    if (diff >= 0) return false
    diff = i
  }
  if (diff < 0) return false
  return keysAdjacent(ARABIC_KEYBOARD_LAYOUT, referenceKey[diff]!, answerKey[diff]!)
}

function noteFor(rung: LadderRung, folded: FoldedChar[]): string | undefined {
  if (folded.length === 0) return undefined
  const first = folded[0]!
  if (rung === 'R3') return `hamza or alef form folded: ${first.from} read as ${first.to}`
  if (rung === 'R4') return `orthography folded: ${first.from} read as ${first.to}`
  if (rung === 'R5') return `digit form folded: ${first.from} read as ${first.to}`
  if (rung === 'R2') return 'tatweel removed for comparison'
  return undefined
}

/**
 * Grades `answer` against `reference` by walking the ladder in order. The
 * first rung whose keys agree wins, so the recorded rung is the cheapest
 * explanation of the match, and a folded answer never reports R0 (AC-02).
 *
 * `layout` is the device's keyboard layout; omit it (or pass null) on a device
 * whose layout is unknown, which disables R6 entirely.
 */
export function gradeWithLadder(
  reference: string,
  answer: string,
  policy: LadderGradePolicy = { maxRung: 'R6' },
  layout: { rows: readonly string[] } | null = ARABIC_KEYBOARD_LAYOUT,
): LadderGrade {
  const noteRungs = policy.noteRungs ?? NOTE_RUNGS
  const max = LADDER_RUNGS.indexOf(policy.maxRung)
  for (let i = 0; i <= max; i += 1) {
    const rung = LADDER_RUNGS[i]!
    if (rung === 'R6') {
      if (layout === null) continue
      const refKey = ladderKey(reference, 'R5')
      const ansKey = ladderKey(answer, 'R5')
      if (isTypoOf(refKey, ansKey)) {
        return {
          rung: 'R6',
          verdict: 'typo',
          folded: [],
          note: 'one key over on the keyboard layout',
          key: ansKey,
          affectsKnowledgeEstimate: false,
        }
      }
      continue
    }
    if (ladderKey(reference, rung) !== ladderKey(answer, rung)) continue
    const folded = listFolds(rung, reference, answer)
    const withNote = noteRungs.includes(rung)
    const note = withNote ? noteFor(rung, folded) : undefined
    return {
      rung,
      verdict: withNote ? 'correct-with-note' : 'correct',
      folded,
      ...(note !== undefined ? { note } : {}),
      key: ladderKey(answer, rung),
      affectsKnowledgeEstimate: true,
    }
  }
  return {
    rung: null,
    verdict: 'incorrect',
    folded: [],
    key: ladderKey(answer, policy.maxRung === 'R6' ? 'R5' : policy.maxRung),
    affectsKnowledgeEstimate: false,
  }
}

/** A per-learner orthography profile: which distinctions keep being folded. */
export function orthographyProfile(
  grades: readonly LadderGrade[],
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const grade of grades) {
    for (const fold of grade.folded) {
      const key = `${fold.from}→${fold.to}`
      counts[key] = (counts[key] ?? 0) + 1
    }
  }
  return counts
}
