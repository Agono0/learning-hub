/**
 * The saved shortcut sheet (spec 04 PGS-304): the plain text list the overlay hands over, built by
 * the same core overlay the on-screen sheet uses, so the two cannot disagree.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ShortcutHelpOverlayView,
  downloadShortcutSheet,
  shortcutSheetText,
} from '../src/components/pages/ShortcutHelpOverlay'
import type { HelpEntry, HelpOverlay } from '@learning-hub/core/pages/shortcut-help'

const entry = (over: Partial<HelpEntry>): HelpEntry => ({
  id: 'page.save',
  titleKey: 'command.page.save',
  scope: 'global',
  chord: 'mod+s',
  keycaps: [['Cmd', 'S']],
  display: 'Cmd+S',
  bound: true,
  disabled: false,
  disabledReason: null,
  active: true,
  menuPath: null,
  keywords: [],
  ...over,
})

const overlay: HelpOverlay = {
  entries: [
    entry({}),
    entry({
      id: 'page.print',
      titleKey: 'command.page.print',
      chord: null,
      keycaps: [],
      display: '',
      bound: false,
    }),
  ],
  scopeOrder: ['global'],
  skipped: [],
  noMatch: null,
}

const labels: Record<string, string> = {
  'command.page.save': 'Save the page',
  'command.page.print': 'Print the page',
  'help.overlay.save-sheet': 'Save the shortcut sheet',
  'help.overlay.close': 'Close',
}
const t = (key: string) => labels[key] ?? key

describe('shortcut sheet', () => {
  it('writes one tab separated row per shortcut', () => {
    expect(shortcutSheetText(overlay, t)).toBe('Save the page\tCmd+S\nPrint the page\t')
  })

  it('keeps a shortcut with nothing bound as a row with an empty chord', () => {
    const rows = shortcutSheetText(overlay, t).split('\n')
    expect(rows[1]).toBe('Print the page\t')
  })

  it('names the file it hands over', () => {
    expect(downloadShortcutSheet('a\tb')).toBe('shortcuts.txt')
  })

  it('offers the sheet and the close button in the overlay', () => {
    const html = renderToStaticMarkup(
      React.createElement(ShortcutHelpOverlayView, {
        overlay,
        query: '',
        onQueryChange: () => {},
        onClose: () => {},
        onSaveSheet: () => {},
        t,
      }),
    )
    expect(html).toContain('Save the shortcut sheet')
    expect(html).toContain('Close')
    expect(html).toContain('Save the page')
  })
})
