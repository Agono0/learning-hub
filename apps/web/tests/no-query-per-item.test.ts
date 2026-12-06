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

/**
 * The body a loop or a `map(async …)` callback owns. A braced block is the body; a brace-less
 * `for (…) x = y` owns the single statement that follows its header and nothing else. Taking
 * "the next `{`" instead let a one-line `for` claim the block after it, which flagged
 * `handlers/arena/route.ts` for a query it never ran inside a loop.
 */
function bodyAt(blanked: string, from: number): string | null {
  let i: number
  if (blanked.startsWith('for', from)) {
    // Walk the header's own parentheses first: a default object in a `for (…)` header is not the
    // body, and neither is a call inside it.
    const openParen = blanked.indexOf('(', from)
    if (openParen < 0) return null
    let depth = 0
    i = openParen
    for (; i < blanked.length; i++) {
      if (blanked[i] === '(') depth++
      else if (blanked[i] === ')') {
        depth--
        if (depth === 0) break
      }
    }
    i++
  } else {
    i = blanked.indexOf('{', from)
    if (i < 0) return null
  }
  while (i < blanked.length && /\s/.test(blanked[i])) i++
  if (blanked[i] === '{') {
    let depth = 0
    let end = i
    for (; end < blanked.length; end++) {
      if (blanked[end] === '{') depth++
      else if (blanked[end] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    return blanked.slice(i, end + 1)
  }
  // A brace-less body is one statement. It ends at a `;` outside any brackets, at the `}` that
  // closes the enclosing block, or at a newline that starts a new statement - which is what stops
  // `for (…) x = y` from swallowing the block printed under it. A newline that only continues the
  // expression (a leading operator) or arrives before the body has started does not end it, so
  // `for (…)` on one line and its statement on the next is still one body.
  let depth = 0
  let end = i
  let sawText = false
  for (; end < blanked.length; end++) {
    const char = blanked[end]
    if (char === '(' || char === '[' || char === '{') {
      depth++
      sawText = true
      continue
    }
    if (char === ')' || char === ']' || char === '}') {
      if (depth === 0) break
      depth--
      continue
    }
    if (char === ';' && depth === 0) break
    if (char === '\n' && depth === 0 && sawText) {
      const next = blanked.slice(end + 1).match(/^\s*(\S)?/)?.[1] ?? ''
      if (!/[.,)\]}+\-*/%&|=?:<>]/.test(next)) break
      continue
    }
    if (!/\s/.test(char)) sawText = true
  }
  return blanked.slice(i, end + 1)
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
    const body = bodyAt(blanked, m.index ?? 0)
    if (body) bodies.push(body)
  }
  const pattern = /for\s*\(/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(blanked))) {
    const body = bodyAt(blanked, match.index)
    if (body) bodies.push(body)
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
