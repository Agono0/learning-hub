/**
 * The discovery and local sync settings section (spec 26, LSYN-021 to LSYN-028).
 *
 * Two things are worth a test here. First, that the section really renders all
 * eight registry entries, because the whole point of the slice is that the ids
 * declared in `local-sync-defaults.ts` stop being registry entries nobody can
 * reach. Second, that `/settings` mounts the section and the jump index points
 * at it: a section file that no page imports is exactly the failure this
 * replaces.
 *
 * The stored switches are read through the settings store, which renders the
 * registry default on the server, so this renders the defaults: scanning on,
 * advertising off, stealth off, a 2 GB budget, attachments on demand.
 */
import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LOCAL_SYNC_SETTING_DEFS } from '@learning-hub/core/settings/local-sync-defaults'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { createTranslator } from '@learning-hub/core/i18n'
import { DiscoverySyncSection } from '../app/settings/sections/DiscoverySyncSection'
const en = createTranslator('en').t

const html = renderToStaticMarkup(React.createElement(DiscoverySyncSection))

describe('discovery and sync settings section', () => {
  it('renders every registry entry this lane declares', () => {
    expect(LOCAL_SYNC_SETTING_DEFS).toHaveLength(8)
    const { t } = createTranslator('en')
    for (const def of LOCAL_SYNC_SETTING_DEFS) {
      expect(SETTINGS_REGISTRY.get(def.id), `${def.id} must be registered`).toBeTruthy()
      expect(html, `${def.id} must be on the page`).toContain(t(def.labelKey))
    }
    expect(html).toContain('Nearby devices and local sync')
  })

  it('says what the device actually does, not just what is stored', () => {
    // Defaults: scanning on, advertising off.
    expect(html).toContain('Scanning for nearby devices now.')
    expect(html).toContain('Hidden: no other device can find this one right now.')
    expect(html).not.toContain(en('settings.discovery.effective.stealthNote'))
  })

  it('shows the budget it will use, and the device scope note', () => {
    expect(html).toContain('About 2 GB')
    expect(html).toContain(en('settings.discoverySync.deviceNote'))
  })

  it('is mounted by the settings page, and reachable from the jump index', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'app', 'settings', 'page.tsx'), 'utf8')
    expect(page).toContain("from './sections/DiscoverySyncSection'")
    expect(page).toContain('<DiscoverySyncSection />')
    expect(page).toContain("id: 'settings-discovery-sync'")
  })
})
