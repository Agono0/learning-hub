/**
 * Recent values and form prefill (spec 16.67 OBS-004): a repeat use moves the value to the front
 * instead of duplicating it, the field prefills from it, the options list carries past choices, and
 * clearing or resetting actually forgets.
 */
import { describe, expect, it } from 'vitest'
import {
  RECENT_VALUES_PER_FIELD,
  choiceOptions,
  clearFieldDefaults,
  prefillField,
  prefillForm,
  recentValues,
  recordRecentValue,
  resetDefaults,
} from '../src/cognitive/defaults'

describe('recent values', () => {
  it('prefills a field from the last value used', () => {
    const store = recordRecentValue({}, 'deck', 'Arabic 101', 1_000)
    expect(prefillField('deck', store)).toEqual({ value: 'Arabic 101', source: 'recent' })
    expect(prefillField('untouched', store)).toEqual({ value: null, source: 'none' })
  })

  it('treats a case or spacing variant as the same value and counts the use', () => {
    let store = recordRecentValue({}, 'city', 'Cairo', 1_000)
    store = recordRecentValue(store, 'city', '  cairo ', 2_000)
    const values = recentValues(store, 'city')
    expect(values).toHaveLength(1)
    expect(values[0]).toMatchObject({ value: 'cairo', at: 2_000, uses: 2 })
  })

  it('keeps the newest first and caps the list', () => {
    let store = {}
    for (let i = 0; i < RECENT_VALUES_PER_FIELD + 2; i++) {
      store = recordRecentValue(store, 'topic', `topic ${i}`, 1_000 + i)
    }
    const values = recentValues(store, 'topic')
    expect(values).toHaveLength(RECENT_VALUES_PER_FIELD)
    expect(values[0]!.value).toBe(`topic ${RECENT_VALUES_PER_FIELD + 1}`)
  })

  it('ignores empty input instead of storing a blank default', () => {
    expect(recordRecentValue({}, 'deck', '   ', 1_000)).toEqual({})
  })
})

describe('options and reset', () => {
  it('offers recent values before suggestions, deduplicated', () => {
    const store = recordRecentValue({}, 'tag', 'verbs', 1_000)
    expect(choiceOptions('tag', store, ['Verbs', 'nouns'])).toEqual(['verbs', 'nouns'])
  })

  it('prefills only the fields with something to reuse', () => {
    const store = recordRecentValue({}, 'deck', 'Arabic 101', 1_000)
    expect(prefillForm(['deck', 'tag'], store)).toEqual({ deck: 'Arabic 101' })
  })

  it('clears one field and resets everything', () => {
    let store = recordRecentValue({}, 'deck', 'Arabic 101', 1_000)
    store = recordRecentValue(store, 'tag', 'verbs', 1_000)
    expect(recentValues(clearFieldDefaults(store, 'deck'), 'deck')).toEqual([])
    expect(resetDefaults()).toEqual({})
  })
})
