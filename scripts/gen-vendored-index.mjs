#!/usr/bin/env node
/**
 * The vendored-component manifest: `docs/motion/vendored/index.json`, generated from one fragment per
 * lane.
 *
 * Why this exists: any lane may vendor a library component, and nothing stopped two lanes vendoring
 * the same one under two paths. A duplicate is invisible in review - each PR looks fine alone - and
 * by the time it shows up it is two copies of a component with two sets of fixes. The index makes
 * the collision a merge-time failure instead of a discovery.
 *
 * Shape, and who writes what:
 *
 *   docs/motion/vendored/<lane>.json   one fragment per lane: a JSON array of rows, written by that
 *                                      lane and by nobody else. This is the only file a lane edits.
 *   docs/motion/vendored/index.json    generated from every fragment. Never edited by hand.
 *
 * One row:
 *
 *   { "component": "Status Mark",            the library's own name for it
 *     "library": "React Bits",
 *     "path": "apps/web/src/components/reactbits/StatusMark/StatusMark.tsx",
 *     "source": "https://raw.githubusercontent.com/.../StatusMark.tsx",
 *     "sha256": "6e14849c...c4bb7d",         the file AT THAT PATH
 *     "upstreamSha256": "6e14849c...c4bb7d" } the file at `source`
 *
 * `sha256` is the file in this tree: it proves the path still holds the bytes somebody reviewed.
 * Byte identity with upstream is a separate claim, and the row states it rather than leaving it to
 * be inferred:
 *
 *   - a row WITHOUT `adapted` claims byte identity, and must carry `upstreamSha256` equal to
 *     `sha256`. The generator enforces the equality, so the claim is demonstrated at review time
 *     instead of asserted in a comment. It cannot fetch `source` (a gate has no network), so the
 *     upstream hash is recorded when the file is vendored and the reviewer checks it against the
 *     URL - which is the moment somebody is actually looking.
 *   - a row WITH `adapted: true` says the file is not upstream's, and must carry `adaptedWhy`, one
 *     line naming what changed. Those rows are held to the tree hash only, because a rewritten
 *     component is a deliberate act and the manifest's job there is duplicate detection.
 *
 * The generator is the gate. It exits non-zero on these findings, and on nothing else:
 *
 *   1. the same component name in two fragments (two lanes vendoring one component)
 *   2. the same tree path in two fragments (one file claimed twice)
 *   3. a row whose sha256 does not match the file at that path (a stale or invented row)
 *
 * on the byte-identity field, on two more:
 *
 *   4. a row without `adapted` whose `upstreamSha256` is missing or differs from `sha256` (it claims
 *      byte identity and does not demonstrate it)
 *   5. a row with `adapted: true` and no `adaptedWhy` (it says it is not upstream's and not why)
 *
 * and on the licence, on one more:
 *
 *   6. a library with rows in a fragment and no `## <library>` section in
 *      `docs/motion/vendored/NOTICES.md`. Every library here is copy-paste source whose licence
 *      conditions a notice: MIT wants the notice in all copies, and React Bits and Aceternity both
 *      name redistribution. A vendored copy without its notice is the one thing a lane can forget
 *      and no reviewer can see, because the notice lives in the library's repo and the copy lives
 *      in ours.
 *
 * Usage:
 *
 *   node scripts/gen-vendored-index.mjs           write index.json from the fragments
 *   node scripts/gen-vendored-index.mjs --check   exit 1 when a fragment is invalid or index.json
 *                                                 does not match what the fragments generate
 *
 * `LH_GATE_ROOT` points the script at another checkout, which is how the test plants a duplicate in
 * a scratch tree and proves the exit code.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(dirname(fileURLToPath(import.meta.url)))
const root = process.env.LH_GATE_ROOT ? process.env.LH_GATE_ROOT : here
const VENDORED_DIR = join(root, 'docs', 'motion', 'vendored')
const INDEX = join(VENDORED_DIR, 'index.json')
const FIELDS = ['component', 'library', 'path', 'source', 'sha256']
const OPTIONAL = ['upstreamSha256', 'adapted', 'adaptedWhy']
const SHA = /^[0-9a-f]{64}$/

/** Every fragment, by lane name (the file's basename). index.json is output, not input. */
export function readFragments(dir = VENDORED_DIR) {
  if (!existsSync(dir)) return { lanes: {}, problems: [`no fragment directory at ${dir}`] }
  const lanes = {}
  const problems = []
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.json') || name === 'index.json') continue
    const lane = name.slice(0, -'.json'.length)
    let rows
    try {
      rows = JSON.parse(readFileSync(join(dir, name), 'utf8'))
    } catch (error) {
      problems.push(`${lane}.json: not JSON (${error.message})`)
      continue
    }
    if (!Array.isArray(rows)) {
      problems.push(`${lane}.json: a fragment is an array of rows, not ${typeof rows}`)
      continue
    }
    rows.forEach((row, i) => {
      const missing = FIELDS.filter((f) => typeof row?.[f] !== 'string' || row[f].trim() === '')
      if (missing.length) {
        problems.push(`${lane}.json[${i}]: missing ${missing.join(', ')}`)
        return
      }
      if (!SHA.test(row.sha256)) {
        problems.push(
          `${lane}.json[${i}] (${row.component}): sha256 is not 64 lowercase hex characters`,
        )
      }
      const adapted = row.adapted === true
      if (row.adapted !== undefined && typeof row.adapted !== 'boolean') {
        problems.push(
          `${lane}.json[${i}] (${row.component}): adapted is true or absent, not ${JSON.stringify(row.adapted)}`,
        )
      }
      if (adapted) {
        if (typeof row.adaptedWhy !== 'string' || row.adaptedWhy.trim() === '') {
          problems.push(
            `${lane}.json[${i}] (${row.component}): adapted: true needs adaptedWhy, one line saying what changed`,
          )
        }
      } else if (row.upstreamSha256 === undefined) {
        problems.push(
          `${lane}.json[${i}] (${row.component}): no upstreamSha256, so the row claims byte identity without demonstrating it. Add the hash of the file at \`source\`, or set adapted: true with adaptedWhy.`,
        )
      } else if (row.upstreamSha256 !== row.sha256) {
        problems.push(
          `${lane}.json[${i}] (${row.component}): upstreamSha256 ${row.upstreamSha256} differs from sha256 ${row.sha256}, so this file is not byte-identical to ${row.source}. Set adapted: true with adaptedWhy, or restore the upstream file.`,
        )
      }
      const extra = Object.keys(row).filter((k) => !FIELDS.includes(k) && !OPTIONAL.includes(k))
      if (extra.length)
        problems.push(`${lane}.json[${i}] (${row.component}): unknown field(s) ${extra.join(', ')}`)
    })
    lanes[lane] = rows
  }
  return { lanes, problems }
}

/**
 * The three findings, plus the row shape check. `root` is where `path` is resolved from, so the test
 * can plant a file in a scratch tree and get the same answers the real tree gives.
 */
export function findProblems(lanes, base = root) {
  const problems = []
  const byComponent = new Map()
  const byPath = new Map()

  for (const [lane, rows] of Object.entries(lanes)) {
    for (const row of rows) {
      if (typeof row?.component !== 'string' || typeof row?.path !== 'string') continue
      const component = row.component.trim().toLowerCase()
      const path = row.path.trim()

      const otherLane = byComponent.get(component)
      if (otherLane && otherLane !== lane) {
        problems.push(
          `duplicate component "${row.component}": in ${otherLane}.json and ${lane}.json. Two lanes vendored one component; one of them must drop its copy.`,
        )
      } else {
        byComponent.set(component, lane)
      }

      const pathLane = byPath.get(path)
      if (pathLane) {
        problems.push(`duplicate path ${path}: claimed by ${pathLane}.json and ${lane}.json`)
      } else {
        byPath.set(path, lane)
      }

      const file = join(base, path)
      if (!existsSync(file)) {
        problems.push(`${lane}.json: ${row.component} points at ${path}, which does not exist`)
        continue
      }
      const actual = createHash('sha256').update(readFileSync(file)).digest('hex')
      if (actual !== row.sha256) {
        problems.push(
          `${lane}.json: ${row.component} at ${path} has sha256 ${actual}, the row says ${row.sha256}`,
        )
      }
    }
  }
  problems.push(...findNoticeProblems(lanes, base))
  return problems
}

/** Every library in the fragments must have its own section in the notices file. */
export function findNoticeProblems(lanes, base = root) {
  const problems = []
  const libraries = new Map()
  for (const [lane, rows] of Object.entries(lanes)) {
    for (const row of rows) {
      if (typeof row?.library !== 'string' || row.library.trim() === '') continue
      const library = row.library.trim()
      if (!libraries.has(library)) libraries.set(library, new Set())
      libraries.get(library).add(lane)
    }
  }
  if (libraries.size === 0) return problems
  const file = join(base, 'docs', 'motion', 'vendored', 'NOTICES.md')
  if (!existsSync(file)) {
    problems.push(
      "no docs/motion/vendored/NOTICES.md: every vendored library's licence text has to travel with the copies",
    )
    return problems
  }
  const notices = readFileSync(file, 'utf8')
  for (const [library, lanesWithIt] of libraries) {
    const heading = new RegExp(`^##\\s+${library.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm')
    if (!heading.test(notices)) {
      problems.push(
        `library "${library}" (${[...lanesWithIt].sort().join(', ')}) has rows in the manifest but no "## ${library}" section in docs/motion/vendored/NOTICES.md`,
      )
    }
  }
  return problems
}

/** The index the fragments generate: sorted, with the lane on every row so a reviewer can trace it. */
export function buildIndex(lanes) {
  const components = []
  for (const [lane, rows] of Object.entries(lanes)) {
    for (const row of rows) {
      components.push({
        component: row.component,
        library: row.library,
        lane,
        path: row.path,
        source: row.source,
        sha256: row.sha256,
        ...(row.adapted === true
          ? { adapted: true, adaptedWhy: row.adaptedWhy }
          : { upstreamSha256: row.upstreamSha256 }),
      })
    }
  }
  components.sort((a, b) => a.component.localeCompare(b.component))
  return {
    schemaVersion: 1,
    generatedBy: 'scripts/gen-vendored-index.mjs',
    note: 'Generated from docs/motion/vendored/<lane>.json. Do not edit by hand. Run `npm run gen:vendored` after changing a fragment; `npm run check:vendored` fails when this file is stale or a fragment is invalid. Each library licence notice is in docs/motion/vendored/NOTICES.md.',
    lanes: Object.keys(lanes).sort(),
    count: components.length,
    components,
  }
}

function serialise(index) {
  return `${JSON.stringify(index, null, 2)}\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check')
  const { lanes, problems: shape } = readFragments()
  const problems = [...shape, ...findProblems(lanes)]
  if (problems.length) {
    for (const p of problems) console.error(`vendored: ${p}`)
    console.error(`vendored: FAIL (${problems.length})`)
    process.exit(1)
  }
  const text = serialise(buildIndex(lanes))
  if (check) {
    const current = existsSync(INDEX) ? readFileSync(INDEX, 'utf8') : ''
    if (current !== text) {
      console.error(
        `vendored: ${relative(root, INDEX)} is stale or missing. Run \`npm run gen:vendored\` and commit the result.`,
      )
      process.exit(1)
    }
    console.log(`vendored: ok: ${Object.keys(lanes).length} lane fragment(s), index.json matches`)
    process.exit(0)
  }
  writeFileSync(INDEX, text)
  console.log(
    `vendored: wrote ${relative(root, INDEX)}: ${buildIndex(lanes).count} component(s) from ${Object.keys(lanes).length} lane(s)`,
  )
}
