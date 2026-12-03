/**
 * OTA safety invariants (updates must never force a reinstall or lose user data).
 *
 * The webview origin is scheme + host + port. The native database lives in OPFS, which
 * is keyed to that origin, so a config change that moves the origin would make every
 * user's data unreachable after an update even though nothing was deleted. These are
 * the settings that keep an update a file swap inside one origin.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const root = new URL('../../native/src-tauri/', import.meta.url)
const read = (rel: string) => readFileSync(new URL(rel, root), 'utf8')
const config = JSON.parse(read('tauri.conf.json')) as {
  bundle: {
    createUpdaterArtifacts: boolean
    targets: string[]
    windows: { nsis: { installMode: string } }
  }
  plugins: {
    updater: { pubkey: string; endpoints: string[]; windows: { installMode: string } }
  }
  app: { windows: { useHttpsScheme: boolean }[]; security: { csp: string | null } }
}

describe('native OTA configuration', () => {
  it('keeps the webview origin fixed, because OPFS storage is keyed to it', () => {
    // Flipping this moves the origin from http://tauri.localhost to https://tauri.localhost
    // and every existing database becomes invisible. It must not change in place.
    expect(config.app.windows[0]!.useHttpsScheme).toBe(false)
  })

  it('ships updater artifacts and an update that does not need elevation', () => {
    expect(config.bundle.createUpdaterArtifacts).toBe(true)
    expect(config.bundle.targets).toContain('nsis')
    // currentUser install + passive updater: an update replaces files in the user's own
    // profile. An elevated or interactive installer is the "force a reinstall" failure.
    expect(config.bundle.windows.nsis.installMode).toBe('currentUser')
    expect(config.plugins.updater.windows.installMode).toBe('passive')
  })

  it('only trusts signed manifests over https', () => {
    expect(config.plugins.updater.pubkey.length).toBeGreaterThan(40)
    expect(config.plugins.updater.endpoints.length).toBeGreaterThan(0)
    for (const endpoint of config.plugins.updater.endpoints) {
      expect(endpoint.startsWith('https://')).toBe(true)
    }
  })

  it('serves slot files on the standard tauri scheme so a promotion cannot change the origin', () => {
    const lib = read('src/lib.rs')
    expect(lib).toMatch(/register_uri_scheme_protocol\("tauri"/)
  })

  it('the updater never names the user database', () => {
    // The slots live under <app_data_dir>/updates; the database is OPFS, outside them.
    // A path to it in the updater would mean an update could move or replace user data.
    // Tests are stripped first: the OTA safety tests seed a stand-in database on purpose.
    const shipped = read('src/update.rs').split('#[cfg(test)]')[0]!
    expect(shipped).not.toContain('learning-hub.db')
    expect(shipped).toMatch(/app_data_dir\(\)[\s\S]{0,120}updates/)
  })
})
