#!/usr/bin/env node
/**
 * No source file under apps/ may open a DEFERRED transaction (issue #5761, following #5674/#5760).
 *
 * `db.transaction(cb)` is drizzle's deferred begin: it takes a read lock and upgrades on the first
 * write. When another process holds the write lock at that moment, the upgrade fails with SQLITE_BUSY
 * without waiting for `busy_timeout`, so the write and its audit row are lost together. Every site in
 * apps/ that read before it wrote hit exactly that shape.
 *
 * Accepted spellings:
 *   withTransaction(cb)                 - BEGIN IMMEDIATE through packages/db
 *   handle.transaction(cb).immediate()  - better-sqlite3's own immediate begin on a raw handle
 *
 * packages/db is covered by the db lane's own guard (#5760). This one exists because that guard read
 * packages/db/src only, so a fifth site could appear under apps/ and nothing would say so.
 *
 *   node scripts/check-transactions-immediate.mjs          # exit 1 on a finding
 *   node scripts/check-transactions-immediate.mjs --list   # every site, for a reader
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const ROOTS = ['apps']
const SKIP = new Set([
  'node_modules',
  '.next',
  '.next-route-bytes',
  '.next-rb-chunks',
  'dist',
  'out',
  'coverage',
  'archive',
])
const SOURCE = /\.(tsx?|mts)$/
/** A test may open a transaction to build a fixture; it is not the shipped path. */
const TEST = /\.(test|spec)\.(tsx?|mts)$/

const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (SOURCE.test(name) && !TEST.test(name)) files.push(path)
  }
}
for (const r of ROOTS) walk(join(root, r))

/** Index just past the `)` closing the call whose `(` is at `open`, skipping strings and comments. */
function closeOf(text, open) {
  let depth = 0
  for (let i = open; i < text.length; i += 1) {
    const c = text[i]
    if (c === "'" || c === '"' || c === '`') {
      const quote = c
      i += 1
      while (i < text.length && text[i] !== quote) i += text[i] === '\\' ? 2 : 1
      continue
    }
    if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i += 1
      continue
    }
    if (c === '/' && text[i + 1] === '*') {
      i += 2
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1
      i += 1
      continue
    }
    if (c === '(') depth += 1
    else if (c === ')') {
      depth -= 1
      if (depth === 0) return i + 1
    }
  }
  return -1
}

const findings = []
const accepted = []
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  if (!text.includes('.transaction(')) continue
  for (const m of text.matchAll(/\.transaction\s*\(/g)) {
    const open = m.index + m[0].length - 1
    const end = closeOf(text, open)
    const after = end === -1 ? '' : text.slice(end, end + 40)
    const line = text.slice(0, m.index).split('\n').length
    const rel = relative(root, file).split(sep).join('/')
    const firstArg = text.slice(open + 1, open + 60).replace(/^\s+/, '')
    /** Only a callback transaction is a SQLite transaction; `idb` takes a store name and a mode. */
    if (!/^(\(|function)/.test(firstArg)) continue
    if (/^\s*\.immediate\s*\(/.test(after))
      accepted.push(`${rel}:${line} .transaction(...).immediate()`)
    else findings.push({ file: rel, line })
  }
}

if (process.argv.includes('--list')) {
  for (const a of accepted) console.log(`ok   ${a}`)
  for (const f of findings)
    console.log(`FAIL ${f.file}:${f.line} .transaction(...) not followed by .immediate()`)
  console.log(`transactions: ${accepted.length} immediate site(s), ${findings.length} deferred`)
  process.exit(0)
}
for (const f of findings) {
  console.log(
    `${f.file}:${f.line}: .transaction(...) opens DEFERRED - use withTransaction(cb) from @learning-hub/db/transaction, or .transaction(cb).immediate() on a raw handle (issue #5761)`,
  )
}
console.log(
  `transactions: ${files.length} file(s) read, ${accepted.length} immediate site(s), ${findings.length} deferred`,
)
process.exit(findings.length ? 1 : 0)
