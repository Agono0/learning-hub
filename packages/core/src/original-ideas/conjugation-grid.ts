/**
 * @file conjugation-grid.ts
 * @description OI-P1 (spec 23, original ideas): conjugation drills generated
 * from a form-by-weakness matrix, with errors attributed to an axis (AC-04).
 *
 * The two axes that organize the Arabic verb system - derived form (I to X)
 * and root weakness (sound, hollow, defective, doubled) - are made visible as
 * a grid. Errors are attributed to an axis: wrong form, wrong weakness
 * handling, or wrong person/number ending. A machine-generated form no human
 * has checked is never graded against: it returns a "not gradeable" state, not
 * a verdict. This drill is MSA-only and labeled that way.
 *
 * Pure, no I/O. The lexicon and paradigms are data the caller supplies.
 */

export const VERB_FORMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
export type VerbForm = (typeof VERB_FORMS)[number]

export const WEAKNESS_CLASSES = ['sound', 'hollow', 'defective', 'doubled'] as const
export type WeaknessClass = (typeof WEAKNESS_CLASSES)[number]

/** One verb in the tagged lexicon. */
export interface VerbLexEntry {
  verbId: string
  root: string
  form: VerbForm
  weakness: WeaknessClass
  transitivity: 'transitive' | 'intransitive'
  gloss: string
  source: 'author' | 'analyzer' | 'imported'
}

/**
 * One cell of one verb's paradigm. `verifiedBy` is the human who checked the
 * surface; a machine-generated form with no checker stays unverified and the
 * drill must not grade against it.
 */
export interface ParadigmForm {
  verbId: string
  tense: 'past' | 'present'
  person: 1 | 2 | 3
  number: 'singular' | 'dual' | 'plural'
  gender: 'masculine' | 'feminine'
  surface: string
  generatedBy: 'author' | 'machine'
  verifiedBy: string | null
}

/** True when a human checked this form. Unverified forms are not gradeable. */
export function isVerifiedForm(form: ParadigmForm): boolean {
  return form.verifiedBy !== null
}

/** One grid cell: a form-by-weakness pair the curriculum has introduced. */
export interface ConjugationCell {
  deckId: string
  form: VerbForm
  weakness: WeaknessClass
  introducedAt: string
}

export interface ConjugationGridCell extends ConjugationCell {
  /** Verbs the lexicon has for this cell. */
  verbCount: number
  /** Paradigm forms for this cell that a human verified. */
  verifiedForms: number
  /** True when the cell can be drilled (has verified forms); else it is an example-only cell. */
  drillable: boolean
}

export interface ConjugationGrid {
  cells: ConjugationGridCell[]
  /** Form I stems vary by verb; the grid says so and does not pretend otherwise. */
  formIVaries: true
}

/** Builds the grid view: cells with coverage, locked cells simply absent. */
export function buildConjugationGrid(
  cells: readonly ConjugationCell[],
  lexicon: readonly VerbLexEntry[],
  paradigms: readonly ParadigmForm[],
): ConjugationGrid {
  return {
    formIVaries: true,
    cells: cells.map((cell) => {
      const verbs = lexicon.filter((v) => v.form === cell.form && v.weakness === cell.weakness)
      const verbIds = new Set(verbs.map((v) => v.verbId))
      const verifiedForms = paradigms.filter(
        (p) => verbIds.has(p.verbId) && isVerifiedForm(p),
      ).length
      return { ...cell, verbCount: verbs.length, verifiedForms, drillable: verifiedForms > 0 }
    }),
  }
}

export type ConjugationErrorAxis = 'form' | 'weakness' | 'ending' | 'unknown'

export type ConjugationGrade =
  | { gradeable: false; reason: 'unverified-form' }
  | {
      gradeable: true
      verdict: 'correct' | 'incorrect'
      /** Present on an incorrect verdict: which axis the error lives on. */
      axis: ConjugationErrorAxis | null
      expected: string
    }

/** The surfaces the answer is compared against for axis attribution. */
export interface ConjugationConfusables {
  /**
   * Same person/number/tense of OTHER derived forms of roots the learner is
   * drilling (e.g. the Form II stem produced for a Form I target).
   */
  otherFormSurfaces: readonly string[]
  /**
   * The target conjugated as if its root were sound (e.g. a hollow verb
   * conjugated as sound). Absent for a sound target.
   */
  soundVersionSurface?: string
  /** Same verb, same form and tense, other person/number/gender endings. */
  otherEndingSurfaces: readonly string[]
}

/**
 * Grades one conjugation attempt (AC-04). An unverified target is never
 * graded. A wrong answer is attributed to exactly one axis: the answer matches
 * another form's surface (form), the as-if-sound rendering of the target
 * (weakness), or another ending of the same cell (ending). NFC compared.
 */
export function gradeConjugation(
  answer: string,
  target: ParadigmForm,
  confusables: ConjugationConfusables,
): ConjugationGrade {
  if (!isVerifiedForm(target)) {
    return { gradeable: false, reason: 'unverified-form' }
  }
  const typed = answer.normalize('NFC').trim()
  const expected = target.surface.normalize('NFC')
  if (typed === expected) {
    return { gradeable: true, verdict: 'correct', axis: null, expected }
  }
  const axis: ConjugationErrorAxis = confusables.otherFormSurfaces
    .map((s) => s.normalize('NFC'))
    .includes(typed)
    ? 'form'
    : confusables.soundVersionSurface !== undefined &&
        confusables.soundVersionSurface.normalize('NFC') === typed
      ? 'weakness'
      : confusables.otherEndingSurfaces.map((s) => s.normalize('NFC')).includes(typed)
        ? 'ending'
        : 'unknown'
  return { gradeable: true, verdict: 'incorrect', axis, expected }
}

/**
 * Past-tense 3ms templates per derived form, with ف ع ل as the root slots.
 * Form I is a placeholder shape only: its stems vary by verb and the cell
 * detail view says so.
 */
export const FORM_TEMPLATES: Record<VerbForm, string> = {
  1: 'فَعَلَ',
  2: 'فَعَّلَ',
  3: 'فاعَلَ',
  4: 'أَفْعَلَ',
  5: 'تَفَعَّلَ',
  6: 'تَفاعَلَ',
  7: 'انْفَعَلَ',
  8: 'افْتَعَلَ',
  9: 'افْعَلَّ',
  10: 'اسْتَفْعَلَ',
}

const ROOT_SLOTS = ['ف', 'ع', 'ل'] as const

/**
 * The "why" panel: the root letters slotted into the form's pattern template,
 * e.g. root ك-ت-ب in Form II reads كَتَّبَ. Roots must carry exactly three
 * letters; a quadriliteral root is out of this drill's scope and returns null.
 */
export function slotRootIntoPattern(root: string, form: VerbForm): string | null {
  const letters = [...root.normalize('NFC')].filter((ch) => ch !== ' ' && ch !== '-')
  if (letters.length !== 3) return null
  let out = FORM_TEMPLATES[form]
  for (let i = 0; i < 3; i += 1) {
    out = out.replace(ROOT_SLOTS[i]!, letters[i]!)
  }
  return out
}
