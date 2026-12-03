/**
 * Suggesting mode, the parts spec 09 COL-037 adds to the PGS-314 base: a proposal
 * can replace text as well as insert or delete it, and it can change a row's
 * property instead of its text. Around those it owns the pending count a page
 * header shows, the publish gate, and the "waiting" state a proposal takes while
 * the block it targets is being edited.
 *
 * The insert and delete rules, grouping, stale detection and rebase stay in
 * `@learning-hub/core/comments/suggestions`; this module does not repeat them.
 */
import { applySuggestionText, type Suggestion } from '../comments/suggestions'

/** Every kind of proposal a page can hold. */
export const SUGGESTION_KINDS = ['insert', 'delete', 'replace', 'property'] as const
export type SuggestingKind = (typeof SUGGESTION_KINDS)[number]

/** A proposal over a block's text. `text` is struck, `replacement` goes in its place. */
export interface TextProposal {
  kind: 'insert' | 'delete' | 'replace'
  startOffset: number
  endOffset: number
  text: string
  /** Set on a replace only: what takes the struck text's place. */
  replacement?: string
}

/** A proposal over one property of a row, such as its status or its date. */
export interface PropertyProposal {
  kind: 'property'
  key: string
  from: string | null
  to: string | null
}

export type Proposal = TextProposal | PropertyProposal

/** True when a proposal changes text rather than a property. */
export function isTextProposal(proposal: Proposal): proposal is TextProposal {
  return proposal.kind !== 'property'
}

/**
 * The block text with one text proposal applied. A replace strikes the range and
 * puts the replacement in its place; an insert or delete behaves as PGS-314 does.
 */
export function applyProposal(blockText: string, proposal: Proposal): string {
  if (!isTextProposal(proposal)) return blockText
  if (proposal.kind === 'replace') {
    const chars = [...blockText]
    const start = Math.max(0, Math.min(proposal.startOffset, chars.length))
    const end = Math.max(start, Math.min(proposal.endOffset, chars.length))
    return [...chars.slice(0, start), ...(proposal.replacement ?? ''), ...chars.slice(end)].join('')
  }
  return applySuggestionText(blockText, {
    id: 'apply',
    pageId: '',
    blockId: '',
    kind: proposal.kind,
    payload: {
      startOffset: proposal.startOffset,
      endOffset: proposal.endOffset,
      text: proposal.text,
    },
    createdBy: '',
    createdAt: 0,
    updatedAt: 0,
    state: 'open',
    decidedBy: null,
    decidedAt: null,
    baseRevision: 0,
  } satisfies Suggestion)
}

/** A property's value with one property proposal applied, or the same map when it does not fit. */
export function applyPropertyProposal(
  properties: Readonly<Record<string, string | null>>,
  proposal: Proposal,
): Record<string, string | null> {
  if (isTextProposal(proposal)) return { ...properties }
  return { ...properties, [proposal.key]: proposal.to }
}

/** True when a property proposal still matches the value it was written against. */
export function propertyProposalFits(
  properties: Readonly<Record<string, string | null>>,
  proposal: Proposal,
): boolean {
  if (isTextProposal(proposal)) return true
  return (properties[proposal.key] ?? null) === proposal.from
}

/** The count a page header shows: proposals nobody has answered yet. */
export function pendingSuggestionCount(suggestions: readonly { state: string }[]): number {
  return suggestions.filter(
    (suggestion) => suggestion.state === 'open' || suggestion.state === 'stale',
  ).length
}

/**
 * Whether a page may be published with proposals still open. A page only waits
 * when its owner requires review; otherwise pending proposals are simply left
 * out of what is published.
 */
export function suggestionPublishGate(input: {
  pendingCount: number
  ownerRequiresReview: boolean
}): { blocked: boolean; reason: 'suggestions.pending' | null } {
  if (input.ownerRequiresReview && input.pendingCount > 0)
    return { blocked: true, reason: 'suggestions.pending' }
  return { blocked: false, reason: null }
}

/**
 * A proposal whose target block someone else is editing waits instead of applying,
 * and says so; once that edit settles it is reviewed as usual.
 */
export function suggestionWaiting(input: {
  blockEditorId: string | null
  proposerId: string
  settled: boolean
}): boolean {
  if (input.settled) return false
  if (!input.blockEditorId) return false
  return input.blockEditorId !== input.proposerId
}

/** A stale proposal cannot be accepted until it is rebased or rejected. */
export function staleBlocksAccept(state: string): boolean {
  return state === 'stale'
}
