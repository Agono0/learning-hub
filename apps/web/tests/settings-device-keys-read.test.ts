/**
 * A settings control that persists a value nothing reads is a control that lies.
 *
 * The wiring ratchet checks the registry: every field rendered, written and read.
 * It cannot see the device-local keys, which live in localStorage rather than in
 * the settings columns, so a section can write `calendar.date-format` forever and
 * no behaviour has to consume it. This test walks the settings surface, collects
 * every key it writes, and requires a reader outside that surface.
 *
 * "Read" means the literal key appears in production code outside
 * `app/settings/**` and `src/components/settings/**`. That deliberately does not
 * count a registry definition as a reader: declaring a key is not consuming it.
 *
 * The baseline is shrink-only. Each entry names why the key has no reader today
 * and what would remove it. Fixing a key without deleting its entry fails, so
 * the list cannot quietly grow back.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = resolve(WEB, '../..')

const SURFACE = [
  join(WEB, 'app/settings/page.tsx'),
  ...readdirSync(join(WEB, 'app/settings/sections'))
    .filter((f: string) => f.endsWith('.tsx'))
    .map((f: string) => join(WEB, 'app/settings/sections', f)),
  ...readdirSync(join(WEB, 'src/components/settings'))
    .filter((f: string) => f.endsWith('.tsx'))
    .map((f: string) => join(WEB, 'src/components/settings', f)),
]

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(p)
  }
  return out
}

const production = [
  ...walk(join(WEB, 'app')),
  ...walk(join(WEB, 'src')),
  ...walk(join(REPO, 'packages/core/src')),
].filter(
  (p) =>
    !p.startsWith(join(WEB, 'app/settings')) &&
    !p.startsWith(join(WEB, 'src/components/settings')) &&
    // The registry declares keys; declaring is not consuming. Counting these as
    // readers would make every key look used and the whole check vacuous.
    !p.startsWith(join(REPO, 'packages/core/src/settings')),
)

const sources = production.map((p) => ({ path: p, text: readFileSync(p, 'utf8') }))

/** Keys the settings surface writes, with the file that writes them. */
function writtenKeys(): Map<string, string> {
  const keys = new Map<string, string>()
  for (const file of SURFACE) {
    const text = readFileSync(file, 'utf8')
    for (const m of text.matchAll(/writeStoredSetting\(\s*['"]([^'"]+)['"]/g)) {
      keys.set(m[1], relative(WEB, file))
    }
    for (const m of text.matchAll(/useStoredSetting<[^>]*>\(\s*['"]([^'"]+)['"]/g)) {
      if (!keys.has(m[1])) keys.set(m[1], relative(WEB, file))
    }
  }
  return keys
}

const readersOf = (key: string) =>
  sources
    .filter((s) => s.text.includes(`'${key}'`) || s.text.includes(`"${key}"`))
    .map((s) => relative(REPO, s.path))

describe('settings device-local keys', () => {
  const keys = writtenKeys()

  it('finds the surface', () => {
    expect(SURFACE.length).toBeGreaterThan(10)
    expect(keys.size).toBeGreaterThan(20)
  })

  it('counts a key that production reads as read', () => {
    // Negative control: `calendar.timezone` is consumed by the planner and the
    // coverage card. If this ever reports no reader, the scan is broken rather
    // than the setting, and the list below would be wrong in the safe-looking
    // direction.
    expect(readersOf('calendar.timezone').length).toBeGreaterThan(0)
  })

  it('has a reader for every key the surface writes, apart from the baseline', () => {
    const baseline = JSON.parse(
      readFileSync(join(REPO, 'scripts/settings-device-key-baseline.json'), 'utf8'),
    ) as Record<string, string>
    const orphans = [...keys.keys()].filter((k) => readersOf(k).length === 0)
    expect(orphans.filter((k) => !(k in baseline))).toEqual([])
    // The list also inventories device keys the settings surface never writes: the reading
    // surface's nine (slice S15, READ-5) are written and read by the surface itself, and are listed
    // here so they are named, exportable and resettable, not because nothing consumes them. An entry
    // for a key nothing reads and nothing writes would be a dead key this file must not hide, and an
    // entry for a settings key that does have a reader is the entry the shrink-only rule wants gone.
    const notOrphans = Object.keys(baseline).filter((k) => !orphans.includes(k))
    expect(notOrphans.filter((k) => readersOf(k).length === 0)).toEqual([])
    expect(notOrphans.filter((k) => keys.has(k))).toEqual([])
  })

  it('gives every baseline entry a reason', () => {
    const baseline = JSON.parse(
      readFileSync(join(REPO, 'scripts/settings-device-key-baseline.json'), 'utf8'),
    ) as Record<string, string>
    for (const [key, reason] of Object.entries(baseline)) {
      expect(reason.length, `${key} needs a reason naming what would remove it`).toBeGreaterThan(40)
    }
  })
})
