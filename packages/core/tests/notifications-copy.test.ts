/**
 * Notice copy, the settings switches behind it, and the device API the app must
 * not touch (spec 08 file 34, AMB-3201 and AMB-3206). These guards lived in the
 * `focus/session-notices` test; they moved here when that module was retired,
 * because they are about the notifications modules and the shipped catalog.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { NOTICE_COPY_BANNED, NOTICE_COPY_KEYS } from '../src/notifications/catalogue'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

const cats = { en: en as Record<string, string>, ar: ar as Record<string, string> }

describe('notice copy (AMB-3206)', () => {
  it('has every key in both languages without banned wording', () => {
    for (const cat of Object.values(cats)) {
      for (const key of NOTICE_COPY_KEYS) {
        expect(cat[key], key).toBeTruthy()
        expect(cat[key], key).not.toMatch(NOTICE_COPY_BANNED)
      }
      const settingKeys = Object.keys(cat).filter((k) => k.startsWith('settings.notice.'))
      expect(settingKeys.length).toBe(12)
      for (const k of settingKeys) expect(cat[k], k).not.toMatch(NOTICE_COPY_BANNED)
    }
  })

  it('says the app quiets itself only and the device decides the rest', () => {
    expect(cats.en['focus.dnd.help']).toMatch(/app only/)
    expect(cats.en['focus.dnd.help']).toMatch(/device settings/)
  })
})

describe('the notice switches (AMB-3201)', () => {
  it('registers the switches with the right defaults and scopes', () => {
    for (const id of ['notice.break-reminder', 'notice.session-end']) {
      expect(SETTINGS_REGISTRY.get(id)!.default).toBe(true)
    }
    // Dropped from the registry until something reads them (SET-006 follow-up):
    // a switch nothing consults is a control that does nothing.
    expect(SETTINGS_REGISTRY.get('notice.sync-failure')).toBeUndefined()
    expect(SETTINGS_REGISTRY.get('focus.shared.lock-screen-title')).toBeUndefined()
    expect(SETTINGS_REGISTRY.get('notice.quiet-enabled')!.default).toBe(false)
    for (const id of ['notice.quiet-enabled', 'notice.quiet-start', 'notice.quiet-end']) {
      expect(SETTINGS_REGISTRY.get(id)!.scope).toBe('device')
    }
    expect(SETTINGS_REGISTRY.get('notice.security')).toBeUndefined()
  })
})

describe('no device notification API', () => {
  it('no focus code calls one or asks for permission', () => {
    const root = join(__dirname, '..', '..', '..', 'apps', 'web', 'src')
    const files = [
      ...readdirSync(join(root, 'components', 'focus')).map((f) =>
        join(root, 'components', 'focus', f),
      ),
      ...readdirSync(join(root, 'lib'))
        .filter((f) => /^(session|focus-session|audio)/.test(f))
        .map((f) => join(root, 'lib', f)),
    ].filter((f) => /\.(ts|tsx)$/.test(f))
    expect(files.length).toBeGreaterThan(3)
    for (const f of files) {
      const text = readFileSync(f, 'utf8')
      expect(text, f).not.toMatch(
        /new Notification\(|Notification\.requestPermission|serviceWorker\.showNotification/,
      )
    }
  })
})
