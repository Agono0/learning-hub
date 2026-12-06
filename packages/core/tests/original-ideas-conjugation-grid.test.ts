import { describe, expect, it } from 'vitest'
import {
  buildConjugationGrid,
  gradeConjugation,
  isVerifiedForm,
  slotRootIntoPattern,
  type ParadigmForm,
  type VerbLexEntry,
} from '../src/original-ideas/conjugation-grid'

// AC-04 fixtures: one synthetic sound verb, one hollow, one defective, each
// with a small hand-checked paradigm. No machine-only forms are graded.
const VERBS: VerbLexEntry[] = [
  {
    verbId: 'v-ktb-1',
    root: 'كتب',
    form: 1,
    weakness: 'sound',
    transitivity: 'transitive',
    gloss: 'to write',
    source: 'author',
  },
  {
    verbId: 'v-qwl-1',
    root: 'قول',
    form: 1,
    weakness: 'hollow',
    transitivity: 'intransitive',
    gloss: 'to say',
    source: 'author',
  },
  {
    verbId: 'v-dxw-1',
    root: 'دعو',
    form: 1,
    weakness: 'defective',
    transitivity: 'transitive',
    gloss: 'to call',
    source: 'author',
  },
]

const form = (verbId: string, surface: string, verifiedBy: string | null): ParadigmForm => ({
  verbId,
  tense: 'past',
  person: 3,
  number: 'singular',
  gender: 'masculine',
  surface,
  generatedBy: verifiedBy === null ? 'machine' : 'author',
  verifiedBy,
})

describe('OI-P1 conjugation grid (AC-04)', () => {
  it('attributes a wrong derived form to the form axis', () => {
    const grade = gradeConjugation('كَتَّبَ', form('v-ktb-1', 'كَتَبَ', 'tester'), {
      otherFormSurfaces: ['كَتَّبَ'],
      otherEndingSurfaces: ['كَتَبْتَ', 'كَتَبُوا'],
    })
    expect(grade).toMatchObject({ gradeable: true, verdict: 'incorrect', axis: 'form' })
  })

  it('attributes a hollow verb conjugated as sound to the weakness axis', () => {
    const grade = gradeConjugation('قَوَلَ', form('v-qwl-1', 'قَالَ', 'tester'), {
      otherFormSurfaces: [],
      soundVersionSurface: 'قَوَلَ',
      otherEndingSurfaces: ['قُلْتَ'],
    })
    expect(grade).toMatchObject({ gradeable: true, verdict: 'incorrect', axis: 'weakness' })
  })

  it('attributes a wrong person ending to the ending axis', () => {
    const grade = gradeConjugation('كَتَبْتَ', form('v-ktb-1', 'كَتَبَ', 'tester'), {
      otherFormSurfaces: [],
      otherEndingSurfaces: ['كَتَبْتَ', 'كَتَبُوا'],
    })
    expect(grade).toMatchObject({ gradeable: true, verdict: 'incorrect', axis: 'ending' })
  })

  it('an unverified generated form is never graded: not gradeable, no verdict', () => {
    const unverified = form('v-dxw-1', 'دَعَا', null)
    expect(isVerifiedForm(unverified)).toBe(false)
    const grade = gradeConjugation('دَعَا', unverified, {
      otherFormSurfaces: [],
      otherEndingSurfaces: [],
    })
    expect(grade).toEqual({ gradeable: false, reason: 'unverified-form' })
  })

  it('a correct answer is correct and carries no axis', () => {
    const grade = gradeConjugation('كَتَبَ', form('v-ktb-1', 'كَتَبَ', 'tester'), {
      otherFormSurfaces: ['كَتَّبَ'],
      otherEndingSurfaces: [],
    })
    expect(grade).toMatchObject({ gradeable: true, verdict: 'correct', axis: null })
  })

  it('an unmatched wrong answer is attributed unknown, not guessed', () => {
    const grade = gradeConjugation('ذَهَبَ', form('v-ktb-1', 'كَتَبَ', 'tester'), {
      otherFormSurfaces: [],
      otherEndingSurfaces: [],
    })
    expect(grade).toMatchObject({ gradeable: true, verdict: 'incorrect', axis: 'unknown' })
  })

  it('the grid reports coverage per cell and says Form I varies', () => {
    const grid = buildConjugationGrid(
      [
        { deckId: 'd1', form: 1, weakness: 'sound', introducedAt: '2026-01-01' },
        { deckId: 'd1', form: 1, weakness: 'hollow', introducedAt: '2026-01-01' },
      ],
      VERBS,
      [form('v-ktb-1', 'كَتَبَ', 'tester'), form('v-dxw-1', 'دَعَا', null)],
    )
    expect(grid.formIVaries).toBe(true)
    const sound = grid.cells.find((c) => c.weakness === 'sound')!
    expect(sound.verbCount).toBe(1)
    expect(sound.drillable).toBe(true)
    const hollow = grid.cells.find((c) => c.weakness === 'hollow')!
    expect(hollow.verbCount).toBe(1)
    expect(hollow.drillable).toBe(false)
  })

  it('slots root letters into the pattern template for the why panel', () => {
    expect(slotRootIntoPattern('كتب', 2)).toBe('كَتَّبَ')
    expect(slotRootIntoPattern('كتب', 10)).toBe('اسْتَكْتَبَ')
    expect(slotRootIntoPattern('شرب', 8)).toBe('اشْتَرَبَ')
    expect(slotRootIntoPattern('كتب', 1)).toBe('كَتَبَ')
  })
})
