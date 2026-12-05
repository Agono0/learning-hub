/**
 * Every shipped preset must build a paper.
 *
 * The presets are what a person starts from, so a preset that cannot be assembled
 * is a broken starting point, not an edge case. This iterates the whole list
 * rather than naming the two that were wrong: a new preset is covered the moment
 * it is added, and a rule that refuses a configuration (the partial-credit guard)
 * cannot quietly turn one of them into a dead option.
 */
import { describe, expect, it } from 'vitest'
import { buildPaper, EXAM_PROFILE_PRESETS, type ExamPoolCard } from '../src/exam-profiles'

/** A card of `type` that can be graded, so the paper can be assembled from it. */
const card = (id: number, type: string): ExamPoolCard =>
  type === 'mcq'
    ? { id, type, prompt: `Q${id}`, options: ['A', 'B', 'C'], answerIndex: 1 }
    : { id, type, prompt: `Q${id}`, accepted: [`answer ${id}`] }

describe('shipped presets', () => {
  it('has presets to check', () => {
    expect(EXAM_PROFILE_PRESETS.length).toBeGreaterThan(0)
  })

  for (const preset of EXAM_PROFILE_PRESETS) {
    it(`builds a paper: ${preset.id}`, () => {
      // The pool is made from the preset's own sections, so every mix is supplied
      // and a shortfall would mean the preset asks for more than it can ever get.
      const pool: ExamPoolCard[] = []
      let id = 1000
      for (const section of preset.config.sections) {
        // `count` is a number or a {min,max} range; take the largest the preset allows.
        const wanted = typeof section.count === 'number' ? section.count : section.count.max
        for (const mix of section.mix) {
          for (let i = 0; i < wanted; i += 1) pool.push(card((id += 1), mix.type))
        }
      }

      const paper = buildPaper(preset.config, pool, { seed: 1, sourceCount: 1 })
      expect(paper.sections.length).toBe(preset.config.sections.length)
      for (const section of paper.sections) {
        expect(section.questions.length).toBeGreaterThan(0)
      }
    })
  }

  // The loop above supplies a pool made from the preset's own sections, so it can only ever
  // prove that a preset is internally consistent. This one supplies the pool a learner actually
  // has: every studio in this app writes `type: 'basic'` cards (the composer, dual-coding, Feynman,
  // interleaving and skills studios all insert it) and `db:seed` creates no cards at all. Before
  // #3088 four of the five presets refused that pool with `mix_empties_pool`, so no offline pack
  // could be downloaded from a deck built here.
  for (const preset of EXAM_PROFILE_PRESETS) {
    it(`builds from a deck of the cards this app writes: ${preset.id}`, () => {
      const pool: ExamPoolCard[] = Array.from({ length: 60 }, (_, i) => card(i + 1, 'basic'))
      const paper = buildPaper(preset.config, pool, { seed: 1, sourceCount: 1, smallPool: 'scale' })
      expect(paper.sections.length).toBe(preset.config.sections.length)
      for (const section of paper.sections) {
        expect(section.questions.length).toBeGreaterThan(0)
      }
    })
  }

  it('offers no preset that asks for credit per part', () => {
    for (const preset of EXAM_PROFILE_PRESETS) {
      expect(preset.config.scoring.partialCredit).toBe('none')
    }
  })
})
