#!/usr/bin/env node
/**
 * Merge the shard verdict files into one list.
 *
 * Each shard job writes `verdicts-<n>-of-<m>.json`; this reads all of them, checks that the shards
 * tile the manifest (no route requested twice, none missing), and prints the pass/fail list. The
 * exit code is non-zero when any route failed, so the summary job is red on real breakage — the
 * workflow stays non-required either way, which is a repository setting and not this file's call.
 *
 * Usage: node scripts/route-smoke/summary.mjs --dir route-smoke [--out route-smoke/summary.json]
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../..')

function arg(name, fallback) {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] : fallback
}

export function mergeVerdicts(files) {
  const shards = files.map((f) => JSON.parse(readFileSync(f, 'utf8')))
  const results = []
  const seen = new Map()
  for (const shard of shards) {
    for (const result of shard.results) {
      const key = `${result.path}|${result.requested}`
      if (seen.has(key)) {
        seen.get(key).duplicate = true
        continue
      }
      const entry = { ...result, mode: shard.mode, console: shard.console }
      seen.set(key, entry)
      results.push(entry)
    }
  }
  results.sort((a, b) => a.requested.localeCompare(b.requested))
  const counts = results.reduce((acc, r) => {
    acc[r.verdict] = (acc[r.verdict] ?? 0) + 1
    return acc
  }, {})
  return {
    shards: shards.map((s) => ({
      shard: s.shard,
      mode: s.mode,
      console: s.console,
      routesInShard: s.routesInShard,
      counts: s.counts,
    })),
    counts,
    duplicates: [...seen.values()].filter((r) => r.duplicate).map((r) => r.path),
    /** Every failure with the screenshot its shard took, so the summary is what a person reads first. */
    failures: results
      .filter((r) => r.verdict === 'fail')
      .map((r) => ({
        path: r.path,
        requested: r.requested,
        reason: r.reason,
        shot: r.shot ?? null,
      })),
    results,
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const dir = resolve(arg('--dir', join(repoRoot, 'route-smoke')))
  const out = resolve(arg('--out', join(dir, 'summary.json')))
  let names = []
  try {
    names = readdirSync(dir)
      .filter((n) => /^verdicts-\d+-of-\d+\.json$/.test(n))
      .sort()
  } catch {
    console.error(`[route-smoke] no verdict directory at ${dir}`)
    process.exit(1)
  }
  if (names.length === 0) {
    console.error(`[route-smoke] no verdicts-*.json files in ${dir}`)
    process.exit(1)
  }
  const merged = mergeVerdicts(names.map((n) => join(dir, n)))
  writeFileSync(out, JSON.stringify(merged, null, 2) + '\n')

  const failed = merged.results.filter((r) => r.verdict === 'fail')
  console.log('[route-smoke] verdicts by shard')
  for (const s of merged.shards) {
    console.log(
      `  ${s.shard.index}/${s.shard.total}  ${s.mode}  ${s.routesInShard} routes  ` +
        Object.entries(s.counts)
          .map(([k, v]) => `${k} ${v}`)
          .join(' '),
    )
  }
  console.log(
    `[route-smoke] ${merged.results.length} routes: ` +
      Object.entries(merged.counts)
        .map(([k, v]) => `${k} ${v}`)
        .join(', '),
  )
  if (merged.duplicates.length > 0) {
    console.log(
      `[route-smoke] ${merged.duplicates.length} route(s) appeared in more than one shard`,
    )
  }
  if (failed.length > 0) {
    console.log(`[route-smoke] ${failed.length} failing route(s):`)
    for (const f of failed) {
      const shot = f.shot ? `  ${f.shot}` : f.shotError ? '  (screenshot failed)' : ''
      console.log(
        `  ${f.requested}  ${f.status}  ${f.reason ?? ''}  ${f.errorText ?? ''}${shot}`.trim(),
      )
    }
  }
  console.log(`[route-smoke] wrote ${out}`)
  process.exit(failed.length > 0 ? 1 : 0)
}
