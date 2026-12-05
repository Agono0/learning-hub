import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The private-vault barrel does `export *` from every module. When two modules export one name,
 * TypeScript drops it from the star and a test or caller can silently get the other module's
 * value: TOMBSTONE_DAYS was 90 in the sync modules and 365 in secure-delete, and the barrel handed
 * every importer the 90. A name two modules share must be pinned in index.ts by an explicit
 * re-export, so the choice is written down.
 */
const dir = join(__dirname, '../src/private-vault')
const EXPORT =
  /^export\s+(?:declare\s+)?(?:const|let|function|async function|class|enum|type|interface)\s+([A-Za-z_$][\w$]*)/gm

describe('private-vault barrel', () => {
  it('pins every name that more than one module exports', () => {
    const index = readFileSync(join(dir, 'index.ts'), 'utf8')
    const starred = new Set(
      [...index.matchAll(/^export \* from '\.\/([\w-]+)'/gm)].map((m) => `${m[1]}.ts`),
    )
    const owners = new Map<string, string[]>()
    for (const file of readdirSync(dir)) {
      if (!starred.has(file)) continue
      const source = readFileSync(join(dir, file), 'utf8')
      for (const match of source.matchAll(EXPORT)) {
        owners.set(match[1], [...(owners.get(match[1]) ?? []), file])
      }
    }
    const shared = [...owners].filter(([, files]) => new Set(files).size > 1).map(([name]) => name)
    const pinned = (name: string) =>
      new RegExp(`^export\\s+(?:type\\s+)?\\{[^}]*\\b${name}\\b[^}]*\\}\\s+from`, 'm').test(index)
    expect(shared.filter((name) => !pinned(name))).toEqual([])
  })
})
