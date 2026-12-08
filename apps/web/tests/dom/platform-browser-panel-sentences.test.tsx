/**
 * The browser panel puts a sentence in front of a reader, in the catalog's words.
 *
 * The rules in `platform-browser-facts.ts` answer with tokens (`visits`, `installed`, `allowed`)
 * and the copy layer turns them into sentences from `l8d-platform`. That split is worth nothing if
 * the panel never reaches the copy: the suite that used to assert the sentences was written against
 * the pre-#2743 module, and when the module started answering with tokens it went red rather than
 * telling anyone the panel had stopped rendering words. This test mounts the panel and reads the
 * rendered text, so a sentence that stops reaching the screen fails here instead of passing
 * silently in a unit test of the values.
 *
 * Proven in jsdom, not in a browser.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { en as platformEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('en', { en: platformEn }),
}))

import { PlatformBrowserPanel } from '@/components/PlatformBrowserPanel'

afterEach(cleanup)

/** Everything the panel has printed, with the bidi isolates taken out. */
const printed = () => stripIsolates(document.body.textContent ?? '')

describe('the browser panel sentences', () => {
  it('says why the prompt waits, on the first visit', () => {
    render(<PlatformBrowserPanel />)
    expect(printed()).toContain('it takes 3 visits')
    expect(printed()).toContain('the prompt is refused')
  })

  it('says the prompt is allowed once the visit count is met', () => {
    render(<PlatformBrowserPanel />)
    fireEvent.change(screen.getByLabelText(platformEn['platform.browser.visits']!), {
      target: { value: '3' },
    })
    expect(printed()).toContain('the visit count is met and nothing is pending')
    expect(printed()).toContain('the prompt is allowed')
  })

  it('says the prompt is refused once the app is installed', () => {
    render(<PlatformBrowserPanel />)
    fireEvent.click(screen.getByLabelText(platformEn['platform.browser.check.installed']!))
    expect(printed()).toContain('the app is already installed')
    expect(printed()).toContain('the prompt is refused')
  })

  it('prints no catalog key and no bare core token', () => {
    render(<PlatformBrowserPanel />)
    const text = printed()
    expect(text).not.toContain('platform.browser.')
    expect(text).not.toContain('passive-no-new-blocks')
  })
})
