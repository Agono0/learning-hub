/**
 * A failure toast follows the language, rendered, and is never half in each.
 *
 * `reportWriteFailure` runs outside React (a mutation's `onError`), so it cannot call a hook. The
 * language it speaks is read inside the helper. This proves it from the toast host: the language is
 * the device's (nothing stored), the toast is the one the app mounts, and the assertion is on the
 * text the page printed. A raw English `what` must stay a whole English sentence under Arabic.
 *
 * Proven in the DOM (jsdom), not in a browser.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { ToastProvider } from '../../src/ui/Toast'
import { LocaleBootstrap } from '../../src/components/LocaleBootstrap'
import { LOCALE_INIT_SCRIPT } from '../../src/lib/locale-init'
import { loadFailureText, reportWriteFailure } from '../../src/lib/write-failure'

const realLanguages = Object.getOwnPropertyDescriptor(Navigator.prototype, 'languages')
const realLanguage = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language')

function setDevice(languages: string[]) {
  Object.defineProperty(window.navigator, 'languages', { value: languages, configurable: true })
  Object.defineProperty(window.navigator, 'language', {
    value: languages[0] ?? '',
    configurable: true,
  })
}

const NOT_FOUND = { name: 'ApiError', status: 404, message: 'x' }
const LATIN_WORD = /[A-Za-z]{2,}/

async function mount() {
  ;(0, eval)(LOCALE_INIT_SCRIPT)
  render(
    <ToastProvider>
      <LocaleBootstrap />
    </ToastProvider>,
  )
  // The Arabic chunk lands after mount.
  await waitFor(() => expect(document.documentElement.lang).toBe('ar'))
  await act(async () => {
    await new Promise((r) => setTimeout(r, 50))
  })
}

describe('a failure follows the language and is never mixed', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('lang')
    setDevice(['ar-EG', 'ar'])
  })
  afterEach(() => {
    cleanup()
    if (realLanguages) Object.defineProperty(Navigator.prototype, 'languages', realLanguages)
    if (realLanguage) Object.defineProperty(Navigator.prototype, 'language', realLanguage)
    delete (window.navigator as unknown as Record<string, unknown>).languages
    delete (window.navigator as unknown as Record<string, unknown>).language
  })

  it('a catalog key as `what` prints a whole Arabic toast on a device that asks for Arabic', async () => {
    await mount()
    act(() => {
      reportWriteFailure(NOT_FOUND, 's4.el.failure.what.decks')
    })
    await waitFor(() => expect(document.body.textContent).toMatch(/تعذّر حفظ/))
    const text = document.body.textContent ?? ''
    expect(text).toContain('ارجع وحدّث القائمة')
    expect(text).not.toMatch(/Couldn't/)
    expect(text).not.toMatch(LATIN_WORD)
  })

  it('a raw English `what` stays a whole English sentence, not an Arabic frame around English', async () => {
    await mount()
    act(() => {
      reportWriteFailure(NOT_FOUND, 'the thing that was open')
    })
    await waitFor(() =>
      expect(document.body.textContent).toMatch(/Couldn't save the thing that was open/),
    )
    expect(document.body.textContent).not.toMatch(/تعذّر/)
  })

  it('loadFailureText follows the same rule', async () => {
    await mount()
    const ar = loadFailureText(NOT_FOUND, 's4.el.failure.what.decks')
    expect(ar).toMatch(/تعذّر تحميل/)
    expect(ar).not.toMatch(LATIN_WORD)
    expect(loadFailureText(NOT_FOUND, 'the thing that was open')).toMatch(
      /^Couldn't load the thing that was open\./,
    )
  })
})
