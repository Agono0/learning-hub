import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  CLEAN_RECALLS_TO_PROMOTE,
  accuracyByDensity,
  applyAuthorEdit,
  initialDensityState,
  projectVocalization,
  recordDensityAttempt,
  recordDensityRecall,
  setDensity,
  visibleMarks,
  type VocalizationOverlay,
} from '../src/original-ideas/vocalization-density'

const hash = (s: string) => createHash('sha256').update(s).digest('hex')

// AC-01 fixture: one synthetic card with a fully vocalized five-word sentence.
// Base text is bare; the overlay carries every mark with provenance.
const BASE = 'كتب الولد الدرس في البيت'
const OVERLAY: VocalizationOverlay = {
  overlayVersion: 1,
  marks: [
    // كَتَبَ - the first fatha decides the minimal pair كَتَبَ / كُتُب, so it is core.
    { offset: 0, marks: 'َ', provenance: 'authored', core: true, reason: 'minimal pair: كَتَبَ / كُتُب' },
    { offset: 1, marks: 'َ', provenance: 'authored', core: false },
    { offset: 2, marks: 'َ', provenance: 'machine', core: false, confirmed: false },
    // الوَلَدُ
    { offset: 5, marks: 'َ', provenance: 'authored', core: false },
    { offset: 6, marks: 'َ', provenance: 'authored', core: false },
    { offset: 7, marks: 'ُ', provenance: 'imported', core: false },
    // الدَّرسَ
    { offset: 10, marks: 'َ', provenance: 'authored', core: false },
    { offset: 11, marks: 'َّ', provenance: 'authored', core: false },
    { offset: 12, marks: 'َ', provenance: 'authored', core: false },
    { offset: 13, marks: 'َ', provenance: 'machine', core: false, confirmed: false },
    // فِي
    { offset: 15, marks: 'ِ', provenance: 'authored', core: false },
    // البَيتِ
    { offset: 19, marks: 'َ', provenance: 'authored', core: false },
    { offset: 20, marks: 'ِ', provenance: 'imported', core: false },
  ],
}

describe('OI-T1 vocalization density (AC-01)', () => {
  it('never mutates the stored text at any density', () => {
    const before = hash(BASE)
    const overlayBefore = hash(JSON.stringify(OVERLAY.marks))
    for (const density of ['full', 'core', 'none'] as const) {
      projectVocalization(BASE, OVERLAY, density)
    }
    expect(hash(BASE)).toBe(before)
    expect(hash(JSON.stringify(OVERLAY.marks))).toBe(overlayBefore)
  })

  it('core removes at least one mark and keeps at least one, and equals neither neighbor', () => {
    const full = projectVocalization(BASE, OVERLAY, 'full')
    const core = projectVocalization(BASE, OVERLAY, 'core')
    const none = projectVocalization(BASE, OVERLAY, 'none')
    expect(none.text).toBe(BASE)
    expect(full.spans.length).toBe(OVERLAY.marks.length)
    expect(core.spans.length).toBeGreaterThanOrEqual(1)
    expect(core.spans.length).toBeLessThan(full.spans.length)
    expect(core.text).not.toBe(full.text)
    expect(core.text).not.toBe(none.text)
    expect(core.spans[0]).toMatchObject({ marks: 'َ', reason: 'minimal pair: كَتَبَ / كُتُب' })
  })

  it('marks machine marks provisional and author marks confirmed', () => {
    const full = projectVocalization(BASE, OVERLAY, 'full')
    const machine = full.spans.filter((s) => s.provenance === 'machine')
    expect(machine.length).toBeGreaterThan(0)
    expect(machine.every((s) => s.provisional)).toBe(true)
    expect(full.spans.find((s) => s.provenance === 'authored')!.provisional).toBe(false)
  })

  it('records the density on every attempt row', () => {
    let state = initialDensityState()
    const attempts = []
    for (const correct of [true, true, true]) {
      attempts.push(
        recordDensityAttempt(
          {
            cardId: 'card-1',
            learnerId: 'learner-1',
            answerRaw: 'كتب',
            answerNormalized: 'كتب',
            correct,
            latencyMs: 900,
            ts: '2026-12-05T20:00:00.000Z',
          },
          state,
        ),
      )
      state = recordDensityRecall(state, correct)
    }
    expect(attempts[0]!.density).toBe('full')
    expect(attempts[1]!.density).toBe('full')
    // Two clean recalls promote full to core; the third attempt lands there.
    expect(attempts[2]!.density).toBe('core')
  })

  it('promotes only after two clean recalls and regresses without touching intervals', () => {
    let state = initialDensityState()
    state = recordDensityRecall(state, true)
    expect(state.current).toBe('full')
    expect(state.cleanStreak).toBe(1)
    state = recordDensityRecall(state, true)
    expect(state.current).toBe('core')
    expect(CLEAN_RECALLS_TO_PROMOTE).toBe(2)
    state = recordDensityRecall(state, false)
    expect(state).toEqual({ current: 'core', cleanStreak: 0 })
    state = setDensity(state, 'full')
    expect(state.current).toBe('full')
  })

  it('keeps per-density accuracy for the review strip', () => {
    const state = initialDensityState()
    const attempts = [
      recordDensityAttempt(
        {
          cardId: 'c',
          learnerId: 'l',
          answerRaw: 'a',
          answerNormalized: 'a',
          correct: true,
          latencyMs: 1,
          ts: 't',
        },
        state,
      ),
      recordDensityAttempt(
        {
          cardId: 'c',
          learnerId: 'l',
          answerRaw: 'b',
          answerNormalized: 'b',
          correct: false,
          latencyMs: 1,
          ts: 't',
          density: 'core',
        },
        state,
      ),
    ]
    const byDensity = accuracyByDensity(attempts)
    expect(byDensity.full).toEqual({ attempts: 1, correct: 1 })
    expect(byDensity.core).toEqual({ attempts: 1, correct: 0 })
  })

  it('applies author edits as authored marks and never overwrites machine marks', () => {
    const edited = applyAuthorEdit(OVERLAY, { offset: 2, marks: 'ُ', core: true })
    expect(edited.overlayVersion).toBe(2)
    const atOffset = edited.marks.filter((m) => m.offset === 2)
    expect(atOffset.some((m) => m.provenance === 'machine')).toBe(true)
    expect(atOffset.some((m) => m.provenance === 'authored' && m.marks === 'ُ')).toBe(true)
    expect(visibleMarks(edited, 'core').map((m) => m.offset)).toContain(2)
  })
})
