/**
 * The overlay speaks each chord in words for the platform (spec 04 PGS-305 rule 7), so a screen
 * reader hears "Command plus K" or "Control plus K" rather than symbols.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { HelpEntry, HelpOverlay } from '@learning-hub/core/pages/shortcut-help'
import { ShortcutHelpOverlayView } from '../src/components/pages/ShortcutHelpOverlay'

const entry = (over: Partial<HelpEntry>): HelpEntry => ({
  id: 'page.save',
  titleKey: 'command.page.save',
  scope: 'global',
  chord: 'mod+k',
  keycaps: [['Cmd', 'K']],
  display: 'Cmd+K',
  bound: true,
  disabled: false,
  disabledReason: null,
  active: true,
  menuPath: null,
  keywords: [],
  ...over,
})

const overlay = (entries: HelpEntry[]): HelpOverlay =>
  ({ entries, scopeOrder: ['global'], skipped: [], noMatch: null }) as unknown as HelpOverlay

const render = (entries: HelpEntry[], platform: 'mac' | 'other' = 'mac') =>
  renderToStaticMarkup(
    React.createElement(ShortcutHelpOverlayView, {
      overlay: overlay(entries),
      query: '',
      onQueryChange: () => {},
      onClose: () => {},
      platform,
    }),
  )

describe('shortcut overlay announcements', () => {
  it('announces a chord in words for the platform', () => {
    expect(render([entry({})], 'mac')).toContain('aria-label="Command plus K"')
    expect(render([entry({})], 'other')).toContain('aria-label="Control plus K"')
  })

  it('announces nothing for an action with no chord', () => {
    const html = render([entry({ id: 'x', chord: '', keycaps: [], display: '', bound: false })])
    expect(html).not.toContain('aria-label="Control')
    expect(html).toContain('Not set')
  })
})
