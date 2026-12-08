#!/usr/bin/env node
/**
 * Mount-count guard: how many places render each component.
 *
 * A component that exists is not a component that is used. This counts, for every component under
 * apps/web, the files that render it as JSX, and reports the two shapes that go wrong:
 *
 *   mounted nowhere   — the component is written and nothing renders it (the orphan panels)
 *   mounted twice     — the same component is rendered from two places, which is how a settings
 *                       panel ends up on screen twice with two independent copies of its state
 *
 * Two mount sites is not automatically wrong: a shared control may belong in two pages. So the
 * multi-mount set is baselined and the ratchet fails on a new one, and on an entry the tree no
 * longer violates: a stale allowance is a second mount a real regression could spend unnoticed.
 * The stale half fails in every mode, not only under --strict, because a person running this by
 * hand is the reader most likely to act on it.
 * The orphan set is reported and not ratcheted, because knip already fails on unused files and
 * this is the same fact counted at the component level.
 *
 *   npx tsx scripts/check-mount-count.mjs
 *   npx tsx scripts/check-mount-count.mjs --write-baseline
 *   npx tsx scripts/check-mount-count.mjs --strict
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve, relative, dirname } from 'node:path'
import { reportSlack } from './lib/baseline-slack.mjs'

// LH_GATE_ROOT lets the harness in scripts/gates-fail-on-findings.test.mjs point the gate at a
// scratch tree, the way the other gates that already take it do. Unset, this is the checkout.
const ROOT = resolve(process.env.LH_GATE_ROOT ?? join(import.meta.dirname, '..'))
const WEB = join(ROOT, 'apps/web')
const BASELINE = join(ROOT, 'scripts/mount-count-baseline.json')
const SKIP = new Set([
  'node_modules',
  'dist',
  '.next',
  'coverage',
  '.turbo',
  'out',
  'build',
  '.git',
])
const strict = process.argv.includes('--strict')
const writeBaseline = process.argv.includes('--write-baseline')
const verbose = process.argv.includes('--verbose')
const unmounted = process.argv.includes('--unmounted')

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (/\.tsx$/.test(name) && !/\.test\.tsx$/.test(name)) out.push(p)
  }
  return out
}

const files = walk(WEB)
const src = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]))
const isTest = (f) => /(^|\/)tests?\//.test(relative(ROOT, f))

// A component is an exported capitalized binding in a .tsx file.
const COMPONENT_DEF = /^export\s+(?:default\s+)?(?:function|const)\s+([A-Z][\w$]*)/gm
// Next.js route entry points are mounted by the router, not by JSX, so they are never "unmounted".
const ROUTE_ENTRY = /^apps\/web\/app\/.*(page|layout|error|not-found|template|loading)\.tsx$/
const components = new Map() // name -> defining file
for (const [f, text] of src) {
  if (isTest(f) || ROUTE_ENTRY.test(relative(ROOT, f))) continue
  for (const m of text.matchAll(COMPONENT_DEF)) {
    if (/^[A-Z0-9_]+$/.test(m[1])) continue // SCREAMING_CASE is a constant, not a component
    if (!components.has(m[1])) components.set(m[1], f)
  }
}

// A mount site is a JSX element with that name in another file: `<Name`, `<Name>`, `<Name ...`.
const mounts = new Map() // name -> Set(files)
for (const [f, text] of src) {
  if (isTest(f)) continue
  for (const [name] of components) {
    if (!new RegExp(`<${name}[\\s/>]`).test(text)) continue
    if (!mounts.has(name)) mounts.set(name, new Set())
    mounts.get(name).add(f)
  }
}

// Primitives live in src/ui and are meant to be everywhere; a design-system control mounted in
// 275 pages is the system working. What matters is a feature component on two surfaces.
const isPrimitive = (def) =>
  /^apps\/web\/src\/(ui|lib)\//.test(relative(ROOT, def)) ||
  /^apps\/web\/src\/components\/ui\//.test(relative(ROOT, def))
const surfaceOf = (f) => {
  const rel = relative(ROOT, f)
  const page = /^apps\/web\/app\/(.*)\/page\.tsx$/.exec(rel)
  if (page) return `app:${page[1] || 'root'}`
  const comp = /^apps\/web\/src\/components\/([^/]+)\//.exec(rel)
  if (comp) return `components:${comp[1]}`
  return `other:${dirname(rel)}`
}

const multi = []
const orphan = []
for (const [name, def] of components) {
  const anywhere = [...(mounts.get(name) ?? [])]
  const sites = anywhere.filter((s) => s !== def)
  // The harm is a feature panel rendered by two different pages, so the reader meets two copies
  // with separate state. Mount sites that are themselves components do not count: that is reuse.
  const routes = [...new Set(sites.map(surfaceOf).filter((x) => x.startsWith('app:')))]
  const stateful = /\buse(State|Reducer)\s*\(/.test(src.get(def) ?? '')
  const surfaces = routes
  if (routes.length >= 2 && !isPrimitive(def) && stateful)
    multi.push({
      name,
      def: relative(ROOT, def),
      lines: (src.get(def) ?? '').split('\n').length,
      surfaces,
      sites: sites.map((s) => relative(ROOT, s)).sort(),
    })
  if (anywhere.length === 0 && !isPrimitive(def))
    orphan.push({ name, def: relative(ROOT, def), lines: (src.get(def) ?? '').split('\n').length })
}
multi.sort((a, b) => b.lines - a.lines || a.name.localeCompare(b.name))
orphan.sort((a, b) => b.lines - a.lines || a.def.localeCompare(b.def))

console.log(`components: ${components.size}`)
console.log(`mounted from two or more files: ${multi.length}`)
console.log(`mounted nowhere: ${orphan.length}`)

// --unmounted answers "what is built and not shown" without reading code. Reported, never ratcheted:
// an unmounted component may be dead, a library export, or waiting for a page that has not landed.
if (unmounted) {
  console.log('\nbuilt and not shown (component -> defining file, largest first):')
  for (const o of orphan) console.log(`  ${o.lines.toString().padStart(5)}  ${o.name}  ${o.def}`)
}

if (verbose) {
  console.log('\nmounted from two or more files:')
  for (const m of multi)
    console.log(
      `  ${m.name} ${m.lines} lines, ${m.surfaces.length} routes  ${m.def}\n    ${m.surfaces.join('\n    ')}`,
    )
  console.log('\nmounted nowhere:')
  for (const o of orphan) console.log(`  ${o.name}  ${o.def}`)
}

const baseline = requireBaseline(BASELINE, 'baseline')
if (writeBaseline) {
  writeFileSync(
    BASELINE,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString().slice(0, 10),
        multiMounted: multi.length,
        components: Object.fromEntries(
          multi.map((m) => [m.name, { def: m.def, lines: m.lines, routes: m.surfaces }]),
        ),
      },
      null,
      2,
    ) + '\n',
  )
  console.log(`baseline written: ${multi.length} components mounted from two or more files`)
} else if (baseline) {
  const known = new Set(Object.keys(baseline.components ?? {}))
  const added = multi.filter((m) => !known.has(m.name))
  const fixed = [...known].filter((n) => !multi.some((m) => m.name === n))
  console.log(
    `current: ${multi.length}, baseline: ${baseline.multiMounted}, new: ${added.length}${fixed.length ? `, now single-mounted: ${fixed.length}` : ''}`,
  )
  if (added.length) {
    for (const m of added)
      console.log(`  new multi-mount: ${m.name} ${m.def} -> ${m.sites.join(', ')}`)
  }
  // The stale half. An entry the tree no longer violates is allowance a real second mount could
  // spend without this check noticing, which is the same rule check:load-failure-adoption and
  // check:raw-local-storage enforce through the shared helper (#6521).
  const slackFound = reportSlack({
    gate: 'mounts',
    entries: fixed,
    command: 'node scripts/check-mount-count.mjs --write-baseline',
    unit: 'multi-mount allowance(s)',
  })
  // A stale allowance fails whenever the gate runs, the same rule check:raw-local-storage follows:
  // a stale baseline is a defect whether CI or a person running this by hand finds it (#6521).
  if (slackFound) process.exit(1)
  if (added.length) {
    if (strict) process.exit(1)
  } else if (strict) {
    console.log('ratchet holds')
  }
} else if (strict) {
  process.exit(multi.length ? 1 : 0)
}

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(
      `check-mount-count: no ${what} at ${file} - refusing to report "no findings" against nothing`,
    )
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
