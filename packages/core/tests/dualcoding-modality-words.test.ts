import { describe, expect, it } from 'vitest'
import { recommendDualCodingPrompt } from '../src/dualcoding'

const m = (t: string) => recommendDualCodingPrompt(t).modality

describe('modality suggestion keywords (SPR-502)', () => {
  it('keeps the documented order and examples', () => {
    expect(m('The cycle of the cell')).toBe('sketch_diagram')
    expect(m('Types of memory')).toBe('spatial_map')
    expect(m('Axiom of choice')).toBe('sensory_metaphor')
    expect(m('Paris')).toBe('concrete_exemplar')
    expect(m('A step and a proof')).toBe('sketch_diagram')
  })
  it('does not fire inside other words', () => {
    expect(m('An authentic canvas')).toBe('concrete_exemplar')
    expect(m('Footsteps in the snow')).toBe('concrete_exemplar')
  })
  it('still matches plurals and inflected forms', () => {
    expect(m('The steps of the method')).toBe('sketch_diagram')
    expect(m('Seven categories of tissue')).toBe('spatial_map')
    expect(m('Differences between the two')).toBe('spatial_map')
    expect(m('Three principles')).toBe('sensory_metaphor')
  })
  it('matches Arabic keywords, with the article and prefixes', () => {
    expect(m('مراحل انقسام الخلية')).toBe('sketch_diagram')
    expect(m('والعملية الحيوية')).toBe('sketch_diagram')
    expect(m('الفرق بين الفيروس والبكتيريا')).toBe('spatial_map')
    expect(m('أنواع الذاكرة')).toBe('spatial_map')
    expect(m('برهان فيثاغورس')).toBe('sensory_metaphor')
    expect(m('القاعدة الذهبية')).toBe('sensory_metaphor')
    expect(m('باريس عاصمة فرنسا')).toBe('concrete_exemplar')
  })
})
