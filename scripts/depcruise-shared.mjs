#!/usr/bin/env node
/**
 * One dependency-cruiser run, shared by `check:deps` and `check:wiring`.
 *
 * Both used to run `depcruise apps packages` on their own, about 88 s each on a 2 GB box. This module
 * runs it once per tree state and keeps the JSON under node_modules/.cache. The key is the HEAD commit,
 * the diff against it, the untracked file names and the cruiser config, so an edited tree never reads a
 * stale result. Delete node_modules/.cache/depcruise-shared to force a fresh run.
 *
 *   node scripts/depcruise-shared.mjs     print the violations the way depcruise's `err` reporter does,
 *                                         exit with the error count (what `check:deps` runs)
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_DIR = join(ROOT, 'node_modules', '.cache', 'depcruise-shared')
const CONFIG = '.dependency-cruiser.cjs'

function git(args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 })
  // A failed git call used to hash as the empty string, so every tree state shared one cache key and
  // a stale cruise from another tree was served as this tree's result. No key, no cache.
  if (r.status !== 0)
    throw new Error(`depcruise-shared: git ${args.join(' ')} failed (${r.status})`)
  return r.stdout
}

export function treeKey() {
  const h = createHash('sha1')
  h.update(git(['rev-parse', 'HEAD']))
  h.update(git(['diff', 'HEAD']))
  h.update(git(['ls-files', '--others', '--exclude-standard']))
  h.update(readFileSync(join(ROOT, CONFIG)))
  return h.digest('hex')
}

/** The cruiser JSON for apps and packages. `cached` says whether this call read a stored run. */
export function cruiseRootJson() {
  const file = join(CACHE_DIR, `${treeKey()}.json`)
  if (existsSync(file)) {
    try {
      return { json: JSON.parse(readFileSync(file, 'utf8')), cached: true }
    } catch {
      // a torn write: fall through and run again
    }
  }
  const r = spawnSync(
    'npx',
    ['depcruise', 'apps', 'packages', '--config', CONFIG, '--output-type', 'json'],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 },
  )
  if (r.error) throw r.error
  let json
  try {
    json = JSON.parse(r.stdout)
  } catch {
    throw new Error(`depcruise produced no JSON: ${(r.stderr || r.stdout).slice(0, 400)}`)
  }
  mkdirSync(CACHE_DIR, { recursive: true })
  writeFileSync(file, JSON.stringify(json))
  return { json, cached: false }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { json, cached } = cruiseRootJson()
  const violations = json.summary.violations ?? []
  const rank = { error: 0, warn: 1, info: 2, ignore: 3 }
  for (const v of [...violations].sort(
    (a, b) => (rank[a.rule.severity] ?? 9) - (rank[b.rule.severity] ?? 9),
  )) {
    if (v.rule.severity === 'ignore') continue
    console.log(`  ${v.rule.severity} ${v.rule.name}: ${v.from} → ${v.to}`)
  }
  const s = json.summary
  console.log(
    `\n${s.error ? 'x' : '✔'} ${s.violations.length} dependency violations (${s.error} errors, ${s.warn} warnings). ` +
      `${s.totalCruised} modules, ${s.totalDependenciesCruised} dependencies cruised.` +
      (cached ? ' (shared run reused)' : ''),
  )
  process.exit(Math.min(s.error, 255))
}
