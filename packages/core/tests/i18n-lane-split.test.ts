/**
 * The l3 split against the key set it replaced.
 *
 * `l3-designer-settings` held 1,902 keys for twelve unrelated families - settings, diagnostics,
 * shell, designer, dash, permission, notifications, rooms, pagesWs, ambient, updates and focus - so
 * every surface that painted one of them carried all twelve. It is now twelve lanes, one per family,
 * and each surface manifest names only the families its own files paint.
 *
 * A split is only safe if it moves keys and changes none, so this test is the contract the split was
 * written against. The fixture holds the old lane's key set exactly as it stood before the split; the
 * union of the twelve new lanes has to equal it, with no key in two lanes and every key under the
 * family its own lane claims. `i18n-lanes.test.ts` already checks parity and cross-lane uniqueness
 * lane by lane; what it cannot check is the whole the twelve were cut from, because that file is gone.
 *
 * The fixture is committed rather than read out of git history: the file it came from no longer
 * exists on the branch, and `git show` fails in a shallow clone and in CI's checkout of a merge
 * result. Regenerate it only if the old set was genuinely wrong, never to make a later split pass.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'

const HERE = dirname(fileURLToPath(import.meta.url))
const FIXTURE = join(HERE, 'fixtures', 'l3-designer-settings.keys.json')

/**
 * The twelve lanes the old one became, and the key families each holds. A family is the first dotted
 * segment of a key, so `settings.privacy.title` belongs to `l3-settings` and nowhere else.
 */
const SPLIT: Record<string, readonly string[]> = {
  'l3-settings': ['settings'],
  'l3-diagnostics': ['diagnostics'],
  'l3-shell': ['shell'],
  'l3-designer': ['designer'],
  'l3-dash': ['dash', 'dashboard'],
  'l3-permission': ['permission'],
  'l3-notifications': ['notifications', 'notif'],
  'l3-rooms': ['rooms'],
  'l3-pages-ws': ['pagesWs'],
  'l3-ambient': ['ambient'],
  'l3-updates': ['updates'],
  'l3-focus': ['semantic', 'detox', 'maxfocus', 'push', 'streak'],
}

const oldKeys: string[] = JSON.parse(readFileSync(FIXTURE, 'utf8'))

const laneKeys = (lane: string): string[] => Object.keys(LANE_FILES[lane].en)

describe('the l3-designer-settings split', () => {
  it('is the old key set exactly, with nothing dropped and nothing added', () => {
    const union = new Set<string>()
    for (const lane of Object.keys(SPLIT)) {
      for (const key of laneKeys(lane)) union.add(key)
    }
    expect([...union].sort()).toEqual([...oldKeys].sort())
    expect(union.size).toBe(oldKeys.length)
    expect(oldKeys.length).toBe(1902)
  })

  it('puts no key in two lanes', () => {
    const seen = new Map<string, string>()
    const twice: string[] = []
    for (const lane of Object.keys(SPLIT)) {
      for (const key of laneKeys(lane)) {
        const first = seen.get(key)
        if (first) twice.push(`${key} in ${first} and ${lane}`)
        else seen.set(key, lane)
      }
    }
    expect(twice).toEqual([])
  })

  it('keeps every key under the family its lane claims', () => {
    const stray: string[] = []
    for (const [lane, prefixes] of Object.entries(SPLIT)) {
      for (const key of laneKeys(lane)) {
        if (!prefixes.includes(key.split('.')[0])) stray.push(`${key} in ${lane}`)
      }
    }
    expect(stray).toEqual([])
  })

  it('leaves no lane empty, so a family that vanished shows up here and not as a missing word', () => {
    for (const lane of Object.keys(SPLIT)) {
      expect(laneKeys(lane).length, lane).toBeGreaterThan(0)
      expect(Object.keys(LANE_FILES[lane].ar).length, lane).toBe(laneKeys(lane).length)
    }
  })
})
