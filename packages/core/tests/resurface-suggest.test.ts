import { describe, expect, it } from 'vitest'
import {
  countText,
  initialStrength,
  label,
  selected,
  suggestions,
  toggle,
  toSave,
} from '../src/resurface/suggest'

const candidates = [
  'Because it rains, the ground is wet here.',
  'Research shows 40 percent of readers stop.',
]

describe('suggested highlights (18.68 HLX-003)', () => {
  it('starts every candidate unchecked', () => {
    expect(suggestions(candidates).every((item) => !item.checked)).toBe(true)
  })

  it('nothing is saved without a tick', () => {
    expect(toSave(suggestions(candidates))).toEqual([])
    const one = toggle(suggestions(candidates), 1)
    expect(toSave(one)).toEqual([candidates[1]])
    expect(selected(one)).toEqual([candidates[1]])
  })

  it('a second toggle takes the tick away again', () => {
    const twice = toggle(toggle(suggestions(candidates), 0), 0)
    expect(selected(twice)).toEqual([])
  })

  it('says plainly that rules chose the sentences, not a model', () => {
    expect(label()).toEqual({ key: 'l7d.resurface.suggestLabel' })
  })

  it('counts what is on the checklist', () => {
    expect(countText(suggestions(candidates))).toEqual({
      key: 'l7d.resurface.suggestCount',
      params: { n: '2' },
    })
  })

  it('a saved suggestion is not treated as a strong highlight', () => {
    expect(initialStrength()).toBe(0.5)
  })
})
