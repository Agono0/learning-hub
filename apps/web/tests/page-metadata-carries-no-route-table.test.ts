/**
 * A page that only wants a description must not pull the route-title table (#4873).
 *
 * `pageMetadata()` returns `{}` or `{ description }` and reads nothing, but it used to live in
 * `src/lib/route-titles.ts`, so every page that imported it took the whole route-to-key table into
 * its eager graph: 12.6 KB of the page's first load for a title the client leaf already writes.
 * Moving the function into its own module fixed that once. This test keeps it fixed, because the
 * cheap way to add a helper to `pageMetadata` is to import the table back into it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const APP_DIR = join(WEB, 'app')
const PAGE_METADATA = join(WEB, 'src', 'lib', 'page-metadata.ts')

function pageFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...pageFiles(full))
    else if (name === 'page.tsx') out.push(full)
  }
  return out.sort()
}

describe('pageMetadata carries no route table', () => {
  it('does not import route-titles', () => {
    const src = readFileSync(PAGE_METADATA, 'utf8')
    const imports = [...src.matchAll(/^import[\s\S]*?from\s+'([^']+)'/gm)].map((m) => m[1])
    expect(imports.filter((spec) => spec.includes('route-titles'))).toEqual([])
  })

  it('is imported by the pages that use it, not the table', () => {
    const offenders = pageFiles(APP_DIR)
      .filter((file) => readFileSync(file, 'utf8').includes('pageMetadata('))
      .filter((file) => readFileSync(file, 'utf8').includes("from '@/lib/route-titles'"))
      .map((file) => relative(APP_DIR, file).split(sep).join('/'))
    expect(offenders).toEqual([])
  })
})
