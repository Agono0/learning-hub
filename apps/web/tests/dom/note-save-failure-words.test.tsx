/**
 * A failed note save says it in the shared words, never in the server's. The hook's `error` string
 * is what both the notes page and the unsaved-changes dialog print, so it is the one place to check.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useNoteEditorSession } from '@/lib/use-note-editor-session'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

afterEach(() => cleanup())

const serverFailure = (status: number) =>
  Object.assign(new Error('Fixture offline: SQLITE_BUSY at db.ts:41'), { status })

describe('a failed note save', () => {
  it('keeps the server message out of the error the screens print', async () => {
    const { result } = renderHook(() =>
      useNoteEditorSession({
        save: () => Promise.reject(serverFailure(503)),
        navigate: () => undefined,
      }),
    )
    act(() => result.current.select(1))
    act(() => {
      result.current.dispatch({
        type: 'detail',
        id: 1,
        values: { title: 'First', content: 'Saved', supertag: null, fields: {} },
      })
    })
    act(() => result.current.edit({ content: 'Edited' }))
    await act(async () => {
      await result.current.saveNow()
    })
    expect(result.current.state.error).toBe(
      `${s4En['s4.el.failure.writeTitle']!.replace('{what}', failureWhatEn['failure.what.note']!)} ${
        s4En['s4.el.failure.recovery.server']!
      }`,
    )
    expect(result.current.state.error).not.toContain('SQLITE')
  })
})
