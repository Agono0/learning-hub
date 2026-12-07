/**
 * Every capability a handler asks for is in the catalog (#2736).
 *
 * `requirePrincipal(req, { capability: 'backup.restore' })` names a string that nothing validated:
 * the catalog in `packages/core/src/workspace/capabilities.ts` is meant to be the one place a
 * capability is declared, and 22 of the 45 ids the handlers ask for were absent from it. A route
 * that asks for an undeclared id is answerable only through the owner's wildcard, so the roles
 * screen never shows the power, no role holds it, and nothing failed when a new one was invented at
 * a call site.
 *
 * This walks the handlers and fails with the id and the file that asks for it. Adding the id to the
 * catalog is the fix; the test is the thing that makes the next one arrive declared.
 *
 * One direction only. The reverse - every catalog id asked for by a handler - is not a defect:
 * capabilities are also named by the built-in role sets, by the console panel table and by
 * `SCOPE_CAPABILITIES`, so an id nothing passes to `requirePrincipal` is normal.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CAPABILITIES } from '@learning-hub/core/workspace'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const webSrc = join(here, '..', 'src')
const handlerDir = join(webSrc, 'server', 'handlers')

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) sources(full, out)
    else if (name.endsWith('.ts')) out.push(full)
  }
  return out
}

const asked = new Map<string, string[]>()
for (const file of sources(handlerDir)) {
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(/capability:\s*'([^']+)'/g)) {
    const id = match[1] as string
    const where = relative(webSrc, file).split(sep).join('/')
    const files = asked.get(id) ?? []
    if (!files.includes(where)) files.push(where)
    asked.set(id, files)
  }
}

const declared = new Set(CAPABILITIES.map((capability) => capability.id))

describe('the capability catalog is the source the handlers read from', () => {
  it('finds the call sites it is meant to check', () => {
    // A guard on the guard: a scan that stopped matching would otherwise pass with nothing in it.
    expect(asked.size).toBeGreaterThan(40)
    expect(declared.size).toBeGreaterThan(30)
  })

  it('declares every id a handler asks for', () => {
    const missing = [...asked.entries()]
      .filter(([id]) => !declared.has(id))
      .map(([id, files]) => `${id} - asked by ${files.join(', ')}`)
      .sort()
    expect(missing).toEqual([])
  })
})
