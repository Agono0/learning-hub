/**
 * Regenerate the inline-copy inventory from the tree (#5669).
 *
 * `apps/web/src/components/diagnostics/inline-copy.ts` holds a committed measurement: for every
 * `.tsx` file under `apps/web/app` and `apps/web/src`, how many copy-looking strings the scanner in
 * that same module finds. The inventory test holds the two to each other in both directions, so a
 * conflict in that file is never a hand edit - it is this command.
 *
 *   node scripts/gen-inline-copy-inventory.ts           rewrite the inventory
 *   node scripts/gen-inline-copy-inventory.ts --check   exit 1 when the tree and the file disagree
 *
 * The scan is the module's own: `inlineCopyInSource` and `looksLikeCopy` are imported, not copied, so
 * there is exactly one definition of "looks like copy" in the tree.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  INLINE_COPY_SOURCES,
  inlineCopyInSource,
} from '../apps/web/src/components/diagnostics/inline-copy'

const WEB = join(import.meta.dirname, '..', 'apps/web')
const ROOTS = ['app', 'src']
const TARGET = join(WEB, 'src/components/diagnostics/inline-copy.ts')
const OPEN = 'export const INLINE_COPY_SOURCES: readonly InlineCopySource[] = ['

function scan(): { path: string; count: number }[] {
  const found: { path: string; count: number }[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx')) {
        const count = inlineCopyInSource(readFileSync(full, 'utf8')).length
        if (count > 0) found.push({ path: relative(WEB, full), count })
      }
    }
  }
  for (const root of ROOTS) walk(join(WEB, root))
  return found.sort((a, b) => a.path.localeCompare(b.path))
}

const rows = scan()
const check = process.argv.includes('--check')

if (check) {
  const committed = [...INLINE_COPY_SOURCES].map((r) => ({ path: r.path, count: r.count }))
  const same = JSON.stringify(committed) === JSON.stringify(rows)
  if (!same) {
    const missing = rows.filter(
      (r) => !committed.some((c) => c.path === r.path && c.count === r.count),
    )
    const extra = committed.filter(
      (c) => !rows.some((r) => r.path === c.path && r.count === c.count),
    )
    console.error(
      `inline-copy inventory is stale: ${missing.length} to add, ${extra.length} to drop`,
    )
    for (const r of missing) console.error(`  + ${r.path} ${r.count}`)
    for (const r of extra) console.error(`  - ${r.path} ${r.count}`)
    process.exit(1)
  }
  console.log(`inline-copy inventory matches the tree: ${rows.length} files`)
} else {
  const source = readFileSync(TARGET, 'utf8')
  const start = source.indexOf(OPEN)
  if (start === -1) throw new Error(`${TARGET}: inventory array not found`)
  const end = source.indexOf('\n]', start)
  if (end === -1) throw new Error(`${TARGET}: inventory array end not found`)
  const body = rows.map((r) => `  { path: '${r.path}', count: ${r.count} },`).join('\n')
  writeFileSync(TARGET, source.slice(0, start + OPEN.length) + '\n' + body + source.slice(end))
  console.log(`wrote ${rows.length} rows to ${relative(process.cwd(), TARGET)}`)
}
