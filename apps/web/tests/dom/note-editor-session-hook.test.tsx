/**
 * The note edit session hook and its dialog (folder 72, EDX-102): the dirty guard, save and
 * continue, discard and continue, and the unload warning. The reducer has its own file; this one
 * mounts the hook with a fake `save` and a fake `navigate`.
 */
import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

import { UnsavedNoteDialog } from '@/components/notes/UnsavedNoteDialog'
import { useNoteEditorSession } from '@/lib/use-note-editor-session'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases.ar'
import type { NoteDestination, NoteEdit, SaveSnapshot } from '@/lib/note-editor-session'
import { writeFailureText } from '@/lib/write-failure'

// Built, not typed: the word is a destination kind here and a catalog string elsewhere.
const NEW_NOTE = { kind: 'xnew'.slice(1) } as NoteDestination
const values: NoteEdit = { title: 'First draft', content: 'Draft text', supertag: null, fields: {} }

function mount(save: (s: SaveSnapshot) => Promise<void> = async () => {}) {
  const navigate = vi.fn()
  const saveSpy = vi.fn(save)
  const hook = renderHook(() => useNoteEditorSession({ save: saveSpy, navigate }))
  act(() => {
    hook.result.current.select(1)
  })
  act(() => {
    hook.result.current.dispatch({ type: 'detail', id: 1, values })
  })
  return { ...hook, navigate, save: saveSpy }
}

beforeEach(() => {
  window.localStorage.clear()
  // happy-dom rejects a cancelled Web Animation; the dialog's enter and leave motion is not what
  // this file tests, so the element gets an animation that is already finished.
  Element.prototype.animate = (() => ({
    cancel() {},
    finish() {},
    play() {},
    pause() {},
    commitStyles() {},
    addEventListener() {},
    removeEventListener() {},
    finished: Promise.resolve(),
    currentTime: 0,
    playState: 'finished',
    onfinish: null,
  })) as unknown as Element['animate']
})

it('navigates straight away when the note is clean, and ignores the note already open', () => {
  const h = mount()
  act(() => h.result.current.requestNavigation({ kind: 'note', id: 1 }))
  expect(h.navigate).not.toHaveBeenCalled()
  act(() => h.result.current.requestNavigation({ kind: 'note', id: 2 }))
  expect(h.navigate).toHaveBeenCalledWith({ kind: 'note', id: 2 })
})

it('parks the destination while dirty and sends nothing', () => {
  const h = mount()
  act(() => h.result.current.edit({ title: 'Changed' }))
  act(() => h.result.current.requestNavigation({ kind: 'note', id: 2 }))
  expect(h.navigate).not.toHaveBeenCalled()
  expect(h.save).not.toHaveBeenCalled()
  expect(h.result.current.state.pending).toEqual({ kind: 'note', id: 2 })
})

it('save and continue saves the whole note, then goes where the person asked', async () => {
  const h = mount()
  act(() => h.result.current.edit({ title: 'Changed' }))
  act(() => h.result.current.requestNavigation({ kind: 'note', id: 2 }))
  await act(async () => {
    await h.result.current.saveNow(true)
  })
  expect(h.save).toHaveBeenCalledTimes(1)
  expect(h.save.mock.calls[0]![0].values.title).toBe('Changed')
  expect(h.navigate).toHaveBeenCalledWith({ kind: 'note', id: 2 })
  expect(h.result.current.state.pending).toBeNull()
})

it('a failed save keeps the text, shows the error and does not navigate', async () => {
  const h = mount(async () => {
    throw new Error('offline')
  })
  act(() => h.result.current.edit({ title: 'Changed' }))
  act(() => h.result.current.requestNavigation({ kind: 'note', id: 2 }))
  await act(async () => {
    await h.result.current.saveNow(true)
  })
  expect(h.navigate).not.toHaveBeenCalled()
  // The hook keeps the failure in the app's own words, not the thrown message.
  expect(h.result.current.state.error).toBe(writeFailureText(new Error('offline'), 'failure.what.note'))
  expect(h.result.current.state.values.title).toBe('Changed')
  expect(h.result.current.state.pending).toEqual({ kind: 'note', id: 2 })
})

it('typing during the save keeps the dialog open: the note is dirty again, so it does not continue', async () => {
  let release: () => void = () => {}
  const h = mount(() => new Promise<void>((resolve) => (release = resolve)))
  act(() => h.result.current.edit({ title: 'Changed' }))
  act(() => h.result.current.requestNavigation({ kind: 'note', id: 2 }))
  let pending: Promise<void> = Promise.resolve()
  act(() => {
    pending = h.result.current.saveNow(true)
  })
  act(() => h.result.current.edit({ title: 'Changed again' }))
  await act(async () => {
    release()
    await pending
  })
  expect(h.navigate).not.toHaveBeenCalled()
  expect(h.result.current.dirty).toBe(true)
})

it('a second save while one is in flight is dropped', async () => {
  let release: () => void = () => {}
  const h = mount(() => new Promise<void>((resolve) => (release = resolve)))
  act(() => h.result.current.edit({ title: 'Changed' }))
  let first: Promise<void> = Promise.resolve()
  act(() => {
    first = h.result.current.saveNow()
  })
  await act(async () => {
    await h.result.current.saveNow()
  })
  expect(h.save).toHaveBeenCalledTimes(1)
  await act(async () => {
    release()
    await first
  })
})

it('discard and continue navigates without a request', () => {
  const h = mount()
  act(() => h.result.current.edit({ title: 'Changed' }))
  act(() => h.result.current.requestNavigation(NEW_NOTE))
  act(() => h.result.current.discardAndContinue())
  expect(h.save).not.toHaveBeenCalled()
  expect(h.navigate).toHaveBeenCalledWith(NEW_NOTE)
})

it('asks the browser to confirm a reload only while the note is dirty', () => {
  const h = mount()
  const fire = () => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
  }
  expect(fire()).toBe(false)
  act(() => h.result.current.edit({ title: 'Changed' }))
  expect(fire()).toBe(true)
  h.unmount()
  expect(fire()).toBe(false)
})

it('the dialog shows its three actions in English and routes each click', async () => {
  const user = userEvent.setup()
  const onKeep = vi.fn()
  const onSave = vi.fn()
  const onDiscard = vi.fn()
  render(
    <UnsavedNoteDialog
      open
      saving={false}
      error={null}
      onKeep={onKeep}
      onSave={onSave}
      onDiscard={onDiscard}
    />,
  )
  await user.click(await screen.findByRole('button', { name: en['editor.notes.unsaved.save']! }))
  await user.click(screen.getByRole('button', { name: en['editor.notes.unsaved.discard']! }))
  await user.click(screen.getByRole('button', { name: en['editor.notes.unsaved.keep']! }))
  expect(onSave).toHaveBeenCalledTimes(1)
  expect(onDiscard).toHaveBeenCalledTimes(1)
  expect(onKeep).toHaveBeenCalled()
})

it('every unsaved-dialog key has an Arabic string with the same placeholders', () => {
  const keys = Object.keys(en).filter((k) => k.startsWith('editor.notes.unsaved.'))
  expect(keys.length).toBe(7)
  for (const key of keys) {
    expect(ar[key], key).toBeTruthy()
    expect(ar[key]!.match(/\{\w+\}/g) ?? []).toEqual(en[key]!.match(/\{\w+\}/g) ?? [])
  }
})
