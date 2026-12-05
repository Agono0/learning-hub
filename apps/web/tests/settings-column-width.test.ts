import { describe, expect, it } from 'vitest'
import { WIDE_SETTINGS_ROUTES, settingsColumnClass } from '../app/settings/settings-column-width'

describe('the shared settings column', () => {
  it('gives every reading page the same width', () => {
    const reading = [
      '/settings',
      '/settings/account',
      '/settings/storage',
      '/settings/admin',
      '/settings/privacy',
    ]
    expect(new Set(reading.map((p) => settingsColumnClass(p))).size).toBe(1)
    expect(settingsColumnClass('/settings/account')).toContain('max-w-3xl')
  })

  it('widens only the four table and runtime routes, one width for all of them', () => {
    expect(WIDE_SETTINGS_ROUTES).toHaveLength(4)
    for (const route of WIDE_SETTINGS_ROUTES) {
      expect(settingsColumnClass(route)).toContain('max-w-5xl')
      expect(settingsColumnClass(`${route}/`)).toContain('max-w-5xl')
    }
  })

  it('never centres the column: a different width must not move the left edge', () => {
    for (const path of ['/settings/account', '/settings/billing', null]) {
      expect(settingsColumnClass(path)).not.toContain('mx-auto')
    }
  })
})
