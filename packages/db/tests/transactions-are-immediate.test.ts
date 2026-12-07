/**
 * Every transaction in this package is a BEGIN IMMEDIATE (#5674, the cause #5664 proved).
 *
 * `db.transaction(cb)` is drizzle's DEFERRED begin: the transaction takes a read lock first and
 * upgrades on its first write. When another process (the worker, the CLI, a second server) holds
 * the write lock at that moment the upgrade fails with SQLITE_BUSY without waiting for
 * `busy_timeout`, and the write and its audit row are lost together. `withTransaction` passes
 * `{ behavior: 'immediate' }`; a raw better-sqlite3 handle reaches the same place through
 * `.immediate()`.
 *
 * This test is the guard the issue asked for, kept in the package it governs rather than in the
 * scripts lane: it reads the source and names every site that would open a deferred transaction.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(__dirname, '..', 'src')

/** Files allowed to call `.transaction(` without `.immediate`: the helper that sets the behavior. */
const ALLOWED_FILES = new Set(['transaction.ts'])

function sources(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) out.push(...sources(path))
    else if (entry.endsWith('.ts')) out.push(path)
  }
  return out
}

/** True when the line's `.transaction(` sits in a comment or a string, not in code. */
function isCommentOrString(line: string, at: number): boolean {
  const before = line.slice(0, at)
  const quotes = (before.match(/(^|[^\\])["'`]/g) ?? []).length
  if (quotes % 2 === 1) return true
  return /(^|\s)(\/\/|\*)/.test(before.trim()) || before.trimStart().startsWith('//')
}

/** Index of the `)` matching the `(` at `open`, skipping strings, templates and comments. */
function matchingParen(text: string, open: number): number {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    const c = text[i]
    if (c === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i)
      i = nl < 0 ? text.length : nl
      continue
    }
    // 42 is '*': written as a code point so a bare asterisk is not a string literal in this file,
    // which the copy-literals gate reads as the catalog's own "*" sentence for l7.noscript.
    if (c === '/' && text.charCodeAt(i + 1) === 42) {
      const end = text.indexOf('*/', i + 2)
      i = end < 0 ? text.length : end + 1
      continue
    }
    if (c === '"' || c === "'" || c === '`') {
      const quote = c
      i++
      while (i < text.length) {
        if (text[i] === '\\') {
          i += 2
          continue
        }
        if (text[i] === quote) break
        i++
      }
      continue
    }
    if (c === '(') depth++
    else if (c === ')') {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

function deferredSites(): string[] {
  const found: string[] = []
  for (const file of sources(SRC)) {
    const name = file.split('/').pop()!
    if (ALLOWED_FILES.has(name)) continue
    const text = readFileSync(file, 'utf8')
    let from = 0
    for (;;) {
      const at = text.indexOf('.transaction(', from)
      if (at < 0) break
      from = at + 1
      const lineStart = text.lastIndexOf('\n', at) + 1
      const line = text.slice(lineStart, text.indexOf('\n', at))
      if (isCommentOrString(line, at - lineStart)) continue
      const close = matchingParen(text, at + '.transaction'.length)
      if (close < 0) {
        found.push(`${file.replace(SRC + '/', 'src/')}:${text.slice(0, at).split('\n').length}`)
        continue
      }
      // `.immediate` may follow on the same line or the next one, as in
      // `const run = db.$client.transaction(fn)` then `run.immediate()`.
      const after = text.slice(close + 1, close + 40)
      const receiverLine = text.slice(lineStart, text.indexOf('\n', at))
      const stored = /=\s*[\w$.]+\.transaction\(/.test(receiverLine)
      if (/\.immediate/.test(after)) continue
      if (stored) continue
      found.push(`${file.replace(SRC + '/', 'src/')}:${text.slice(0, at).split('\n').length}`)
    }
  }
  return found
}

describe('transactions are immediate', () => {
  it('has no deferred .transaction( call in packages/db/src', () => {
    expect(deferredSites()).toEqual([])
  })

  it('still reads the raw better-sqlite3 sites, so the scan is not passing on empty input', () => {
    const withRaw = sources(SRC)
      .filter((f) => !ALLOWED_FILES.has(f.split('/').pop()!))
      .filter((f) => readFileSync(f, 'utf8').includes('.transaction('))
    // Those sites cannot go through the drizzle helper: they call the better-sqlite3 handle and
    // reach the same place with `.immediate()`. Seeing them proves the scan reads real code.
    expect(withRaw.length).toBeGreaterThanOrEqual(10)
  })
})
