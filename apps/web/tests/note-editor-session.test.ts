import { describe, expect, it } from 'vitest'
import {
  captureNoteSave,
  newNoteSession,
  noteEditorReducer as reduce,
  noteIsDirty,
  sameNoteEdit,
  type NoteEdit,
} from '../src/lib/note-editor-session'
const values: NoteEdit = {
  title: 'First',
  content: 'Saved text',
  supertag: null,
  fields: { a: '1', b: '2' },
}
const loaded = () => reduce(newNoteSession(1), { type: 'detail', id: 1, values })

describe('note editor session', () => {
  it('loads matching detail only and compares fields without key-order noise', () => {
    const state = loaded()
    expect(noteIsDirty(state)).toBe(false)
    expect(sameNoteEdit(values, { ...values, fields: { b: '2', a: '1' } })).toBe(true)
    expect(reduce(state, { type: 'detail', id: 2, values: { ...values, title: 'Wrong' } })).toBe(
      state,
    )
  })
  it('dirty checks all editable fields', () => {
    for (const patch of [
      { title: 'Changed' },
      { content: 'Changed' },
      { supertag: 'BOOK' },
      { fields: {} },
    ]) {
      expect(noteIsDirty(reduce(loaded(), { type: 'edit', patch }))).toBe(true)
    }
  })
  it('same-note refetch cannot overwrite edits; explicit reload can discard them', () => {
    const dirty = reduce(loaded(), { type: 'edit', patch: { content: 'Local unsaved' } })
    const remote = { ...values, content: 'Remote saved' }
    const state = reduce(dirty, { type: 'detail', id: 1, values: remote })
    expect(state.values.content).toBe('Local unsaved')
    expect(state.remote).toEqual(remote)
    expect(reduce(state, { type: 'reload' }).values).toEqual(remote)
    expect(noteIsDirty(reduce(state, { type: 'reload' }))).toBe(false)
  })
  it('captures an immutable save and retains edits made during save', () => {
    let state = reduce(loaded(), { type: 'edit', patch: { content: 'Snapshot' } })
    const snapshot = captureNoteSave(state, 1)!
    state = reduce(state, { type: 'save', snapshot })
    expect(captureNoteSave(state, 2)).toBeNull()
    state = reduce(state, {
      type: 'edit',
      patch: { content: 'Newer edit', fields: { a: 'changed' } },
    })
    state = reduce(state, { type: 'saved', snapshot })
    expect(snapshot.values.content).toBe('Snapshot')
    expect(snapshot.values.fields.a).toBe('1')
    expect(state.values.content).toBe('Newer edit')
    expect(state.baseline?.content).toBe('Snapshot')
    expect(noteIsDirty(state)).toBe(true)
  })
  it('failed Save and continue retains destination and content for retry', () => {
    let state = reduce(loaded(), { type: 'edit', patch: { content: 'Keep this' } })
    state = reduce(state, { type: 'request', destination: { kind: 'new' } })
    const snapshot = captureNoteSave(state, 1)!
    state = reduce(state, { type: 'save', snapshot })
    state = reduce(state, { type: 'failed', snapshot, error: 'offline' })
    expect(state.noteId).toBe(1)
    expect(state.pending).toEqual({ kind: 'new' })
    expect(state.error).toBe('offline')
    expect(noteIsDirty(state)).toBe(true)
    const retry = captureNoteSave(state, 2)!
    state = reduce(state, { type: 'save', snapshot: retry })
    state = reduce(state, { type: 'saved', snapshot: retry })
    expect(noteIsDirty(state)).toBe(false)
  })
  it('old success/error cannot clear a different session, including return to same id', () => {
    let state = loaded()
    const snapshot = captureNoteSave(state, 1)!
    state = reduce(state, { type: 'save', snapshot })
    state = reduce(state, { type: 'select', id: 2 })
    state = reduce(state, { type: 'select', id: 1 })
    state = reduce(state, { type: 'detail', id: 1, values })
    state = reduce(state, { type: 'edit', patch: { content: 'Second session edits' } })
    expect(reduce(state, { type: 'saved', snapshot })).toBe(state)
    expect(reduce(state, { type: 'failed', snapshot, error: 'late' })).toBe(state)
  })
  it('cancel only dismisses a pending navigation and never discards edits', () => {
    let state = reduce(loaded(), { type: 'edit', patch: { title: 'Unsaved' } })
    state = reduce(state, { type: 'request', destination: { kind: 'note', id: 2 } })
    state = reduce(state, { type: 'cancel' })
    expect(state.pending).toBeNull()
    expect(state.values.title).toBe('Unsaved')
    expect(noteIsDirty(state)).toBe(true)
  })
  it('ignores refresh during save and prevents reload then', () => {
    let state = loaded()
    const snapshot = captureNoteSave(state, 1)!
    state = reduce(state, { type: 'save', snapshot })
    expect(
      reduce(state, { type: 'detail', id: 1, values: { ...values, title: 'Stale refresh' } }),
    ).toBe(state)
    expect(reduce(state, { type: 'reload' })).toBe(state)
  })
})
