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
 * The expected sentence is built through the copy layer from the catalog, never written out here:
 * a sentence copied into the test is a second place for it to drift from the one a reader sees, and
 * `check-copy-literals` counts it as a copy literal for that reason. What this pins is the path
 * (rule -> catalog -> screen) and that the verdict word comes from the catalog.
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
import { browserFactLines, type BrowserTranslate } from '@/components/platform-browser-copy'
import { defaultBrowserCase, type BrowserCase } from '@/lib/platform-browser-facts'

afterEach(cleanup)

const t = createTranslator('en', { en: platformEn }).t as BrowserTranslate

/** Everything the panel has printed, with the bidi isolates taken out. */
const printed = () => stripIsolates(document.body.textContent ?? '')

/** The install-prompt sentence the copy layer builds for this case, which the panel must show. */
function installPromptLine(over: Partial<BrowserCase> = {}): string {
  const line = browserFactLines({ ...defaultBrowserCase(), ...over }, t).find(
    (each) => each.key === 'install-prompt',
  )
  if (!line) throw new Error('the copy layer returned no install-prompt line')
  return stripIsolates(line.value)
}

describe('the browser panel sentences', () => {
  it('says why the prompt waits, on the first visit', () => {
    render(<PlatformBrowserPanel />)
    const line = installPromptLine()
    expect(printed()).toContain(line)
    expect(line).toContain(t('platform.browser.phrase.refused'))
  })

  it('says the prompt is allowed once the visit count is met', () => {
    render(<PlatformBrowserPanel />)
    fireEvent.change(screen.getByLabelText(platformEn['platform.browser.visits']!), {
      target: { value: '3' },
    })
    const line = installPromptLine({ visits: 3 })
    expect(printed()).toContain(line)
    expect(line).toContain(t('platform.browser.phrase.allowed'))
  })

  it('says the prompt is refused once the app is installed', () => {
    render(<PlatformBrowserPanel />)
    fireEvent.click(screen.getByLabelText(platformEn['platform.browser.check.installed']!))
    const line = installPromptLine({ installed: true })
    expect(printed()).toContain(line)
    expect(line).toContain(t('platform.browser.phrase.refused'))
  })

  it('prints no catalog key and no bare core token', () => {
    render(<PlatformBrowserPanel />)
    const text = printed()
    expect(text).not.toContain('platform.browser.')
    expect(text).not.toContain('passive-no-new-blocks')
  })
})
