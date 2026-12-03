/** Suggesting mode additions (spec 09 COL-037): replace, property changes, pending count, publish gate. */
import { describe, expect, it } from 'vitest'
import {
  SUGGESTION_KINDS,
  applyProposal,
  applyPropertyProposal,
  isTextProposal,
  pendingSuggestionCount,
  propertyProposalFits,
  staleBlocksAccept,
  suggestionPublishGate,
  suggestionWaiting,
} from '../src/collaboration/suggesting'

describe('applying a proposal', () => {
  it('replaces a range with the proposed text', () => {
    expect(
      applyProposal('The plan is long.', {
        kind: 'replace',
        startOffset: 12,
        endOffset: 16,
        text: 'long',
        replacement: 'short',
      }),
    ).toBe('The plan is short.')
  })

  it('keeps insert and delete behaviour from the suggestion base', () => {
    expect(applyProposal('ab', { kind: 'insert', startOffset: 1, endOffset: 1, text: 'X' })).toBe(
      'aXb',
    )
    expect(applyProposal('abc', { kind: 'delete', startOffset: 1, endOffset: 2, text: 'b' })).toBe(
      'ac',
    )
  })

  it('clamps a replace range to the text it is given', () => {
    expect(
      applyProposal('ab', {
        kind: 'replace',
        startOffset: 1,
        endOffset: 99,
        text: 'b',
        replacement: 'Z',
      }),
    ).toBe('aZ')
  })

  it('changes one property and leaves the rest alone', () => {
    const proposal = { kind: 'property' as const, key: 'status', from: 'Draft', to: 'Ready' }
    expect(applyPropertyProposal({ status: 'Draft', owner: 'me' }, proposal)).toEqual({
      status: 'Ready',
      owner: 'me',
    })
    expect(isTextProposal(proposal)).toBe(false)
  })

  it('is stale when the property moved on since the proposal', () => {
    const proposal = { kind: 'property' as const, key: 'status', from: 'Draft', to: 'Ready' }
    expect(propertyProposalFits({ status: 'Draft' }, proposal)).toBe(true)
    expect(propertyProposalFits({ status: 'Done' }, proposal)).toBe(false)
    expect(propertyProposalFits({}, { ...proposal, from: null })).toBe(true)
  })
})

describe('pending count and the publish gate', () => {
  it('counts open and stale proposals only', () => {
    expect(
      pendingSuggestionCount([
        { state: 'open' },
        { state: 'stale' },
        { state: 'accepted' },
        { state: 'rejected' },
      ]),
    ).toBe(2)
  })

  it('blocks publishing only when the owner requires review', () => {
    expect(suggestionPublishGate({ pendingCount: 2, ownerRequiresReview: true })).toEqual({
      blocked: true,
      reason: 'suggestions.pending',
    })
    expect(suggestionPublishGate({ pendingCount: 2, ownerRequiresReview: false })).toEqual({
      blocked: false,
      reason: null,
    })
    expect(suggestionPublishGate({ pendingCount: 0, ownerRequiresReview: true })).toEqual({
      blocked: false,
      reason: null,
    })
  })

  it('lists every kind and refuses a stale accept', () => {
    expect(SUGGESTION_KINDS).toEqual(['insert', 'delete', 'replace', 'property'])
    expect(staleBlocksAccept('stale')).toBe(true)
    expect(staleBlocksAccept('open')).toBe(false)
  })
})

describe('waiting for the block to settle', () => {
  it('waits only while someone else is editing the block', () => {
    expect(suggestionWaiting({ blockEditorId: 'nour', proposerId: 'me', settled: false })).toBe(
      true,
    )
    expect(suggestionWaiting({ blockEditorId: 'me', proposerId: 'me', settled: false })).toBe(false)
    expect(suggestionWaiting({ blockEditorId: 'nour', proposerId: 'me', settled: true })).toBe(
      false,
    )
    expect(suggestionWaiting({ blockEditorId: null, proposerId: 'me', settled: false })).toBe(false)
  })
})
