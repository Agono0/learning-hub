/**
 * The dashboard systems registry is the one list the page, the switch and the settings choice all
 * read (Dashboard customization, part 2).
 *
 * These pin the contract the rest of the lane depends on: the four ids are the same ids the
 * `dashboard.system` setting accepts, every system has its label, blurb, control and rule in both
 * English and Arabic, and an unknown or missing stored id falls back to the default system rather
 * than an empty dashboard.
 *
 * Not run locally: the dispatched CI unit job is the first execution of this file.
 */
import { describe, expect, it } from 'vitest'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l3-designer-settings.ar'
import { DASHBOARD_SETTING_DEFS } from '../../../packages/core/src/settings/dashboard-defaults'
import {
  arrangementDocId,
  DASHBOARD_SYSTEMS,
  DEFAULT_SYSTEM_ID,
  isSystemId,
  SYSTEM_DOC_PREFIX,
  systemById,
} from '../src/components/dashboard/systems/registry'
import { SYSTEM_COPY_KEYS } from '../src/components/dashboard/systems/copy'

const ARABIC_SCRIPT = /[؀-ۿ]/

describe('dashboard systems registry', () => {
  it('lists the four ways of seeing today in a fixed order, choose first', () => {
    expect(DASHBOARD_SYSTEMS.map((s) => s.id)).toEqual(['choose', 'rail', 'deck', 'grid'])
  })

  it('gives every system a unique id', () => {
    const ids = DASHBOARD_SYSTEMS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('defaults to choose', () => {
    expect(DEFAULT_SYSTEM_ID).toBe('choose')
  })

  it('resolves a known id to its system and falls back to choose for anything else', () => {
    expect(systemById('rail').id).toBe('rail')
    expect(systemById('grid').id).toBe('grid')
    expect(systemById('nope').id).toBe('choose')
    expect(systemById('').id).toBe('choose')
    expect(systemById(null).id).toBe('choose')
    expect(systemById(undefined).id).toBe('choose')
  })

  it('accepts only registered ids as a system id', () => {
    for (const s of DASHBOARD_SYSTEMS) expect(isSystemId(s.id)).toBe(true)
    expect(isSystemId('')).toBe(false)
    expect(isSystemId('Rail')).toBe(false)
    expect(isSystemId('list')).toBe(false)
  })

  it('names each system arrangement document with the system prefix', () => {
    expect(SYSTEM_DOC_PREFIX).toBe('dashboard-')
    expect(arrangementDocId('rail')).toBe('dashboard-rail')
    expect(arrangementDocId('grid')).toBe('dashboard-grid')
  })

  it('has the same ids as the dashboard.system setting, with the same default', () => {
    const setting = DASHBOARD_SETTING_DEFS.find((d) => d.id === 'dashboard.system')
    expect(setting).toBeDefined()
    expect(setting?.options).toEqual(DASHBOARD_SYSTEMS.map((s) => s.id))
    expect(setting?.default).toBe(DEFAULT_SYSTEM_ID)
  })

  it('has a copy table entry for every system, and no entry for an unknown one', () => {
    expect(Object.keys(SYSTEM_COPY_KEYS).sort()).toEqual(DASHBOARD_SYSTEMS.map((s) => s.id).sort())
  })

  it('has English and Arabic copy for every label, blurb, control and rule', () => {
    for (const s of DASHBOARD_SYSTEMS) {
      const keys = SYSTEM_COPY_KEYS[s.id]
      expect(keys, `copy keys for ${s.id}`).toBeDefined()
      for (const key of Object.values(keys!)) {
        expect(en[key], `en copy for ${key}`).toBeTruthy()
        expect(ar[key], `ar copy for ${key}`).toBeTruthy()
        expect(ARABIC_SCRIPT.test(ar[key]!), `ar copy for ${key} is Arabic script`).toBe(true)
      }
    }
  })
})
