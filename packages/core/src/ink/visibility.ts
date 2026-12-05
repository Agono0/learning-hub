/**
 * Hiding a kind without deleting it (spec 18/21 LYR-005).
 *
 * A reader who wants to see what is under the handwriting, or under a page of highlights, hides that
 * kind. Hiding is per page and per device and never touches a stored stroke, so a second device is not
 * surprised by a page someone tidied on this one (LYR-005 rule 1). The state is a value, not a mode: the
 * page's own hiding, plus whether the reader asked to keep it when they leave the page (LYR-005 rule 5).
 *
 * The page template is not in {@link HIDEABLE_KINDS}: hiding it would leave nothing to draw on.
 *
 * Pure: the caller owns the storage, this module owns the rules and the stored form.
 */
import { LAYER_KINDS, type LayerKind } from './layers'

/** The kinds a reader can hide. The template stays, because it is the page. */
export const HIDEABLE_KINDS: readonly LayerKind[] = LAYER_KINDS.filter(
  (kind) => kind !== 'template',
)

/** What is hidden on one page, and whether that choice survives leaving the page. */
export interface HideState {
  hidden: readonly LayerKind[]
  /** Pinned hiding is kept for this device; unpinned hiding is dropped when the page closes. */
  pinned: boolean
}

export const NO_HIDDEN: HideState = { hidden: [], pinned: false }

export function isHidden(state: HideState, kind: LayerKind): boolean {
  return state.hidden.includes(kind)
}

/**
 * Hide or show one kind. A kind that cannot be hidden returns the state it was given, so a caller that
 * offers the toggle by mistake changes nothing.
 */
export function toggleHidden(state: HideState, kind: LayerKind): HideState {
  if (!HIDEABLE_KINDS.includes(kind)) return state
  const hidden = state.hidden.includes(kind)
    ? state.hidden.filter((k) => k !== kind)
    : [...state.hidden, kind]
  // Keep the stack order in the stored value, so the banner and the announcement read the same on every
  // device and a stored list from an older build is comparable to a new one.
  return { ...state, hidden: HIDEABLE_KINDS.filter((k) => hidden.includes(k)) }
}

/** The kinds hidden on this page, bottom of the stack first. */
export function hiddenKinds(state: HideState): LayerKind[] {
  return HIDEABLE_KINDS.filter((kind) => state.hidden.includes(kind))
}

/** What is left when the page closes: nothing, unless the reader pinned it (LYR-005 rule 5). */
export function pageClosed(state: HideState): HideState {
  return state.pinned ? state : NO_HIDDEN
}

/** Where the pinned choice is kept on this device. */
export const HIDE_STORAGE_KEY = 'reader.layers.hidden'

/**
 * Read the stored form. Anything unreadable, from another build, or naming a kind that does not exist
 * resolves to no hiding rather than to a page with layers the reader cannot find again.
 */
export function readHideState(raw: string | null): HideState {
  if (!raw) return NO_HIDDEN
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return NO_HIDDEN
  }
  if (!parsed || typeof parsed !== 'object') return NO_HIDDEN
  const value = parsed as { hidden?: unknown; pinned?: unknown }
  const hidden = Array.isArray(value.hidden)
    ? HIDEABLE_KINDS.filter((kind) => (value.hidden as unknown[]).includes(kind))
    : []
  return { hidden, pinned: value.pinned === true }
}

/** The stored form, written only for a pinned choice: an unpinned page has nothing to remember. */
export function serializeHideState(state: HideState): string | null {
  if (!state.pinned || state.hidden.length === 0) return null
  return JSON.stringify({ hidden: hiddenKinds(state), pinned: true })
}
