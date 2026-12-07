#!/usr/bin/env node
/**
 * Classify every page in docs/product-spec by what it can prove.
 *
 * A page earns `done` only when three things hold: it cites an implementation path under apps/ or
 * packages/, that path exists, something in the tree reaches it, and a test file whose own name
 * names the module imports it. Anything weaker is `unproven`, `unwired` or `absent`; a page that
 * names nothing checkable is `unspecified` and is not counted as unfinished.
 *
 * This is the census `docs/product-spec/00-remaining-work.md` was built from, ported from the
 * Python it shipped as (`scripts/spec-status-census.py`). The repo keeps one language for its
 * tooling - `check:stray-python` exists because one-off Python kept reaching main - and the census
 * is the one tool that was worth keeping, so it moved rather than earning an exception. The port is
 * line for line: run both on the same tree and the JSON is identical, which is how it was checked.
 *
 * Usage: node scripts/spec-status-census.mjs [--details out.json]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SPEC = join(ROOT, 'docs', 'product-spec')
const IMPL =
  /((?:apps\/(?:web|desktop|mobile)|packages\/[A-Za-z0-9_-]+)\/[A-Za-z0-9_./[\]@-]+?\.(?:tsx|jsx|ts|js))/g
const TEST = /([A-Za-z0-9_./[\]@-]+\.(?:test|spec)\.(?:tsx|ts|jsx|js))/g
const ENTRY = /^apps\/web\/app\/.*\/(page|layout|route|template|error|not-found|loading)\.(tsx|ts)$/
const IMPORT = /from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]/g
const EXT = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx']

/** Every path in the tree, repo-relative with `/` separators, skipping node_modules and .git. */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue
      walk(path, out)
    } else out.push(relative(ROOT, path).split(sep).join('/'))
  }
  return out
}

const rel = walk(ROOT)
const relset = new Set(rel)

const reach = new Set()
/** module path -> list of test files that import it */
const testImports = new Map()
const all = (text, re) => [...text.matchAll(re)].map((m) => m[1] ?? m[2]).filter(Boolean)

for (const r of rel) {
  if (!/\.(ts|tsx)$/.test(r) || r.startsWith('docs/')) continue
  let text
  try {
    text = readFileSync(join(ROOT, r), 'utf8')
  } catch {
    continue
  }
  const isSpec = r.includes('.test.') || r.includes('.spec.')
  for (const s of all(text, IMPORT)) {
    const targets = []
    if (s.startsWith('.')) {
      const base = normalize(join(dirname(r), s))
      for (const e of EXT) {
        if (relset.has(base + e)) {
          targets.push(base + e)
          break
        }
      }
    } else targets.push(s)
    for (const cand of targets) {
      reach.add(cand)
      if (isSpec) testImports.set(cand, [...(testImports.get(cand) ?? []), r])
    }
  }
}

/** POSIX normalise, like os.path.normpath. */
function normalize(p) {
  const out = []
  for (const part of p.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') out.pop()
    else out.push(part)
  }
  return out.join('/')
}

/** The import specifiers a file's own path answers to. */
function specs(p) {
  const base = p.replace(/\.(tsx|jsx|ts|js)$/, '')
  const out = new Set()
  if (base.includes('/src/')) {
    const [pre, rest] = base.split('/src/')
    out.add(`@/${rest}`)
    if (pre.startsWith('packages/')) out.add(`@learning-hub/${pre.split('/')[1]}/${rest}`)
  }
  return out
}

const reachable = (p) => ENTRY.test(p) || reach.has(p) || [...specs(p)].some((s) => reach.has(s))

const isTest = (p) => p.includes('.test.') || p.includes('.spec.')

function fixpath(p) {
  if (!p.includes('/../')) return p
  const tail = p.slice(p.lastIndexOf('/../') + 4)
  if (relset.has(tail)) return tail
  return normalize(p)
}

const excluded = (rp) =>
  rp.startsWith('research/') || rp.includes('-as-built/') || !rp.includes('/')
const stem = (p) => basename(p.replace(/\.(tsx|jsx|ts|js)$/, ''))

if (!existsSync(SPEC)) {
  // docs/product-spec is removed in phase 4 of the 0.1 alpha; docs/spec-inventory.md is the record
  // of what it asked for, so there is nothing left to classify.
  console.log(
    JSON.stringify(
      {
        counts: { done: 0, unproven: 0, unwired: 0, absent: 0, unspecified: 0 },
        promise: 0,
        note: 'docs/product-spec is gone; docs/spec-inventory.md is the record of what it asked for',
      },
      null,
      1,
    ),
  )
  process.exit(0)
}

const pages = walk(SPEC)
  .filter((f) => f.endsWith('.md'))
  .map((f) => relative(SPEC, join(ROOT, f)).split(sep).join('/'))

const C = { done: 0, unproven: 0, unwired: 0, absent: 0, unspecified: 0 }
const D = { done: [], unproven: [], unwired: [], absent: [], unspecified: [] }
let looseDone = 0
let strongDone = 0

for (const rp of pages) {
  if (excluded(rp)) continue
  const text = readFileSync(join(SPEC, rp), 'utf8')
  const impls = [...new Set([...text.matchAll(IMPL)].map((m) => fixpath(m[1])))]
    .filter((p) => !isTest(p))
    .sort()
  const tests = [...new Set([...text.matchAll(TEST)].map((m) => m[1]))].sort()
  if (!impls.length && !tests.length) {
    C.unspecified += 1
    D.unspecified.push(rp)
    continue
  }
  const ex = impls.filter((p) => relset.has(p))
  if (impls.length && !ex.length) {
    C.absent += 1
    D.absent.push([rp, impls.slice(0, 3)])
    continue
  }
  if (!ex.length) {
    C.unspecified += 1
    D.unspecified.push(rp)
    continue
  }
  if (!ex.some(reachable)) {
    C.unwired += 1
    D.unwired.push([rp, ex.slice(0, 2)])
    continue
  }
  let looseProof = null
  let strongProof = null
  for (const p of ex) {
    const cands = [...(testImports.get(p) ?? [])]
    for (const s of specs(p)) cands.push(...(testImports.get(s) ?? []))
    for (const x of tests) if (relset.has(x)) cands.push(x)
    if (cands.length && !looseProof) looseProof = cands[0]
    const st = stem(p)
    for (const c of cands) {
      if (st && basename(c).includes(st)) {
        strongProof = c
        break
      }
    }
    if (strongProof) break
  }
  if (looseProof) looseDone += 1
  if (strongProof) {
    strongDone += 1
    C.done = strongDone
    D.done.push([rp, ex.slice(0, 2), strongProof])
  } else {
    C.unproven += 1
    D.unproven.push([rp, ex.slice(0, 2), looseProof ?? ''])
  }
}

const total = Object.values(C).reduce((a, b) => a + b, 0)
const pct = (n) => Math.round(((100 * n) / total) * 10) / 10
console.log(
  JSON.stringify(
    {
      counts: C,
      promise: total,
      strong_done: strongDone,
      loose_done: looseDone,
      strong_pct: pct(strongDone),
      loose_pct: pct(looseDone),
    },
    null,
    1,
  ),
)
const i = process.argv.indexOf('--details')
if (i !== -1) writeFileSync(process.argv[i + 1], JSON.stringify(D))
