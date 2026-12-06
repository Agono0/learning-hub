/**
 * The clip capture panel in Arabic, mounted for real.
 *
 * capture-i18n-ar.test.tsx replaces SelectionCapturePanel (and the other four panels) with
 * `() => null`, so it cannot see their text. This test mounts the panel itself in `ar`, asserts
 * every label, section heading and checkbox it prints, and drives the refusal an address it
 * cannot clip gets. The English the panel used to print is listed and asserted gone. Proven in
 * jsdom, not in a browser.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/cap-i18n'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/cap-i18n.ar'
import { en as clipperEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-clipper'
import { ar as clipperAr } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-clipper.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () =>
    createTranslator('ar', { ar: { ...clipperAr, ...laneAr }, en: { ...clipperEn, ...laneEn } }),
}))

import { CaptureClipStudio } from '@/components/capture/CaptureClipStudio'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const ar = (key: string) => laneAr[`capture.i18n.clip.${key}`]!

/**
 * The English this panel used to print: its own keys read from the catalog, plus the engine
 * sentences that were literals in the panel.
 */
const OLD_ENGLISH = [
  'Host access:',
  'Only the properties a page can hold are shown',
  'Scripts, forms, iframes, tracking pixels',
  'A number, or leave it empty',
  'No option matches',
]
  .concat(
    [
      'capture.i18n.clip.title',
      'capture.i18n.clip.address',
      'capture.i18n.clip.titleOpt',
      'capture.i18n.clip.tagsProps',
      'capture.i18n.clip.fragmentTitle',
      'capture.i18n.clip.extAsks',
      'capture.i18n.clip.noarchive',
      'capture.i18n.clip.noindex',
      'capture.i18n.clip.nested',
      'capture.i18n.clip.addTag',
    ].map((key) => laneEn[key]!),
  )
  .concat(
    // The extension permission lines read the lane the engine already names, so their English is
    // in the clipper lane rather than in this one.
    [
      'declarativeNetRequest',
      'declarativeNetRequestWithHostAccess',
      'storage',
      'alarms',
      'tabs',
      'contextMenus',
      'webNavigation',
    ].map((name) => clipperEn[`capture.permission.${name}`]!),
  )

afterEach(cleanup)

describe('CaptureClipStudio in Arabic', () => {
  it('prints its title, labels, sections and checkboxes in Arabic', () => {
    const { container } = render(<CaptureClipStudio />)
    const text = stripIsolates(container.textContent)
    for (const key of [
      'capture.i18n.clip.title',
      'capture.i18n.clip.address',
      'capture.i18n.clip.titleOpt',
      'capture.i18n.clip.clip',
      'capture.i18n.clip.tagsProps',
      'capture.i18n.clip.fragmentTitle',
      'capture.i18n.clip.extAsks',
      'capture.i18n.clip.addTag',
      'capture.i18n.clip.nested',
      'capture.i18n.clip.noarchive',
      'capture.i18n.clip.noindex',
      'capture.i18n.clip.pages',
      'capture.i18n.clip.topic',
    ]) {
      expect(text, key).toContain(laneAr[key])
    }
    for (const english of OLD_ENGLISH) expect(text, english).not.toContain(english)
    // Each permission line reads its own template key, which the clipper lane already carries.
    for (const name of ['storage', 'tabs', 'contextMenus']) {
      expect(text, name).toContain(clipperAr[`capture.permission.${name}`])
    }
  })

  it('refuses an address it cannot clip in Arabic', async () => {
    const { container } = render(<CaptureClipStudio />)
    const address = screen.getByLabelText(laneAr['capture.i18n.clip.address'])
    fireEvent.change(address, { target: { value: 'ftp://example.com/x' } })
    fireEvent.click(screen.getByText(ar('clip')))
    await waitFor(() => expect(stripIsolates(container.textContent)).toContain(ar('badAddress')))
    for (const english of OLD_ENGLISH) {
      expect(stripIsolates(container.textContent), english).not.toContain(english)
    }
  })

  it('has the Arabic for every clip key, and no key keeps its English value', () => {
    const keys = Object.keys(laneEn).filter((k) => k.startsWith('capture.i18n.clip.'))
    expect(keys.length).toBeGreaterThan(40)
    for (const key of keys) {
      expect(laneAr[key], key).toBeTruthy()
      expect(laneAr[key], key).not.toBe(laneEn[key])
    }
  })
})
