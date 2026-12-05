/**
 * Server render of the hotkeys settings section (defaults, no overrides).
 * Same renderToString pattern as the task shortcuts settings test.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HotkeysSection } from '../src/components/settings/HotkeysSection'

const html = () => renderToString(React.createElement(HotkeysSection)).replace(/<!-- -->/g, '')

describe('HotkeysSection rendering', () => {
  it('has a labelled region with the settings anchor', () => {
    const out = html()
    expect(out).toContain('id="hotkeys"')
    expect(out).toContain('aria-labelledby="hotkeys-heading"')
    expect(out).toContain('>Hotkeys<')
  })
  it('lists every catalog command with an accessible record button', () => {
    const out = html()
    expect(out).toContain('New note: Record')
    expect(out).toContain('Open today&#x27;s daily note: Record')
    expect(out).toContain('Open quick switcher: Record')
  })
  it('marks commands without a handler as not available yet', () => {
    expect(html()).toContain('Not available yet')
  })
  it('shows default hotkeys in the non-mac format during SSR', () => {
    const out = html()
    expect(out).toContain('Ctrl+O')
    expect(out).toContain('Alt+D')
  })
  it('offers presets, export, import and copy as Markdown', () => {
    const out = html()
    for (const text of [
      'Obsidian-style',
      'Minimal',
      'Export hotkeys',
      'Import hotkeys',
      'Copy as Markdown',
    ])
      expect(out).toContain(text)
  })
  it('does not show reset buttons when nothing is customized', () => {
    expect(html()).not.toContain('Reset to default')
  })
})
