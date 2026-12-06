import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { PlatformShortcutsPanel, shellPlatformOf } from '../src/components/PlatformShortcutsPanel'

const html = (locale: string) =>
  renderToString(React.createElement(PlatformShortcutsPanel, { locale }))

describe('shortcuts settings page (PLAT-049, PLAT-170)', () => {
  it('reads the shell from the user agent and never guesses', () => {
    expect(shellPlatformOf(null)).toBe('web')
    expect(shellPlatformOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_1)')).toBe('macos')
    expect(shellPlatformOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('windows')
    expect(shellPlatformOf('Mozilla/5.0 (Linux; Android 14)')).toBe('windows')
  })

  it('renders the table with Control before hydration and every action labelled', () => {
    const out = html('en')
    expect(out).toContain('Ctrl+K')
    expect(out).toContain('Ctrl+Shift+L')
    expect(out).not.toContain('Cmd+K')
    for (const label of [
      'Command palette',
      'Undo',
      'Redo',
      'Bold',
      'Italic',
      'Open quick capture',
    ]) {
      expect(out, label).toContain(label)
    }
    expect(out).toContain('data-motion="settings.shortcuts"')
    expect(out).toContain('data-motion-archetype="static"')
  })

  it('states that no two actions share a combo, and keeps keys in English in Arabic', () => {
    const out = html('ar')
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('لوحة الأوامر')
    expect(out).toContain('Ctrl+K')
    expect(out).toContain('لا يوجد اختصاران يستخدمان المفاتيح نفسها.')
    // The capture row is still in the table; the switch section that used to sit under it is gone.
    expect(out).toContain('فتح الالتقاط السريع')
  })

  it('draws no global-capture switch, in either locale', () => {
    // The switch wrote `platform.shortcuts.global-capture`, and no shell in this repo registers a
    // global hotkey: the web app binds nothing for it and apps/native has no global-shortcut
    // binding, so the control reported a state nothing acted on. It is removed, not left saying
    // "Off" over a preference no shell reads.
    for (const locale of ['en', 'ar']) {
      const out = html(locale)
      expect(out, locale).not.toContain('role="switch"')
      expect(out, locale).not.toContain('>Off<')
      expect(out, locale).not.toContain('global-capture-shell-note')
    }
  })
})
