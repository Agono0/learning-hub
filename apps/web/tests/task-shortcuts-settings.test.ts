/**
 * Shortcuts settings section (S3-35) — SSR of the map rows (defaults shown,
 * capture affordance, no recording until clicked) + a device-local family
 * smoke. The core resolver is unit-tested in tasks-shortcuts.test.ts.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { ShortcutsSection } from '../src/components/settings/ShortcutsSection'

const section = (): string =>
  renderToString(React.createElement(ShortcutsSection)).replace(/<!-- -->/g, '')

describe('ShortcutsSection rendering', () => {
  it('renders every default binding with its combo', () => {
    const html = section()
    expect(html).toContain('Keyboard shortcuts (this device)')
    expect(html).toContain('Move the cursor down')
    expect(html).toContain('Move the cursor up')
    expect(html).toContain('Open the shortcut cheat sheet')
    expect(html).toContain('j')
    expect(html).toContain('?')
  })

  it('shows the capture affordance without recording on SSR', () => {
    const html = section()
    expect(html).not.toContain('Press a key')
    expect(html).toContain('Rebind')
  })

  it('keeps rows calm until a conflict exists (no conflict copy on defaults)', () => {
    expect(section()).not.toContain('Same key as')
  })
})

describe('ShortcutsSection turn off', () => {
  it('offers a turn off button per row on defaults', () => {
    expect(section()).toContain('Turn off Move the cursor down')
  })
})

describe('ShortcutsSection accessible names', () => {
  it('every rebind button name starts with the text the button shows', () => {
    const html = section()
    const buttons = [
      ...html.matchAll(/<button[^>]*aria-label="([^"]*Rebind[^"]*)"[^>]*>([^<]*)<\/button>/g),
    ]
    expect(buttons.length).toBeGreaterThan(5)
    for (const [, label, shown] of buttons) {
      expect(shown!.length).toBeGreaterThan(0)
      expect(label!.startsWith(`${shown}. Rebind `)).toBe(true)
    }
  })
})

describe('ShortcutsSection Arabic rebind name', () => {
  it('isolates the Latin key so it cannot reorder the Arabic sentence', async () => {
    const { ar } = await import('@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar')
    const value = (ar as Record<string, string>)['settings.shortcuts.rebind']!
    expect(value.startsWith('\u2068{key}\u2069. ')).toBe(true)
    expect(value).toContain('{action}')
  })
})
