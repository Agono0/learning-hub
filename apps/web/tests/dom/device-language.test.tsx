/**
 * The app follows the device language, rendered, not resolved.
 *
 * A person who never chose a language gets the one their device asks for. This mounts a real
 * component with nothing in storage and only `navigator.languages` set, runs the pre-paint script
 * the layout inlines (the same string, evaluated in the page's own globals), and asserts what the
 * page printed. Nothing here calls `deviceLocale` or `resolveDocumentLocale`: the language is
 * mocked, the resolver is not.
 *
 * Proven in the DOM (jsdom), not in a browser.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { LiveAnnouncerProvider } from '../../src/ui/LiveAnnouncer'
import { ReachabilityBanner } from '../../src/components/ReachabilityBanner'
import { LocaleBootstrap } from '../../src/components/LocaleBootstrap'
import { LOCALE_INIT_SCRIPT } from '../../src/lib/locale-init'

const OFFLINE_AR =
  'أنت غير متصل. تُحفظ تغييرات الصفحات وتُرسل عند عودة الاتصال، وما عدا ذلك يفشل حتى يعود.'
const OFFLINE_EN =
  'You are offline. Page saves are kept and sent when the connection comes back. Anything else fails until it does.'

const realLanguages = Object.getOwnPropertyDescriptor(Navigator.prototype, 'languages')
const realLanguage = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language')

/** Sets what the device asks for, the way a browser reports it. */
function setDevice(languages: string[]) {
  Object.defineProperty(window.navigator, 'languages', { value: languages, configurable: true })
  Object.defineProperty(window.navigator, 'language', {
    value: languages[0] ?? '',
    configurable: true,
  })
}

/** Runs the inline script exactly as the browser would: in global scope, before anything paints. */
function runPrePaintScript() {
  ;(0, eval)(LOCALE_INIT_SCRIPT)
}

async function offlineSentence(): Promise<string> {
  render(
    <LiveAnnouncerProvider>
      <LocaleBootstrap />
      <ReachabilityBanner />
    </LiveAnnouncerProvider>,
  )
  act(() => {
    window.dispatchEvent(new Event('offline'))
  })
  const pill = () => document.querySelector('[data-testid="reachability-banner"]')
  await waitFor(() => expect(pill()).not.toBeNull())
  return pill()!.textContent ?? ''
}

describe('the app follows the device language when nothing is stored', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')
  })
  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    delete (window.navigator as unknown as Record<string, unknown>).languages
    delete (window.navigator as unknown as Record<string, unknown>).language
    if (realLanguages) Object.defineProperty(Navigator.prototype, 'languages', realLanguages)
    if (realLanguage) Object.defineProperty(Navigator.prototype, 'language', realLanguage)
  })

  it('an Arabic device with an empty store prints Arabic, and the page is lang=ar dir=rtl', async () => {
    setDevice(['ar-EG', 'en-US'])
    runPrePaintScript()
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(window.localStorage.getItem('language.locale')).toBeNull()
    const text = await offlineSentence()
    expect(text).toContain(OFFLINE_AR)
    expect(text).not.toContain('You are offline.')
    // Following the device does not write a choice: a later device or an explicit pick still wins.
    expect(window.localStorage.getItem('language.locale')).toBeNull()
  })

  it('an English device prints English', async () => {
    setDevice(['en-GB'])
    runPrePaintScript()
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(await offlineSentence()).toContain(OFFLINE_EN)
  })

  it('a device language the app does not ship prints English, not a broken page', async () => {
    setDevice(['zz-ZZ'])
    runPrePaintScript()
    expect(document.documentElement.lang).toBe('en')
    expect(await offlineSentence()).toContain(OFFLINE_EN)
  })

  it('a saved English choice beats an Arabic device', async () => {
    setDevice(['ar-EG'])
    window.localStorage.setItem('language.locale', JSON.stringify('en'))
    runPrePaintScript()
    expect(document.documentElement.lang).toBe('en')
    expect(await offlineSentence()).toContain(OFFLINE_EN)
  })

  it('without the pre-paint script, the mounted app still applies the device language', async () => {
    setDevice(['ar-SA'])
    const text = await offlineSentence()
    expect(text).toContain(OFFLINE_AR)
    await waitFor(() => expect(document.documentElement.lang).toBe('ar'))
    expect(document.documentElement.dir).toBe('rtl')
  })
})
