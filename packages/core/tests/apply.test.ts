/** @file packages/core/tests/apply.test.ts — immediate settings, saved pages, the unsaved warning (BIN-002). */
import { describe, expect, it } from 'vitest'
import { applyMode, hasUnsaved, resetDraft, unsavedWarning } from '../src/state/apply'

describe('applyMode', () => {
  it('is immediate unless the page says otherwise', () => {
    expect(applyMode({ id: 'appearance', dirty: [] })).toBe('immediate')
    expect(applyMode({ id: 'exam-profile', mode: 'saved', dirty: [] })).toBe('saved')
  })
})

describe('unsavedWarning', () => {
  it('warns on a saved page with pending changes', () => {
    expect(unsavedWarning({ id: 'exam-profile', mode: 'saved', dirty: ['a', 'b'] })).toEqual({
      key: 'a16.state.unsaved',
      params: { count: 2 },
    })
  })

  it('says nothing on an immediate page or a clean saved page', () => {
    expect(unsavedWarning({ id: 'appearance', dirty: ['a'] })).toBeNull()
    expect(unsavedWarning({ id: 'exam-profile', mode: 'saved', dirty: [] })).toBeNull()
    expect(hasUnsaved({ id: 'appearance', dirty: ['a'] })).toBe(false)
  })
})

describe('resetDraft', () => {
  it('puts back the stored values and hands back a copy', () => {
    const stored = { theme: 'dark', density: 'cosy' }
    const draft = resetDraft(stored)
    expect(draft).toEqual(stored)
    draft.theme = 'light'
    expect(stored.theme).toBe('dark')
  })
})
