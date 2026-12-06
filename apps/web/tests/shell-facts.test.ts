/**
 * AMB-2 of board #2065: the seven shells rule modules have readers. The facts table reads
 * shells.ts and shell-audio.ts, the shortcut sheet reads shortcuts.ts, the disabled-state copy
 * reads unavailable.ts, the break timer reads background-tab.ts, and the parity statement
 * renders above the differences table.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import {
  defaultSurfaceCase,
  detectShell,
  shellForPlatform,
  surfaceFacts,
  SHELL_PARITY_STATEMENT,
  type SurfaceCase,
} from '@/lib/platform-surface-facts'
import {
  ShortcutHelpOverlayView,
  chordActionsForShell,
  sheetOverlayFor,
  shortcutSheetText,
} from '../src/components/pages/ShortcutHelpOverlay'
import { PlatformShortcutsPanel } from '../src/components/PlatformShortcutsPanel'
import { PlatformSurfacePanel } from '../src/components/PlatformSurfacePanel'
import { PARITY_STATEMENT } from '@learning-hub/core/shells/parity-statement'
import type { HelpEntry, HelpOverlay } from '@learning-hub/core/pages/shortcut-help'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as en_l8d_platform } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { en as en_l7_forms_export } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'

const base: SurfaceCase = defaultSurfaceCase()

const value = (input: SurfaceCase, key: string): string =>
  surfaceFacts(input).find((fact) => fact.key === key)?.value ?? ''

describe('shell facts: one session, three shells (AMB-3600)', () => {
  it('names the three shells and keeps the session identical across them', () => {
    const row = value(base, 'shells')
    expect(row).toContain('tab, desktop, phone')
    expect(row).toContain('timer, scene, sound, record')
    expect(row).toContain('shell')
  })

  it('confines the differences to the four areas in one table', () => {
    const row = value(base, 'shell-differences')
    expect(row).toContain('background, window, widget, shortcuts')
    expect(row).toContain('12 rows')
    expect(row).toContain('never hidden')
  })

  it('maps every build to its shell and never guesses', () => {
    expect(shellForPlatform('web')).toBe('tab')
    expect(shellForPlatform('desktop')).toBe('desktop')
    expect(shellForPlatform('android')).toBe('phone')
    expect(shellForPlatform('ios')).toBe('phone')
    expect(detectShell(null, false)).toBe('tab')
    expect(detectShell('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', true)).toBe('desktop')
    expect(detectShell('Mozilla/5.0 (Linux; Android 14)', true)).toBe('phone')
    expect(detectShell('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', false)).toBe(
      'phone',
    )
  })
})

describe('shell facts: audio, window and background rules read from core', () => {
  it('states the background-audio line per shell', () => {
    expect(value({ ...base, platform: 'desktop' }, 'shell-audio')).toContain(
      'The installed app can keep playing in the background.',
    )
    expect(value(base, 'shell-audio')).toContain('your browser allows it')
    expect(value({ ...base, platform: 'android' }, 'shell-audio')).toContain(
      'only if the system allows background audio',
    )
  })

  it('never plays silence and never asks twice', () => {
    expect(value(base, 'shell-audio')).toContain('pauses rather than playing silence')
    expect(value(base, 'shell-audio-mix')).toContain('gain change 0')
    expect(value(base, 'shell-audio-mix')).toContain('never again after a refusal')
  })

  it('keeps full screen honest and the widget display-only', () => {
    expect(value(base, 'shell-fullscreen')).toContain('never pauses')
    expect(value(base, 'shell-fullscreen')).toContain('Your browser handles leaving full screen')
    expect(value({ ...base, platform: 'desktop' }, 'shell-tray-widget')).toContain('10 min left')
    expect(value(base, 'shell-tray-widget')).toContain('never animated')
    expect(value(base, 'shell-tray-widget')).toContain('0 session controls')
  })

  it('disables with the shell named and blocks nothing else', () => {
    const row = value(base, 'shell-unavailable')
    expect(row).toContain('background audio: disabled')
    expect(row).toContain('global capture: disabled')
    expect(row).toContain('widget: absent')
    expect(row).toContain('tray countdown: absent')
    expect(row).toContain('blocks nothing else')
    expect(row).toContain('coming soon')
    expect(row).toContain('in the table')
    const desktop = value({ ...base, platform: 'desktop' }, 'shell-unavailable')
    expect(desktop).toContain('background audio: enabled')
    expect(desktop).toContain('tray countdown: enabled')
    expect(desktop).toContain('widget: absent')
  })

  it('records a backgrounded break at its scheduled time and never nags', () => {
    const row = value(base, 'shell-background-tab')
    expect(row).toContain('61 s')
    expect(row).toContain('never claims audio continues')
    expect(row).toContain('audio-paused')
    expect(row).toContain('0 catch-up frames')
    expect(row).toContain('scheduled time')
    expect(row).toContain('never nags')
  })

  it('keeps the parity statement clean of prohibited phrasing', () => {
    expect(SHELL_PARITY_STATEMENT).toBe(PARITY_STATEMENT)
    const row = value(base, 'shell-parity')
    expect(row).toContain('avoids')
    expect(row).toContain('list of differences')
  })
})

describe('shortcut sheet per shell (AMB-3602)', () => {
  const entry = (over: Partial<HelpEntry>): HelpEntry => ({
    id: 'page.save',
    titleKey: 'command.page.save',
    scope: 'global',
    chord: 'mod+s',
    keycaps: [['Cmd', en_legacy['habits.insights.markSkipped']]],
    display: 'Cmd+S',
    bound: true,
    disabled: false,
    disabledReason: null,
    active: true,
    menuPath: 'File > Save',
    keywords: [],
    ...over,
  })

  const overlay = (entries: HelpEntry[]): HelpOverlay => ({
    entries,
    scopeOrder: ['global'],
    skipped: [],
    noMatch: null,
  })

  const labels: Record<string, string> = {
    'command.page.save': 'Save the page',
    'help.overlay.title': en_l8d_platform['platform.shortcuts.title'],
    'help.overlay.close': en_legacy['focus.wrapup.close'],
    'help.overlay.unbound': en_l7_forms_export['l7.sites.lang.page.none'],
  }
  const t = (key: string) => labels[key] ?? key

  const render = (shell: 'tab' | 'desktop' | 'phone') =>
    renderToStaticMarkup(
      React.createElement(ShortcutHelpOverlayView, {
        overlay: overlay([entry({})]),
        query: '',
        onQueryChange: () => {},
        onClose: () => {},
        shell,
        t,
      }),
    )

  it('shows chords on the tab and desktop shells', () => {
    expect(chordActionsForShell([entry({})], 'tab').has('page.save')).toBe(true)
    expect(chordActionsForShell([entry({})], 'desktop').has('page.save')).toBe(true)
    expect(render('desktop')).toContain('Cmd')
    expect(render('desktop')).not.toContain('help-menu-path-page.save')
  })

  it('shows the menu path, never a chord, on the phone shell', () => {
    expect(chordActionsForShell([entry({})], 'phone').has('page.save')).toBe(false)
    const html = render('phone')
    expect(html).not.toContain('<kbd')
    expect(html).toContain('File &gt; Save')
  })

  it('falls back to the session-menu line when no menu path is recorded', () => {
    const html = renderToStaticMarkup(
      React.createElement(ShortcutHelpOverlayView, {
        overlay: overlay([entry({ menuPath: null })]),
        query: '',
        onQueryChange: () => {},
        onClose: () => {},
        shell: 'phone',
        t,
      }),
    )
    expect(html).toContain('Save the page is in the session menu.')
  })

  it('prints the same menu path on the saved sheet, so screen and sheet agree', () => {
    const source = overlay([entry({})])
    const text = shortcutSheetText(sheetOverlayFor(source, 'phone', t), t)
    expect(text).toBe('Save the page\tFile > Save')
    expect(shortcutSheetText(sheetOverlayFor(source, 'desktop', t), t)).toBe('Save the page\tCmd+S')
  })
})

describe('the parity statement above the differences table (AMB-3606)', () => {
  it('renders the statement over the shells group in the surface panel', () => {
    const html = renderToString(React.createElement(PlatformSurfacePanel))
    expect(html).toContain('shell-parity-statement')
    expect(html).toContain(PARITY_STATEMENT)
    expect(html).toContain('Across the three shells')
  })
})

describe('no control promises a hotkey no shell can honour', () => {
  it('renders the table and the conflict line with no global-capture switch', () => {
    const html = renderToString(React.createElement(PlatformShortcutsPanel, { locale: 'en' }))
    expect(html).toContain('Keyboard shortcuts')
    // The switch that wrote `platform.shortcuts.global-capture` is gone: no shell in this repo
    // registers a global hotkey, so the control promised a capture nothing performed. The table
    // still lists the quick-capture row with the rest of the inventory.
    expect(html).not.toContain('role="switch"')
    expect(html).not.toContain('global-capture-shell-note')
    expect(html).not.toContain('coming soon')
  })
})
