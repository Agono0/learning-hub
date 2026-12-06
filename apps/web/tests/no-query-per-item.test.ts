/**
 * A query inside a loop is an N+1: the handler's cost grows with the number of items
 * the person brought. These are the server paths that must read or write a set in one
 * statement. The one allowed probe is a name-collision search, which cannot be batched.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOTS = [
  new URL('../src/server', import.meta.url).pathname,
  new URL('../../server/src', import.meta.url).pathname,
  new URL('../../../packages/db/src', import.meta.url).pathname,
]

/** Allowed: probes a candidate name until one is free; each round depends on the last. */
const ALLOWED = new Set(['src/server/handlers/import/route.ts'])

function sources(dir: string, found: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) sources(full, found)
    else if (entry.endsWith('.ts') && !entry.endsWith('.test.ts')) found.push(full)
  }
  return found
}

/** Text of every loop body, with string literals and comments blanked. */
function loopBodies(src: string): string[] {
  const blanked = src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/`(?:\\.|[^`])*`/g, '""')
    .replace(/'(?:\\.|[^'])*'/g, '""')
    .replace(/"(?:\\.|[^"])*"/g, '""')
  const bodies: string[] = []
  // A per-item query hides just as easily in `rows.map(async …)` as in a for loop.
  for (const m of blanked.matchAll(/\.(?:map|forEach|flatMap)\(\s*async\s*\(/g)) {
    const open = blanked.indexOf('{', m.index)
    if (open < 0) continue
    let depth = 0
    let end = open
    for (; end < blanked.length; end++) {
      if (blanked[end] === '{') depth++
      else if (blanked[end] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    bodies.push(blanked.slice(open, end + 1))
  }
  const pattern = /for\s*\(/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(blanked))) {
    // A braceless body (`for (const x of xs) out[x] = 1`) has no `{` of its own, and
    // searching forward for one lands in the next block, which makes the rest of the
    // function read as the loop body. Take the statement's own line instead.
    let head = match.index
    let paren = 0
    for (; head < blanked.length; head++) {
      if (blanked[head] === '(') paren++
      else if (blanked[head] === ')') {
        paren--
        if (paren === 0) break
      }
    }
    let first = head + 1
    while (first < blanked.length && /\s/.test(blanked[first]!)) first++
    if (blanked[first] !== '{') {
      const stop = blanked.indexOf('\n', first)
      bodies.push(blanked.slice(first, stop < 0 ? blanked.length : stop))
      continue
    }
    const open = blanked.indexOf('{', match.index)
    if (open < 0) continue
    let depth = 0
    let end = open
    for (; end < blanked.length; end++) {
      if (blanked[end] === '{') depth++
      else if (blanked[end] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    bodies.push(blanked.slice(open, end + 1))
  }
  return bodies
}

describe('no handler queries the database per item', () => {
  it('reads and writes sets in one statement', () => {
    const offenders: string[] = []
    for (const root of ROOTS) {
      for (const file of sources(root)) {
        const rel = file.slice(file.indexOf('/src/') + 1)
        if (ALLOWED.has(rel)) continue
        for (const body of loopBodies(readFileSync(file, 'utf8'))) {
          if (/await\s+(?:db|tx)\b/.test(body)) offenders.push(rel)
        }
      }
    }
    expect(offenders).toEqual([])
  })
})
