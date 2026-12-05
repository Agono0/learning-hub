/**
 * The embodied-learning draft (#2331).
 *
 * The route behind the studio is stateless, so the studio keeps its own copy of the scenario, the
 * text and the reports on the device. These checks are on the payload contract: a saved draft comes
 * back whole, and anything that cannot be read back returns null rather than a half-filled studio.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  EMBODIED_DRAFT_KEY,
  readEmbodiedDraft,
  writeEmbodiedDraft,
} from '../../src/lib/embodied-draft'

const DRAFT = {
  scenario: { id: 'gesture-1', title: 'Mitosis by gesture' },
  tab: 'enact' as const,
  elementsText: 'chromosomes\nspindle',
  planReport: { score: 4, missing: ['centromere'] },
  mismatchText: 'it goes like this',
  mismatchReport: { mismatches: 2 },
  enactedHits: '3',
  enactedTotal: '5',
  verbalHits: '2',
  verbalTotal: '5',
  enactmentReport: { score: 61 },
}

describe('embodied draft', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns the draft it was given', () => {
    expect(writeEmbodiedDraft(DRAFT)).toBe(true)
    expect(readEmbodiedDraft()).toEqual(DRAFT)
  })

  it('returns null when nothing is stored', () => {
    expect(readEmbodiedDraft()).toBeNull()
  })

  it('returns null for a payload from another version', () => {
    window.localStorage.setItem(EMBODIED_DRAFT_KEY, JSON.stringify({ v: 2, tab: 'enact' }))
    expect(readEmbodiedDraft()).toBeNull()
  })

  it('returns null for a payload that is not JSON', () => {
    window.localStorage.setItem(EMBODIED_DRAFT_KEY, 'not json')
    expect(readEmbodiedDraft()).toBeNull()
  })

  it('fills a missing tab and missing counts rather than returning a broken draft', () => {
    window.localStorage.setItem(EMBODIED_DRAFT_KEY, JSON.stringify({ v: 1, elementsText: 'x' }))
    const draft = readEmbodiedDraft()
    expect(draft?.tab).toBe('scenarios')
    expect(draft?.enactedHits).toBe('0')
    expect(draft?.elementsText).toBe('x')
  })
})
