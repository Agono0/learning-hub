/**
 * A note must not be reported saved, or cleared from the field, before the device took it.
 *
 * `UnitFeedbackAction` used to clear the text and say "saved" and only then write the queue to
 * `localStorage`. On a full device the write threw after the words were already gone. The note has
 * to stay in the field and the person has to be told nothing was stored.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { UnitFeedbackAction } from '../../src/components/UnitFeedbackAction'
import { clearDeviceStorageFailures } from '../../src/lib/device-storage'
import { en as settingsCopy } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

const realLocalStorage = window.localStorage

function fakeStorage(opts: { full: boolean }) {
  const store = new Map<string, string>([
    ['course-feedback-form', JSON.stringify({ edition: 'ed-1' })],
  ])
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem(key: string, value: string) {
        if (opts.full) {
          throw Object.assign(new Error('The quota has been exceeded.'), {
            name: 'QuotaExceededError',
          })
        }
        store.set(key, value)
      },
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
      key: () => null,
      get length() {
        return store.size
      },
    },
  })
  return store
}

afterEach(() => {
  cleanup()
  clearDeviceStorageFailures()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

function open() {
  const view = render(<UnitFeedbackAction courseId="c1" unitId="u1" locale="en" startOpen />)
  const field = view.container.querySelector('textarea') as HTMLTextAreaElement
  const save = [...view.container.querySelectorAll('button')].find((b) =>
    /^save/i.test(b.textContent ?? ''),
  ) as HTMLButtonElement
  return { view, field, save }
}

describe('saving a unit feedback note on a device that is full', () => {
  it('keeps the words in the field and says nothing was saved', async () => {
    fakeStorage({ full: true })
    const { view, field, save } = open()
    fireEvent.change(field, { target: { value: 'the second example skips a step' } })
    fireEvent.click(save)
    await Promise.resolve()
    await new Promise((r) => setTimeout(r, 0))
    expect(field.value).toBe('the second example skips a step')
    const text = view.container.textContent ?? ''
    expect(text).toContain('could not store that')
    expect(text).not.toContain(settingsCopy['updates.saved'])
  })

  it('clears the field and says saved when the device took the note', async () => {
    const store = fakeStorage({ full: false })
    const { view, field, save } = open()
    fireEvent.change(field, { target: { value: 'the second example skips a step' } })
    fireEvent.click(save)
    await new Promise((r) => setTimeout(r, 0))
    expect(field.value).toBe('')
    expect(view.container.textContent ?? '').toContain(settingsCopy['updates.saved'])
    expect(store.get('course-feedback-queue')).toContain('the second example skips a step')
  })
})
