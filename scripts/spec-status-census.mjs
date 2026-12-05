#!/usr/bin/env node
/**
 * Classify every page in docs/product-spec by what it can prove.
 *
 * A page earns `done` only when three things hold: it cites an implementation path
 * under apps/ or packages/, that path exists, something in the tree reaches it, and
 * a test file whose own name names the module imports it. Anything weaker is
 * `unproven`, `unwired` or `absent`; a page that names nothing checkable is
 * `unspecified` and is not counted as unfinished.
 *
 * Run from anywhere: node scripts/spec-status-census.mjs [--details out.json]
 *
 * This is the Node port of the Python census that docs/product-spec/00-remaining-work.md cites
 * (Python is allowed only under .claude/skills/ui-ux-pro-max/, see check-stray-python.mjs). The
 * port was checked against the Python original on the same tree: identical counts and the same
 * pages in every list. Only the one test file cited as a page's witness could differ, because the
 * Python picked the first match in directory order; the port sorts the walk, so it is stable.
 */
import { lstatSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, normalize, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url))) + '/'
const SPEC = join(ROOT, 'docs/product-spec')
const implRe =
  /((?:apps\/(?:web|desktop|mobile)|packages\/[A-Za-z0-9_-]+)\/[A-Za-z0-9_./[\]@-]+?\.(?:tsx|jsx|ts|js))/g
const testRe = /([A-Za-z0-9_./[\]@-]+\.(?:test|spec)\.(?:tsx|ts|jsx|js))/g
const entryRe =
  /^apps\/web\/app\/.*\/(page|layout|route|template|error|not-found|loading)\.(tsx|ts)$/
const impRe = /from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]/g
const EXT = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx']

/** Every file under `dir`, like os.walk: symlinked directories are listed, not entered. */
function walk(dir, skip) {
  const out = []
  const visit = (d) => {
    if (skip(d)) return
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      let isDir = e.isDirectory()
      let isLink = e.isSymbolicLink()
      if (isLink) {
        try {
          isDir = statSync(p).isDirectory()
        } catch {
          isDir = false
        }
      }
      if (isDir) {
        if (!isLink) visit(p)
      } else out.push(p)
    }
  }
  visit(dir)
  return out
}

const rel = walk(ROOT, (d) => d.includes('/node_modules') || d.includes('/.git')).map((p) =>
  relative(ROOT, p),
)
// Sorted so the witness test a page cites does not depend on directory order.
rel.sort()
const relSet = new Set(rel)

const reach = new Set()
/** module path -> test files that import it */
const testImports = new Map()

for (const r of rel) {
  if (!r.endsWith('.ts') && !r.endsWith('.tsx')) continue
  if (r.startsWith('docs/')) continue
  let t
  try {
    t = readFileSync(join(ROOT, r), 'utf8')
  } catch {
    continue
  }
  const isSpec = r.includes('.test.') || r.includes('.spec.')
  for (const m of t.matchAll(impRe)) {
    const s = m[1] || m[2]
    if (!s) continue
    const targets = []
    if (s.startsWith('.')) {
      const base = normalize(join(dirname(r), s))
      for (const e of EXT) {
        if (relSet.has(base + e)) {
          targets.push(base + e)
          break
        }
      }
    } else targets.push(s)
    for (const cand of targets) {
      reach.add(cand)
      if (isSpec) {
        if (!testImports.has(cand)) testImports.set(cand, [])
        testImports.get(cand).push(r)
      }
    }
  }
}

const stripExt = (p) => p.replace(/\.(tsx|jsx|ts|js)$/, '')

function specs(p) {
  const base = stripExt(p)
  const out = new Set()
  if (base.includes('/src/')) {
    const i = base.indexOf('/src/')
    const pre = base.slice(0, i)
    const rest = base.slice(i + '/src/'.length)
    out.add('@/' + rest)
    if (pre.startsWith('packages/')) out.add('@learning-hub/' + pre.split('/')[1] + '/' + rest)
  }
  return out
}

function reachable(p) {
  if (entryRe.test(p) || reach.has(p)) return true
  return [...specs(p)].some((s) => reach.has(s))
}

const isTest = (p) => p.includes('.test.') || p.includes('.spec.')

function fixpath(p) {
  if (!p.includes('/../')) return p
  const tail = p.slice(p.lastIndexOf('/../') + '/../'.length)
  if (relSet.has(tail)) return tail
  return normalize(p)
}

const excluded = (rp) =>
  rp.startsWith('research/') || rp.includes('-as-built/') || !rp.includes('/')
const stem = (p) => basename(stripExt(p))
const uniq = (xs) => [...new Set(xs)].sort()

const pages = walk(SPEC, () => false)
  .filter((f) => f.endsWith('.md'))
  .map((f) => relative(SPEC, f))

const C = { done: 0, unproven: 0, unwired: 0, absent: 0, unspecified: 0 }
const D = { done: [], unproven: [], unwired: [], absent: [], unspecified: [] }
let looseDone = 0
let strongDone = 0

for (const rp of pages) {
  if (excluded(rp)) continue
  const t = readFileSync(join(SPEC, rp), 'utf8')
  const impls = uniq([...t.matchAll(implRe)].map((m) => fixpath(m[1])).filter((p) => !isTest(p)))
  const tests = uniq([...t.matchAll(testRe)].map((m) => m[1]))
  if (impls.length === 0 && tests.length === 0) {
    C.unspecified += 1
    D.unspecified.push(rp)
    continue
  }
  const ex = impls.filter((p) => relSet.has(p))
  if (impls.length > 0 && ex.length === 0) {
    C.absent += 1
    D.absent.push([rp, impls.slice(0, 3)])
    continue
  }
  if (ex.length === 0) {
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
    const cands = []
    if (testImports.has(p)) cands.push(...testImports.get(p))
    for (const s of specs(p)) cands.push(...(testImports.get(s) ?? []))
    for (const x of tests) if (relSet.has(x)) cands.push(x)
    if (cands.length > 0 && !looseProof) looseProof = cands[0]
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
    C.done += 1
    D.done.push([rp, ex.slice(0, 2), strongProof])
  } else {
    C.unproven += 1
    D.unproven.push([rp, ex.slice(0, 2), looseProof || ''])
  }
  C.done = strongDone
}

const tot = Object.values(C).reduce((a, b) => a + b, 0)
const pct = (n) => Math.round((1000 * n) / tot) / 10
console.log(
  JSON.stringify(
    {
      counts: C,
      promise: tot,
      strong_done: strongDone,
      loose_done: looseDone,
      strong_pct: pct(strongDone),
      loose_pct: pct(looseDone),
    },
    null,
    1,
  ),
)
const at = process.argv.indexOf('--details')
if (at !== -1) writeFileSync(process.argv[at + 1], JSON.stringify(D))
