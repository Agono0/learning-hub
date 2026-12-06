#!/usr/bin/env node
/**
 * `check:unused` as a ratchet — `npm run check:unused`, a step of check:members.
 *
 * knip --production over this tree reports a standing backlog: unused files, unused exports, unused
 * exported types, duplicate exports. That number is real and it is not going to zero this week (the
 * unused files are the wiring backlog, not accidents), so a gate that just reprints it is a gate
 * people learn to skip. This one records the count as an accepted ceiling and fails only when a
 * category goes UP. A decrease is welcome and needs nothing: the ceiling stays where it is until
 * somebody runs --update to tighten it.
 *
 *   node scripts/check-unused-ratchet.mjs            check (exit 1 on any category above its ceiling)
 *   node scripts/check-unused-ratchet.mjs --update    rewrite the ceiling from this tree
 *
 * What it is not: an exemption. A category above its ceiling fails, and `--update` prints the
 * categories it raises, so widening the ratchet is a line a reviewer reads in the diff rather than a
 * number that quietly moved. The ceiling lives in scripts/knip-baseline.json with a note per
 * category saying what the backlog is.
 *
 * Counting comes from knip's own summary lines ("Unused files (554)"), which is the number a reader
 * of the report sees, rather than from the JSON reporter: the two disagree slightly (the JSON
 * reporter lists rows, the summary counts symbols), and a ceiling that does not match the report on
 * screen is a ceiling nobody can check by hand. A run that prints no summary at all is not a tree
 * with zero findings — it is a broken run, and it exits 2, this repo's "could not run".
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'knip-baseline.json')
const BIN = join(root, 'node_modules', '.bin', 'knip')

/**
 * The category counts in knip's summary. A line is `Name (123)`; knip prints only the categories it
 * found something in, so a category it stops reporting reads as zero, which is a decrease.
 */
export function parseSummary(text) {
  const counts = {}
  for (const line of String(text ?? '').split('\n')) {
    const match = /^([A-Z][A-Za-z ]*?) \((\d+)\)$/.exec(line.trim())
    if (match) counts[match[1]] = Number(match[2])
  }
  return counts
}

/**
 * Per category: above the ceiling is a failure, at it is fine, under it is a decrease and is
 * reported so the next person can tighten the ratchet. A category the ceiling has never heard of
 * starts from 0, so a new kind of finding cannot slip in unnoticed.
 */
export function compare(current, ceiling) {
  const names = [...new Set([...Object.keys(current), ...Object.keys(ceiling)])].sort()
  return names.map((name) => {
    const now = current[name] ?? 0
    const was = ceiling[name] ?? 0
    const state = now > was ? 'up' : now < was ? 'down' : 'same'
    return { name, now, was, state }
  })
}

function runKnip() {
  if (!existsSync(BIN)) {
    console.error(
      `unused: ${BIN} is missing. Run the install (bun install) before this check; it is a step of check:members, which needs the tree's dev dependencies.`,
    )
    process.exit(2)
  }
  const run = spawnSync(BIN, ['--production'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (run.error) {
    console.error(`unused: could not run ${BIN}: ${run.error.message}`)
    process.exit(2)
  }
  // knip exits 1 when it has findings; that is the normal case here and not this gate's verdict.
  if (run.status !== 0 && run.status !== 1) {
    console.error(`unused: knip exited ${run.status}: ${(run.stderr || '').slice(0, 400)}`)
    process.exit(2)
  }
  return parseSummary(`${run.stdout ?? ''}\n${run.stderr ?? ''}`)
}

const current = runKnip()
if (Object.keys(current).length === 0) {
  console.error('unused: knip printed no summary, so nothing was counted; this is a broken run, not a clean tree.')
  process.exit(2)
}

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : { ceiling: {} }
const ceiling = baseline.ceiling ?? {}

if (process.argv.includes('--update')) {
  const next = Object.fromEntries(
    [...new Set([...Object.keys(current), ...Object.keys(ceiling)])].sort().map((name) => [name, current[name] ?? 0]),
  )
  const raised = Object.keys(next).filter((name) => next[name] > (ceiling[name] ?? 0))
  writeFileSync(BASELINE, `${JSON.stringify({ ...baseline, ceiling: next }, null, 2)}\n`)
  console.log(`unused ceiling written: ${Object.keys(next).length} categories`)
  for (const name of raised) console.log(`  RAISED ${name}: ${ceiling[name] ?? 0} -> ${next[name]}`)
  process.exit(0)
}

const rows = compare(current, ceiling)
const up = rows.filter((row) => row.state === 'up')
const down = rows.filter((row) => row.state === 'down')

for (const row of up) console.error(`unused: ${row.name} is ${row.now}, the accepted ceiling is ${row.was} (+${row.now - row.was})`)
for (const row of down) console.log(`unused: ${row.name} ${row.now}/${row.was} — down, run --update to tighten`)

if (up.length) {
  console.error(
    'Fix what this PR added, or say why it belongs in scripts/knip-baseline.json in the same commit. The ceiling is a ratchet: it does not go up by accident.',
  )
  process.exit(1)
}

const total = rows.reduce((sum, row) => sum + row.now, 0)
console.log(
  `unused: ok (${rows.length} categories, ${total} findings in all, none above the ceiling; ${down.length} down)`,
)
