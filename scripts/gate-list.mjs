#!/usr/bin/env node
/**
 * The generator half of a landing's gate step, derived from what is on disk rather than listed.
 *
 * Why. The lander's gate array named four checks. Two generated artifacts drifted on main inside a
 * single evening (`gen-key-route-policy` and `scripts/gate-map.json`) because neither generator was
 * in that array, and a landing that moved a route handler or added a gate was green on all four
 * while main was red on a check that exists. A hand-kept list standing in for a fact the repo
 * already records is the same defect as the gate map itself drifting.
 *
 * What it prints, one `<label>\t<command>` line each, and nothing else:
 *   - every `scripts/gen-*.{mjs,ts}` that implements `--check`, run in that mode;
 *   - `scripts/gate-map.mjs` in its default compare mode.
 *
 * It prints no verdict. The caller measures each exit status and reports what it measured, so a
 * derived step says what ran and never that it passed. A generator that cannot run on a box exits
 * non-zero here like any other, which is the could-not-run contract this repo already uses.
 *
 * Usage: node scripts/gate-list.mjs      (from the tree the landing is about to push)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const dir = 'scripts'
const files = readdirSync(dir)
  .filter((f) => /^gen-.*\.(mjs|ts)$/.test(f) && !/\.test\./.test(f))
  .sort()

let printed = 0
for (const file of files) {
  if (!readFileSync(`${dir}/${file}`, 'utf8').includes('--check')) continue
  const runner = file.endsWith('.ts') ? 'tsx' : 'node'
  console.log(`${file.replace(/\.(mjs|ts)$/, '')}\t${runner} ${dir}/${file} --check`)
  printed += 1
}
if (existsSync(`${dir}/gate-map.mjs`)) {
  console.log(`gate-map\tnode ${dir}/gate-map.mjs`)
  printed += 1
}
if (printed === 0) {
  console.error('gate-list: no generators found - this tree cannot be checked, not a pass')
  process.exit(2)
}
