import { describe, expect, it } from 'vitest'
import {
  PREVIEW_DELAY_MS,
  changedKeys,
  createDraft,
  draftReducer,
  isDirty,
  previewDelayFor,
  resetAllNeedsConfirm,
  type DraftState,
} from '../src/designer/config-draft'

const saved = { title: 'Reading list', columns: 3, density: 'calm', source: 'none' }

function set(state: DraftState, key: string, value: unknown, delay = 0): DraftState {
  return draftReducer(state, { kind: 'set', key, value, previewDelay: delay })
}

describe('a config draft while the panel is open (DSG-603)', () => {
  it('keeps the saved config untouched until the draft is committed', () => {
    let state = createDraft(saved)
    state = set(state, 'columns', 5)
    expect(state.saved.columns).toBe(3)
    expect(state.draft.columns).toBe(5)
    expect(isDirty(state)).toBe(true)
    state = draftReducer(state, { kind: 'commit' })
    expect(state.saved.columns).toBe(5)
    expect(isDirty(state)).toBe(false)
  })

  it('previews a switch or a select at once and holds a text edit for its delay', () => {
    let state = createDraft(saved)
    state = set(state, 'density', 'tight')
    expect(state.previewed.density).toBe('tight')
    expect(state.pendingPreview).toBe(false)
    state = set(state, 'title', 'Read later', PREVIEW_DELAY_MS)
    expect(state.draft.title).toBe('Read later')
    expect(state.previewed.title).toBe('Reading list')
    expect(state.pendingPreview).toBe(true)
    state = draftReducer(state, { kind: 'preview-due' })
    expect(state.previewed.title).toBe('Read later')
    expect(state.pendingPreview).toBe(false)
  })

  it('gives text a delay and a switch none', () => {
    expect(previewDelayFor('string')).toBe(PREVIEW_DELAY_MS)
    expect(previewDelayFor('number')).toBe(PREVIEW_DELAY_MS)
    expect(previewDelayFor('boolean')).toBe(0)
    expect(previewDelayFor('enum')).toBe(0)
    expect(previewDelayFor('date')).toBe(0)
  })

  it('holds a binding fetch until the save, whatever the preview shows', () => {
    let state = createDraft(saved, { deferredKeys: ['source'] })
    state = set(state, 'source', 'tasks-db')
    expect(state.draft.source).toBe('tasks-db')
    expect(state.previewed.source).toBe('none')
    expect(state.pendingPreview).toBe(false)
    state = draftReducer(state, { kind: 'commit' })
    expect(state.saved.source).toBe('tasks-db')
  })

  it('keeps a binding out of the preview when a text edit settles', () => {
    let state = createDraft(saved, { deferredKeys: ['source'] })
    state = set(state, 'title', 'Read later', PREVIEW_DELAY_MS)
    state = set(state, 'source', 'tasks-db', PREVIEW_DELAY_MS)
    state = draftReducer(state, { kind: 'preview-due' })
    expect(state.previewed.title).toBe('Read later')
    expect(state.previewed.source).toBe('none')
    expect(state.draft.source).toBe('tasks-db')
  })

  it('restores the saved config exactly on cancel, after a preview', () => {
    let state = createDraft(saved)
    state = set(state, 'columns', 6)
    state = set(state, 'title', 'Draft title', PREVIEW_DELAY_MS)
    state = draftReducer(state, { kind: 'preview-due' })
    state = draftReducer(state, { kind: 'cancel' })
    expect(state.draft).toEqual(saved)
    expect(state.previewed).toEqual(saved)
    expect(isDirty(state)).toBe(false)
  })

  it('makes reset to defaults one step, and undo one step back', () => {
    let state = createDraft(saved)
    state = set(state, 'columns', 6)
    const defaults = { title: '', columns: 1, density: 'calm', source: 'none' }
    state = draftReducer(state, { kind: 'reset-all', defaults })
    expect(state.draft).toEqual(defaults)
    expect(state.history).toHaveLength(1)
    state = draftReducer(state, { kind: 'undo' })
    expect(state.draft.columns).toBe(6)
    expect(state.history).toHaveLength(0)
    expect(draftReducer(state, { kind: 'undo' })).toBe(state)
  })

  it('asks before resetting a panel that already has changes', () => {
    const clean = createDraft(saved)
    expect(resetAllNeedsConfirm(clean)).toBe(false)
    expect(resetAllNeedsConfirm(set(clean, 'columns', 4))).toBe(true)
  })

  it('lists the keys that changed, for one save entry', () => {
    let state = createDraft(saved)
    state = set(state, 'columns', 4)
    state = set(state, 'density', 'tight')
    expect(changedKeys(state).sort()).toEqual(['columns', 'density'])
  })
})
