/**
 * Suggestion mode (spec PGS-314).
 *
 * In suggestion mode an edit becomes a proposal an editor accepts or rejects. A
 * person without edit rights always suggests. A run of typing is one change
 * group until a pause of 3 seconds or a caret move. Accepting applies the change
 * and rejecting reverts it, both recording who and when. A suggestion whose
 * range a later accepted change touched goes stale and offers a rebase. A person
 * cannot accept their own suggestion unless they own the page and the page
 * allows it. Marks are an editing overlay: they never reach the published page.
 */
import { codePointLength } from './anchor'

/** A run of typing in one group ends after this pause. */
export const SUGGESTION_GROUP_PAUSE_MS = 3000

export type SuggestionKind = 'insert' | 'delete' | 'replace'

export type SuggestionState = 'open' | 'accepted' | 'rejected' | 'stale'

export interface SuggestionPayload {
  /** Code point offset in the block where the change starts. */
  startOffset: number
  /** Code point offset, exclusive; equal to start for an insert. */
  endOffset: number
  /** The inserted text, or the struck text a delete removes. */
  text: string
}

export interface Suggestion {
  id: string
  pageId: string
  blockId: string
  kind: SuggestionKind
  payload: SuggestionPayload
  createdBy: string
  createdAt: number
  updatedAt: number
  state: SuggestionState
  decidedBy: string | null
  decidedAt: number | null
  /** Block revision the payload was written against. */
  baseRevision: number
}

export type EditMode = 'edit' | 'suggest'

/** A person without the edit capability always works in suggestion mode. */
export function resolveMode(input: {
  requested: EditMode
  capabilities: readonly string[]
}): EditMode {
  if (!input.capabilities.includes('content.edit')) return 'suggest'
  return input.requested
}

/** Typing continues the same group until a 3 second pause or a caret move. */
export function shouldExtendGroup(input: {
  lastEditAt: number
  nowMs: number
  caretMoved: boolean
}): boolean {
  if (input.caretMoved) return false
  return input.nowMs - input.lastEditAt <= SUGGESTION_GROUP_PAUSE_MS
}

export function newSuggestion(input: {
  id: string
  pageId: string
  blockId: string
  kind: SuggestionKind
  payload: SuggestionPayload
  authorId: string
  at: number
  baseRevision: number
}): Suggestion {
  return {
    id: input.id,
    pageId: input.pageId,
    blockId: input.blockId,
    kind: input.kind,
    payload: input.payload,
    createdBy: input.authorId,
    createdAt: input.at,
    updatedAt: input.at,
    state: 'open',
    decidedBy: null,
    decidedAt: null,
    baseRevision: input.baseRevision,
  }
}

/** Extend a group with one more typed character, or one more deleted character. */
export function extendSuggestion(
  suggestion: Suggestion,
  edit: { at: number; text: string; nowMs: number },
): Suggestion {
  if (suggestion.kind === 'delete') {
    return {
      ...suggestion,
      payload: {
        ...suggestion.payload,
        endOffset: suggestion.payload.endOffset + codePointLength(edit.text),
      },
      updatedAt: edit.nowMs,
    }
  }
  const typed = [...suggestion.payload.text]
  const relative = Math.max(0, Math.min(edit.at - suggestion.payload.startOffset, typed.length))
  const text = [...typed.slice(0, relative), ...edit.text, ...typed.slice(relative)].join('')
  return { ...suggestion, payload: { ...suggestion.payload, text }, updatedAt: edit.nowMs }
}

/** The block text with one suggestion applied. */
export function applySuggestionText(blockText: string, suggestion: Suggestion): string {
  const chars = [...blockText]
  const { startOffset, endOffset, text } = suggestion.payload
  const start = Math.max(0, Math.min(startOffset, chars.length))
  if (suggestion.kind === 'insert') {
    return [...chars.slice(0, start), ...text, ...chars.slice(start)].join('')
  }
  const end = Math.max(start, Math.min(endOffset, chars.length))
  return [...chars.slice(0, start), ...chars.slice(end)].join('')
}

export type AcceptResult =
  { ok: true; suggestion: Suggestion; blockText: string } | { ok: false; key: string }

/**
 * Accept one suggestion: the change is applied and the mark goes away. A stale
 * suggestion must be rebased first, and nobody accepts their own unless they own
 * the page and the page allows it.
 */
export function acceptSuggestion(input: {
  suggestion: Suggestion
  blockText: string
  actorId: string
  at: number
  pageOwnerId: string
  allowOwnerSelfAccept: boolean
}): AcceptResult {
  const blocked = decisionBlocker(input)
  if (blocked) return { ok: false, key: blocked }
  const suggestion: Suggestion = {
    ...input.suggestion,
    state: 'accepted',
    decidedBy: input.actorId,
    decidedAt: input.at,
  }
  return { ok: true, suggestion, blockText: applySuggestionText(input.blockText, suggestion) }
}

/** Reject one suggestion: nothing is applied and the block keeps its text. */
export function rejectSuggestion(input: {
  suggestion: Suggestion
  actorId: string
  at: number
  pageOwnerId: string
  allowOwnerSelfAccept: boolean
}): { ok: true; suggestion: Suggestion } | { ok: false; key: string } {
  if (input.suggestion.state === 'stale') return { ok: false, key: 'suggestions.stale' }
  if (input.suggestion.state !== 'open') return { ok: false, key: 'suggestions.decided' }
  return {
    ok: true,
    suggestion: {
      ...input.suggestion,
      state: 'rejected',
      decidedBy: input.actorId,
      decidedAt: input.at,
    },
  }
}

function decisionBlocker(input: {
  suggestion: Suggestion
  actorId: string
  pageOwnerId: string
  allowOwnerSelfAccept: boolean
}): string | null {
  if (input.suggestion.state === 'stale') return 'suggestions.stale'
  if (input.suggestion.state !== 'open') return 'suggestions.decided'
  const self = input.suggestion.createdBy === input.actorId
  const ownerMayAcceptOwn = input.actorId === input.pageOwnerId && input.allowOwnerSelfAccept
  if (self && !ownerMayAcceptOwn) return 'suggestions.self-accept'
  return null
}

function touches(a: SuggestionPayload, b: SuggestionPayload): boolean {
  const aEmpty = a.endOffset <= a.startOffset
  const bEmpty = b.endOffset <= b.startOffset
  if (aEmpty && bEmpty) return a.startOffset === b.startOffset
  if (aEmpty) return a.startOffset >= b.startOffset && a.startOffset < b.endOffset
  if (bEmpty) return b.startOffset >= a.startOffset && b.startOffset < a.endOffset
  return a.startOffset < b.endOffset && b.startOffset < a.endOffset
}

/** True when a later accepted change touched the same text, so the mark no longer fits. */
export function isStale(suggestion: Suggestion, later: readonly Suggestion[]): boolean {
  return later.some(
    (other) =>
      other.id !== suggestion.id &&
      other.state === 'accepted' &&
      other.blockId === suggestion.blockId &&
      other.decidedAt !== null &&
      other.decidedAt > suggestion.updatedAt &&
      touches(other.payload, suggestion.payload),
  )
}

/** Mark a suggestion stale; it keeps its text and offers a rebase. */
export function markStale(suggestion: Suggestion): Suggestion {
  if (suggestion.state !== 'open') return suggestion
  return { ...suggestion, state: 'stale' }
}

/** Rebase a stale suggestion by moving its range, which puts it back in review. */
export function rebaseSuggestion(suggestion: Suggestion, delta: number): Suggestion {
  const startOffset = Math.max(0, suggestion.payload.startOffset + delta)
  const endOffset = Math.max(startOffset, suggestion.payload.endOffset + delta)
  return {
    ...suggestion,
    payload: { ...suggestion.payload, startOffset, endOffset },
    state: 'open',
    baseRevision: suggestion.baseRevision + 1,
  }
}

export type BulkDecision =
  | { needsConfirm: true; count: number; ids: string[] }
  | { decided: Suggestion[]; refused: string[] }
  | { error: 'forbidden' }

/**
 * Accept all or reject all. Both ask for confirmation with the count first, and
 * the caller applies the text of accepted inserts and deletes per block.
 */
export function decideAll(input: {
  suggestions: readonly Suggestion[]
  ids: readonly string[]
  action: 'accept' | 'reject'
  actorId: string
  at: number
  pageOwnerId: string
  allowOwnerSelfAccept: boolean
  confirmed: boolean
}): BulkDecision {
  const wanted = new Set(input.ids)
  const offered = input.suggestions.filter(
    (suggestion) => wanted.has(suggestion.id) && suggestion.state === 'open',
  )
  if (!input.confirmed) {
    return { needsConfirm: true, count: offered.length, ids: offered.map((s) => s.id) }
  }
  const decided: Suggestion[] = []
  const refused: string[] = []
  for (const suggestion of offered) {
    const blocked = decisionBlocker({ ...input, suggestion })
    if (blocked) {
      refused.push(suggestion.id)
      continue
    }
    decided.push({
      ...suggestion,
      state: input.action === 'accept' ? 'accepted' : 'rejected',
      decidedBy: input.actorId,
      decidedAt: input.at,
    })
  }
  return { decided, refused }
}

export interface SuggestionSegment {
  text: string
  mark: 'none' | 'insert' | 'delete'
  suggestionId: string | null
  authorId: string | null
  stale: boolean
}

/**
 * The block as segments for display. An editor sees an insert as its own
 * underlined segment and a delete as struck text, with the author and the stale
 * flag; a public reader sees one plain segment, because marks never reach the
 * published page or the public API.
 */
export function renderSegments(
  blockText: string,
  suggestions: readonly Suggestion[],
  audience: 'editor' | 'public',
): SuggestionSegment[] {
  const chars = [...blockText]
  if (audience === 'public') {
    return [{ text: blockText, mark: 'none', suggestionId: null, authorId: null, stale: false }]
  }
  const pending = suggestions.filter(
    (suggestion) => suggestion.state === 'open' || suggestion.state === 'stale',
  )
  const clamp = (offset: number): number => Math.max(0, Math.min(offset, chars.length))

  const struck: Array<Suggestion | null> = chars.map(() => null)
  for (const suggestion of pending) {
    if (suggestion.kind !== 'delete') continue
    for (
      let index = clamp(suggestion.payload.startOffset);
      index < clamp(suggestion.payload.endOffset);
      index += 1
    ) {
      if (struck[index] === null) struck[index] = suggestion
    }
  }
  const insertsAt = new Map<number, Suggestion[]>()
  for (const suggestion of pending) {
    if (suggestion.kind !== 'insert') continue
    const at = clamp(suggestion.payload.startOffset)
    const list = insertsAt.get(at) ?? []
    list.push(suggestion)
    insertsAt.set(at, list)
  }

  const out: SuggestionSegment[] = []
  const push = (segment: SuggestionSegment): void => {
    const last = out[out.length - 1]
    if (
      last &&
      last.mark === segment.mark &&
      last.suggestionId === segment.suggestionId &&
      last.stale === segment.stale &&
      segment.mark !== 'insert'
    ) {
      last.text += segment.text
      return
    }
    out.push(segment)
  }

  for (let index = 0; index <= chars.length; index += 1) {
    for (const suggestion of insertsAt.get(index) ?? []) {
      push({
        text: suggestion.payload.text,
        mark: 'insert',
        suggestionId: suggestion.id,
        authorId: suggestion.createdBy,
        stale: suggestion.state === 'stale',
      })
    }
    if (index === chars.length) break
    const del = struck[index] ?? null
    if (del) {
      push({
        text: chars[index] ?? '',
        mark: 'delete',
        suggestionId: del.id,
        authorId: del.createdBy,
        stale: del.state === 'stale',
      })
      continue
    }
    push({
      text: chars[index] ?? '',
      mark: 'none',
      suggestionId: null,
      authorId: null,
      stale: false,
    })
  }
  return out
}
