/**
 * Server render of the settings page: every "Jump to" chip lands on a block
 * that is actually in the page.
 *
 * The wiring ratchet proves a settings component is imported by a production
 * file. That is not the same claim as a learner being able to reach it: a
 * component can be imported and still render nothing, sit behind a condition
 * that never holds, or lose its anchor id in an edit while the chip index keeps
 * pointing at the old one. This test renders the page and checks the chips
 * resolve.
 *
 * Both sides are derived, neither is restated: the anchor ids come from the
 * page's own SECTION_ANCHORS array, read out of the source at test time, and
 * the rendered ids come from the HTML. A third hardcoded list would just be a
 * third place to forget.
 *
 * The page renders under the automatic JSX runtime (Next compiles it that way),
 * which is why vitest.config.ts sets esbuild jsx automatic. Without it every
 * component that relies on the automatic runtime throws "React is not defined"
 * here and the page cannot be rendered at all.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import SettingsPage from '../app/settings/page'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')

function renderPage(): string {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return renderToString(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(SettingsPage),
    ),
  ).replace(/<!-- -->/g, '')
}

const html = renderPage()

/** The jump index's own list, read from the page source rather than repeated here. */
function declaredAnchors(): string[] {
  const source = readFileSync(join(WEB, 'app/settings/page.tsx'), 'utf8')
  const start = source.indexOf('const SECTION_ANCHORS = [')
  expect(
    start,
    'SECTION_ANCHORS is no longer a const in the page; update this test',
  ).toBeGreaterThan(-1)
  const end = source.indexOf(']', start)
  const block = source.slice(start, end)
  return [...block.matchAll(/id:\s*'([a-z0-9-]+)'/g)].map((m) => m[1])
}

describe('settings page anchors', () => {
  it('declares a jump index with the major sections in it', () => {
    expect(declaredAnchors().length).toBeGreaterThanOrEqual(5)
  })

  it('renders a block for every anchor the jump index points at', () => {
    const missing = declaredAnchors().filter((id) => !html.includes(`id="${id}"`))
    expect(missing).toEqual([])
  })

  it('renders the sections the audit moved into the advanced accordion', () => {
    // Collapsed is still rendered: these four are in the DOM and the chips
    // expand them before scrolling. A learner who searches for one of these
    // settings must land on a real block, not an empty anchor.
    for (const id of [
      'settings-online',
      'settings-power-tools',
      'settings-anki',
      'settings-world',
    ]) {
      expect(html).toContain(`id="${id}"`)
    }
  })

  it('renders the shortcut map and the add-device panel', () => {
    // Both were imported by no production file until they were mounted; this is
    // the page-level half of that claim.
    expect(html).toContain('id="settings-shortcuts"')
    expect(html).toContain('id="l5-add-device"')
  })
})
