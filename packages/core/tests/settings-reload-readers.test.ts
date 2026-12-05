/**
 * SET-006 guard: a reload notice is only honest when something actually reads
 * the setting before React starts.
 *
 * A setting flagged `requiresReload` must be read by the boot code (the script
 * that runs before hydration), and a setting read at boot must be flagged
 * `apply: 'reload'`. Without this, a flag can outlive its reader and the notice
 * becomes noise people learn to ignore, which is worse than no notice.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '../src/settings/registry'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')

/**
 * Files that run before or at first paint: the inline boot script and the
 * component that applies what it decided. A read anywhere else happens after
 * hydration, where a subscription already covers it.
 */
const BOOT_FILES = [
  'apps/web/src/lib/locale-init.ts',
  'apps/web/src/lib/landing-init.ts',
  'apps/web/src/components/LocaleBootstrap.tsx',
]

const bootSource = BOOT_FILES.map((rel) => readFileSync(join(root, rel), 'utf8')).join('\n')

const defs = [...SETTINGS_REGISTRY.values()]

describe('reload flags match reality', () => {
  it('every setting flagged requiresReload is read by the boot code', () => {
    const flagged = defs.filter((d) => d.requiresReload)
    const unread = flagged.filter((d) => !bootSource.includes(d.id))
    expect(unread.map((d) => d.id)).toEqual([])
  })

  it('a requiresReload flag also carries the apply reload mode', () => {
    const wrong = defs.filter((d) => d.requiresReload && d.apply !== 'reload')
    expect(wrong.map((d) => `${d.id}:${d.apply}`)).toEqual([])
  })

  it('a reload setting has a reader at boot, so no flag outlives its reader', () => {
    const reload = defs.filter((d) => d.apply === 'reload')
    const dead = reload.filter((d) => !bootSource.includes(d.id))
    expect(dead.map((d) => d.id)).toEqual([])
  })

  it('the boot code really reads the flagged settings, so the check is not vacuous', () => {
    // language.locale is read at boot and is legitimately live, because the
    // language section re-applies direction on change. That is why the guard
    // asserts the flagged direction, not "any boot read means reload".
    expect(bootSource.includes('language.locale')).toBe(true)
    expect(bootSource.includes('language.direction-override')).toBe(true)
  })

  it('a reload setting that is flagged but never read would fail this guard', () => {
    // The guard is only worth having if a dead flag fails it: this is the shape
    // of the failure, checked without touching the real registry.
    const dead = { id: 'made.up-setting', requiresReload: true }
    expect(bootSource.includes(dead.id)).toBe(false)
  })
})
