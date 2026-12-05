import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Pairs, discovery and publish-to-web tables are device local. A pair row holds an opaque
 * key_ref, a discovery row is a nearby sighting and a published-page token is a share
 * credential: none may travel in a sync bundle or a backup, and a restore must not
 * overwrite them. Both lists are read from source so a rename fails here.
 */
const here = dirname(fileURLToPath(import.meta.url))
const DB = resolve(here, '../../../packages/db/src')
const TABLES = [
  'trusted_peers',
  'paired_devices',
  'discovered_peers',
  'peer_identity',
  'published_pages',
  'published_page_tokens',
  'page_reports',
]

function setLiteral(file: string, opener: string): Set<string> {
  const text = readFileSync(resolve(DB, file), 'utf8')
  const start = text.indexOf(opener)
  expect(start).toBeGreaterThan(-1)
  const block = text.slice(start, text.indexOf('])', start))
  return new Set([...block.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]))
}

describe('pairs, discovery and publish tables stay device local', () => {
  it('are in the sync SKIP_TABLES', () => {
    const skip = setLiteral('sync.ts', 'const SKIP_TABLES = new Set([')
    expect(TABLES.filter((t) => !skip.has(t))).toEqual([])
  })

  it('are in the backup DEVICE_LOCAL_TABLES', () => {
    const local = setLiteral(
      'backup.ts',
      'export const DEVICE_LOCAL_TABLES: ReadonlySet<string> = new Set([',
    )
    expect(TABLES.filter((t) => !local.has(t))).toEqual([])
  })
})
