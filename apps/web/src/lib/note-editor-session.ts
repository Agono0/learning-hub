/** Pure session state. No persisted draft or server revision lock. */
export interface NoteEdit {
  title: string
  content: string
  supertag: string | null
  fields: Record<string, string>
}
export type NoteDestination = { kind: 'note'; id: number } | { kind: 'new' }
export interface SaveSnapshot {
  request: number
  epoch: number
  noteId: number
  values: NoteEdit
}
export interface NoteEditorSession {
  noteId: number | null
  epoch: number
  baseline: NoteEdit | null
  values: NoteEdit
  remote: NoteEdit | null
  saving: SaveSnapshot | null
  error: string | null
  saved: boolean
  pending: NoteDestination | null
}
export const emptyNoteEdit = (): NoteEdit => ({
  title: '',
  content: '',
  supertag: null,
  fields: {},
})
export function sameNoteEdit(a: NoteEdit, b: NoteEdit): boolean {
  const keys = Object.keys(a.fields).sort()
  return (
    a.title === b.title &&
    a.content === b.content &&
    a.supertag === b.supertag &&
    keys.length === Object.keys(b.fields).length &&
    keys.every((key) => a.fields[key] === b.fields[key])
  )
}
export function newNoteSession(noteId: number | null = null, epoch = 0): NoteEditorSession {
  return {
    noteId,
    epoch,
    baseline: null,
    values: emptyNoteEdit(),
    remote: null,
    saving: null,
    error: null,
    saved: false,
    pending: null,
  }
}
export function noteIsDirty(state: NoteEditorSession): boolean {
  return state.baseline !== null && !sameNoteEdit(state.values, state.baseline)
}
export type NoteEditorEvent =
  | { type: 'select'; id: number | null }
  | { type: 'detail'; id: number; values: NoteEdit }
  | { type: 'edit'; patch: Partial<NoteEdit> }
  | { type: 'request'; destination: NoteDestination }
  | { type: 'cancel' }
  | { type: 'reload' }
  | { type: 'save'; snapshot: SaveSnapshot }
  | { type: 'saved'; snapshot: SaveSnapshot }
  | { type: 'failed'; snapshot: SaveSnapshot; error: string }

function matchingSave(state: NoteEditorSession, snapshot: SaveSnapshot): boolean {
  return (
    state.noteId === snapshot.noteId &&
    state.epoch === snapshot.epoch &&
    state.saving?.request === snapshot.request
  )
}
export function noteEditorReducer(
  state: NoteEditorSession,
  event: NoteEditorEvent,
): NoteEditorSession {
  switch (event.type) {
    case 'select':
      return newNoteSession(event.id, state.epoch + 1)
    case 'detail': {
      if (event.id !== state.noteId) return state
      if (state.saving) return state
      if (state.baseline && noteIsDirty(state)) {
        return {
          ...state,
          remote: sameNoteEdit(state.baseline, event.values) ? null : event.values,
        }
      }
      return { ...state, baseline: event.values, values: event.values, remote: null }
    }
    case 'edit':
      if (!state.baseline) return state
      return { ...state, values: { ...state.values, ...event.patch }, error: null, saved: false }
    case 'request':
      return { ...state, pending: event.destination }
    case 'cancel':
      return { ...state, pending: null }
    case 'reload':
      return state.remote && !state.saving
        ? {
            ...state,
            baseline: state.remote,
            values: state.remote,
            remote: null,
            saved: false,
            error: null,
          }
        : state
    case 'save':
      if (
        state.saving ||
        state.noteId !== event.snapshot.noteId ||
        state.epoch !== event.snapshot.epoch
      )
        return state
      return { ...state, saving: event.snapshot, error: null, saved: false }
    case 'saved':
      if (!matchingSave(state, event.snapshot)) return state
      return {
        ...state,
        baseline: event.snapshot.values,
        saving: null,
        remote: null,
        error: null,
        saved: true,
      }
    case 'failed':
      if (!matchingSave(state, event.snapshot)) return state
      return { ...state, saving: null, error: event.error, saved: false }
  }
}

export function captureNoteSave(state: NoteEditorSession, request: number): SaveSnapshot | null {
  if (state.noteId === null || !state.baseline || state.saving) return null
  return {
    noteId: state.noteId,
    epoch: state.epoch,
    request,
    values: { ...state.values, fields: { ...state.values.fields } },
  }
}
