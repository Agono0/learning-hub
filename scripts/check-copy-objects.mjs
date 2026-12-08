#!/usr/bin/env node
/**
 * In-component copy-object ratchet (#2587) - run via `npm run check:copy-objects`.
 *
 * The app holds interface copy in three mechanisms and the diagnostics screen used to lint only the
 * first. Mechanism two is an object declared inside a component - `const COPY = { ... }` with the
 * English and the Arabic side by side - read through a local accessor instead of `useAppTranslator`.
 * Nothing lints those: the translation gate walks the lane catalogs, and `/diagnostics/translations`
 * now lists them (`apps/web/src/components/diagnostics/unchecked-copy.ts`) without being able to
 * check them.
 *
 * Fifteen of them exist today and rewriting all fifteen is a project. This is the ratchet instead:
 * the baseline names every one by file and declaration name, a sixteenth fails the run, and an entry
 * whose object is gone also fails until `--prune` drops it, because an allowance nobody spends is
 * allowance the next one spends. The count may only go down.
 *
 * Entries are keyed on `path:name` and not on a line number on purpose. A line number turns every
 * edit above the declaration into a stale entry plus an added one, and a gate that cries wolf about
 * an untouched object gets muted.
 *
 * What this sees: a `const` (optionally `export`ed) whose name is `COPY` or starts/ends with `COPY`
 * in capitals, assigned an object literal, inside a component file (`.tsx`) under `apps/web`.
 *
 * What it does not see, so nobody assumes otherwise:
 * - copy held in a `let` or `var`, or built by a call (`const COPY = makeCopy()`) or a spread with
 *   no literal body;
 * - an object named anything else (`copy`, `STRINGS`, `LABELS`, `COPY_BY_LOCALE` matches only
 *   because of the COPY token - `STRINGS` is invisible);
 * - a re-export or a destructure of a copy object declared elsewhere;
 * - copy declared in a `.ts` data module rather than a component - `*-copy.ts`, `*-strings.ts` and
 *   their neighbours are the surface string modules, which `check:copy-literals` already reads;
 * - copy declared outside `apps/web`, or in the lane catalogs themselves;
 * - whether the object's Arabic is complete, correct, or even present. This counts declarations; it
 *   does not read them.
 *
 * Usage:
 *   node scripts/check-copy-objects.mjs            # compare the tree with the baseline
 *   node scripts/check-copy-objects.mjs --prune    # drop entries whose object is gone, lower the ceiling
 *   node scripts/check-copy-objects.mjs --seed     # write a baseline from the current tree (first run only)
 *
 * Exit 1 on a new object or a stale entry; exit 2 when the gate itself cannot run.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gateRoot, missingBaselinePaths } from './lib/baseline-paths.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
/** LH_GATE_ROOT lets `scripts/gates-fail-on-findings.test.mjs` point this gate at a scratch tree. */
const ROOT = gateRoot(resolve(HERE, '..'))
export const BASELINE_PATH = join(ROOT, 'scripts', 'copy-object-baseline.json')
const SKIP = new Set(['node_modules', '.next', 'out', 'dist', 'tests', '__snapshots__'])
const DECLARATION = /^\s*(?:export\s+)?const\s+(COPY[A-Z0-9_]*|[A-Z0-9_]*COPY)\s*(?::[^=]+)?=\s*\{/

/** Every `const COPY`-shaped object under a directory, as `path:name` keys with their line. */
export function scan(dir = join(ROOT, 'apps', 'web'), root = ROOT) {
  const found = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name)) {
        const src = readFileSync(p, 'utf8')
        const lines = src.split('\n')
        for (let i = 0; i < lines.length; i++) {
          const m = DECLARATION.exec(lines[i])
          if (!m) continue
          found.push({
            key: `${relative(root, p).split('\\').join('/')}:${m[1]}`,
            line: i + 1,
            file: relative(root, p).split('\\').join('/'),
            name: m[1],
          })
        }
      }
    }
  }
  walk(dir)
  return found.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

/** Multiset difference: findings the baseline does not cover, and baseline entries with no finding. */
export function evaluate(findings, entries) {
  const left = [...entries]
  const added = []
  for (const f of findings) {
    const at = left.indexOf(f.key)
    if (at === -1) added.push(f)
    else left.splice(at, 1)
  }
  return { added, stale: left }
}

export function readBaseline(path = BASELINE_PATH) {
  if (!existsSync(path)) return null
  const raw = JSON.parse(readFileSync(path, 'utf8'))
  if (!Array.isArray(raw.entries) || typeof raw.ceiling !== 'number')
    throw new Error(`${relative(ROOT, path)} needs a numeric "ceiling" and an "entries" array`)
  return raw
}

function main(argv) {
  const prune = argv.includes('--prune')
  const seed = argv.includes('--seed')
  const findings = scan()
  const baseline = readBaseline()
  if (baseline) {
    const gone = missingBaselinePaths(ROOT, baseline.entries, (entry) => String(entry).split(':')[0])
    if (gone.length > 0) {
      for (const entry of gone)
        console.error(`  missing ${String(entry).split(':')[0]}: in the baseline, not in the tree`)
      console.error(
        `copy-objects: ${gone.length} baseline entr(ies) name a file that is not in the tree. A row for a missing file absorbs any future finding created at that path again; run --prune to drop it.`,
      )
      return 1
    }
  }

  if (seed) {
    if (baseline) {
      console.error('copy-objects: a baseline already exists; use --prune to lower it')
      return 2
    }
    const entries = findings.map((f) => f.key).sort()
    writeFileSync(
      BASELINE_PATH,
      `${JSON.stringify({ ceiling: entries.length, entries }, null, 2)}\n`,
    )
    console.log(`copy-objects: seeded ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}`)
    return 0
  }
  if (!baseline) {
    console.error('copy-objects: no baseline at scripts/copy-object-baseline.json; run --seed once')
    return 2
  }

  const { added, stale } = evaluate(findings, baseline.entries)
  if (prune) {
    const entries = findings.map((f) => f.key).sort()
    writeFileSync(
      BASELINE_PATH,
      `${JSON.stringify({ ceiling: entries.length, entries }, null, 2)}\n`,
    )
    console.log(`copy-objects: pruned to ${entries.length}, ceiling lowered with it`)
    return 0
  }

  let failed = false
  for (const f of added) {
    failed = true
    console.error(
      `copy-objects: NEW ${f.key} (${f.file}:${f.line}) - move the copy into a lane catalog and read it through useAppTranslator`,
    )
  }
  for (const key of stale) {
    failed = true
    console.error(`copy-objects: GONE ${key} - that object is no longer declared; run --prune`)
  }
  if (findings.length > baseline.ceiling) {
    failed = true
    console.error(
      `copy-objects: ${findings.length} objects against a ceiling of ${baseline.ceiling}; the count may only go down`,
    )
  }
  if (failed) return 1
  console.log(
    `copy-objects: ok (${findings.length} baselined, ceiling ${baseline.ceiling}, none new)`,
  )
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url)))
  process.exit(main(process.argv.slice(2)))
