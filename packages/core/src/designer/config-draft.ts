/**
 * A widget's config while its settings panel is open (DSG-603).
 *
 * The saved config stays untouched until Save. Edits land in a draft, the preview shows the draft
 * on the one widget being edited, and Cancel puts the saved config back exactly. Text waits 200 ms
 * before it previews so typing does not redraw on every key, while a switch or a select previews at
 * once. A field that would fetch remote data (a binding) holds the fetch until Save. Reset to
 * defaults is a single step, and so is undoing it.
 */
export type DraftAction =
  | { kind: 'set'; key: string; value: unknown; previewDelay: number }
  | { kind: 'reset-field'; key: string; value: unknown }
  | { kind: 'reset-all'; defaults: Record<string, unknown> }
  | { kind: 'undo' }
  | { kind: 'cancel' }
  | { kind: 'commit' }
  | { kind: 'preview-due' }

export interface DraftState {
  /** The config as it is stored. */
  saved: Record<string, unknown>
  /** What the panel shows and the widget previews. */
  draft: Record<string, unknown>
  /** The last draft that reached the widget (a text edit waits for its delay). */
  previewed: Record<string, unknown>
  /** A text edit is waiting for its delay before it previews. */
  pendingPreview: boolean
  /** Keys whose change would fetch remote data; the fetch waits for Save. */
  deferredFetch: string[]
  /** One snapshot per undoable step. */
  history: Record<string, unknown>[]
}

/** Rule 2: text waits, everything else is immediate. */
export const PREVIEW_DELAY_MS = 200

export function createDraft(
  saved: Record<string, unknown>,
  options: { deferredKeys?: readonly string[] } = {},
): DraftState {
  return {
    saved: { ...saved },
    draft: { ...saved },
    previewed: { ...saved },
    pendingPreview: false,
    deferredFetch: [...(options.deferredKeys ?? [])],
    history: [],
  }
}

/** True when the draft has left what is saved (rule 7: the "Unsaved changes" marker). */
export function isDirty(state: DraftState): boolean {
  const keys = new Set([...Object.keys(state.saved), ...Object.keys(state.draft)])
  for (const key of keys) if (state.draft[key] !== state.saved[key]) return true
  return false
}

export function changedKeys(state: DraftState): string[] {
  const keys = new Set([...Object.keys(state.saved), ...Object.keys(state.draft)])
  return [...keys].filter((key) => state.draft[key] !== state.saved[key])
}

/** Rule 5: a binding the person just chose waits for Save before it fetches. */
function fetches(state: DraftState, key: string): boolean {
  return state.deferredFetch.includes(key)
}

export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  switch (action.kind) {
    case 'set': {
      const draft = { ...state.draft, [action.key]: action.value }
      const holds = action.previewDelay > 0 || fetches(state, action.key)
      return {
        ...state,
        draft,
        previewed: holds ? state.previewed : draft,
        pendingPreview: action.previewDelay > 0,
      }
    }
    case 'reset-field': {
      const draft = { ...state.draft, [action.key]: action.value }
      return { ...state, draft, previewed: draft, pendingPreview: false }
    }
    case 'reset-all':
      return {
        ...state,
        draft: { ...action.defaults },
        previewed: { ...action.defaults },
        pendingPreview: false,
        history: [...state.history, state.draft],
      }
    case 'undo': {
      const last = state.history[state.history.length - 1]
      if (!last) return state
      return {
        ...state,
        draft: { ...last },
        previewed: { ...last },
        pendingPreview: false,
        history: state.history.slice(0, -1),
      }
    }
    case 'cancel':
      // Rule 3: closing without saving puts the saved config back, whatever was previewed.
      return {
        ...state,
        draft: { ...state.saved },
        previewed: { ...state.saved },
        pendingPreview: false,
        history: [],
      }
    case 'commit':
      return {
        saved: { ...state.draft },
        draft: { ...state.draft },
        previewed: { ...state.draft },
        pendingPreview: false,
        deferredFetch: state.deferredFetch,
        history: [],
      }
    case 'preview-due': {
      if (!state.pendingPreview) return state
      // The delay that just ran out belongs to a text edit; a binding still waits for Save.
      const next = { ...state.draft }
      for (const key of state.deferredFetch) {
        if (key in state.previewed) next[key] = state.previewed[key]
        else delete next[key]
      }
      return { ...state, previewed: next, pendingPreview: false }
    }
  }
}

/** The delay a field's edits carry before they preview (rule 2). */
export function previewDelayFor(type: string): number {
  return type === 'string' || type === 'color' || type === 'number' ? PREVIEW_DELAY_MS : 0
}

/** Rule 4: reset asks once, then is one step that undo can take back. */
export function resetAllNeedsConfirm(state: DraftState): boolean {
  return isDirty(state) || state.history.length > 0
}
