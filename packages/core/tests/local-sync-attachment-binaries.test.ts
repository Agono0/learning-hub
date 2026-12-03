/** Spec 26 LSYN-032: attachment references and binaries across a merge. */
import { describe, expect, it } from 'vitest'
import {
  binaryState,
  binaryStorageKey,
  dedupeByContentHash,
  shouldFetchBinaryNow,
  showsMissingBadge,
} from '../src/local-sync/attachments'

describe('binary state (rules 1 and 2)', () => {
  it('reports present when this device holds the bytes', () => {
    expect(binaryState({ availableElsewhere: true, presentLocally: true })).toBe('present')
    expect(binaryState({ availableElsewhere: false, presentLocally: true })).toBe('present')
  })

  it('reports not_fetched when a peer has the bytes and this device does not', () => {
    expect(binaryState({ availableElsewhere: true, presentLocally: false })).toBe('not_fetched')
  })

  it('reports missing, not an error, when neither side has the bytes', () => {
    const state = binaryState({ availableElsewhere: false, presentLocally: false })
    expect(state).toBe('missing')
    expect(showsMissingBadge(state)).toBe(true)
    expect(showsMissingBadge('not_fetched')).toBe(false)
    expect(showsMissingBadge('present')).toBe(false)
  })
})

describe('fetch policy (rule 4)', () => {
  it('never pulls during a merge when on-demand is on', () => {
    expect(shouldFetchBinaryNow({ state: 'not_fetched', onDemand: true })).toBe(false)
    expect(shouldFetchBinaryNow({ state: 'not_fetched', onDemand: false })).toBe(true)
  })

  it('does not fetch what is present, missing or already local', () => {
    expect(shouldFetchBinaryNow({ state: 'present', onDemand: false })).toBe(false)
    expect(shouldFetchBinaryNow({ state: 'missing', onDemand: false })).toBe(false)
  })
})

describe('content addressing (rules 1 and 3)', () => {
  it('dedupes identical bytes to one stored binary, stably', () => {
    const deduped = dedupeByContentHash([
      { contentHash: 'aaa', byteLength: 10 },
      { contentHash: 'bbb', byteLength: 20 },
      { contentHash: 'aaa', byteLength: 10 },
    ])
    expect(deduped.map((ref) => ref.contentHash)).toEqual(['aaa', 'bbb'])
  })

  it('names the stored binary by its hash, so two devices agree without coordinating', () => {
    expect(binaryStorageKey('abc123')).toBe('attachments/abc123')
  })
})
