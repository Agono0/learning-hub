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
    expect(out).toContain('الالتقاط السريع من أي مكان')
  })

  it('starts with the global hotkey off, in the page locale', () => {
    expect(html('en')).toContain('>Off<')
    const ar = html('ar')
    expect(ar).toContain('متوقف')
    expect(ar).not.toContain('>Off<')
  })
})
