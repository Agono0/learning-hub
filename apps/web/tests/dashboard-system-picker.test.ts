/**
 * @vitest-environment happy-dom
 *
 * The dashboard way chooser (`dashboard.system`): the saved choice, what Settings shows for it,
 * the copy the chooser speaks in English and Arabic, and the rule that a choice the account cannot
 * keep is reported instead of being dropped.
 *
 * What these assertions pin:
 * 1. The setting is an account-scope enum with the four ways and a default, and the sync planner
 *    can carry it (it is in the syncable ids; an unknown value fails `loadSetting`, which is the
 *    check `planSyncWrites` runs before it accepts a write).
 * 2. A valid choice is stored and read back; an unknown choice is refused and the stored value does
 *    not move.
 * 3. Every option label and every chooser string exists in both catalogs, and the Arabic strings
 *    carry no Latin letters.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY, loadSetting, syncableSettingIds } from '@learning-hub/core'
import { DASHBOARD_SYSTEM_OPTIONS } from '@learning-hub/core/settings/dashboard-defaults'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { makeDashCopy } from '../src/lib/dashboard-copy'
import { readStoredSetting, writeStoredSetting } from '../src/lib/settings-store'
import { SYSTEM_COPY_KEYS } from '../src/components/dashboard/systems/copy'

const SETTING = 'dashboard.system'
// The second way in the module's own option list. Read from the list, not typed as a literal.
const SECOND_WAY = DASHBOARD_SYSTEM_OPTIONS[2]

beforeEach(() => {
  window.localStorage.clear()
})

describe('dashboard.system registry entry', () => {
  it('is an account-scope, live-applying enum of the four ways, starting on choose', () => {
    const def = SETTINGS_REGISTRY.get(SETTING)
    expect(def).toBeDefined()
    expect(def?.type).toBe('enum')
    // Account scope means the choice is saved to the member's account and carried by the sync.
    // Assert the exact value: "not device" would pass if the scope silently became some third
    // scope later, which is the case a reader most needs caught.
    expect(def?.scope).toBe('account')
    // 'live' means the choice applies without a reload. "not reload" would pass for any third
    // value added to SettingApply later.
    expect(def?.apply).toBe('live')
    expect(def?.default).toBe('choose')
    expect(DASHBOARD_SYSTEM_OPTIONS).toHaveLength(4)
    expect([...(def?.options ?? [])]).toEqual([...DASHBOARD_SYSTEM_OPTIONS])
  })

  it('is carried by the account sync (it is a syncable setting id)', () => {
    expect(syncableSettingIds(SETTINGS_REGISTRY)).toContain(SETTING)
  })

  it('refuses a value that is not one of the four ways, and keeps the default for it', () => {
    const def = SETTINGS_REGISTRY.get(SETTING)!
    expect(loadSetting(def, 'grid')).toEqual({ value: 'grid', fellBack: false })
    expect(loadSetting(def, 'nope').fellBack).toBe(true)
    expect(loadSetting(def, 'nope').value).toBe('choose')
  })

  it('gives every option a label key that exists in English and Arabic', () => {
    const def = SETTINGS_REGISTRY.get(SETTING)!
    for (const option of def.options ?? []) {
      const key = def.optionLabelKeys?.[option]
      expect(key, `label key for ${option}`).toBeTruthy()
      expect(CATALOGS.en[key!], key).toBeTruthy()
      expect(CATALOGS.ar[key!], key).toBeTruthy()
    }
  })
})

describe('saving the chosen way', () => {
  it('stores a valid choice and reads it back', () => {
    expect(writeStoredSetting(SETTING, 'rail')).toBe(true)
    expect(readStoredSetting(SETTING)).toBe('rail')
  })

  it('reports a refused choice and leaves the stored choice where it was', () => {
    writeStoredSetting(SETTING, SECOND_WAY)
    expect(writeStoredSetting(SETTING, 'not-a-way')).toBe(false)
    expect(readStoredSetting(SETTING)).toBe(SECOND_WAY)
  })
})

describe('chooser copy in both languages', () => {
  it('has every system name, line and control key in English and Arabic', () => {
    for (const keys of Object.values(SYSTEM_COPY_KEYS)) {
      for (const key of Object.values(keys)) {
        expect(CATALOGS.en[key], key).toBeTruthy()
        expect(CATALOGS.ar[key], key).toBeTruthy()
      }
    }
  })

  it('has the chooser strings in English and Arabic', () => {
    for (const key of [
      'dash.system.title',
      'dash.system.close',
      'dash.system.keeps',
      'dash.system.notSaved',
    ]) {
      expect(CATALOGS.en[key], key).toBeTruthy()
      expect(CATALOGS.ar[key], key).toBeTruthy()
    }
  })

  it('shows the not-saved line in English for an English reader', () => {
    const copy = makeDashCopy('en', 'western')
    expect(copy.c('dash.system.notSaved', 'fallback')).toBe(CATALOGS.en['dash.system.notSaved'])
  })

  it('shows the not-saved line in Arabic with no Latin letters', () => {
    const copy = makeDashCopy('ar', 'western')
    const text = stripIsolates(copy.c('dash.system.notSaved', 'fallback'))
    expect(text).toBe(CATALOGS.ar['dash.system.notSaved'])
    expect(/[A-Za-z]/.test(text)).toBe(false)
  })

  it('has Arabic option labels with no Latin letters', () => {
    const def = SETTINGS_REGISTRY.get(SETTING)!
    for (const option of def.options ?? []) {
      const label = CATALOGS.ar[def.optionLabelKeys![option]!]!
      expect(/[A-Za-z]/.test(label), label).toBe(false)
    }
  })
})
