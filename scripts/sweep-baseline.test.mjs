// Checks the committed render-sweep baseline for the reading and scene routes (READ-6), and the
// claim table that says which board task each sweep run answers (section 5).
// Run: node --test scripts/sweep-baseline.test.mjs, as the `check:sweep-baseline` member of
// `bun run check:members` (scripts/run-checks.mjs).
//
// It reads the baseline, the claim table, the state files and the app tree, nothing else. It used
// to import `ROUTES` from `./ux-shots.mjs`, which stopped exporting it when routes became
// discovered rather than listed, so the file could not load at all and the baseline it guards went
// unread while two refactors changed the shape under it. Nothing ran it either; it is a member of
// `check:members` now, which is what stops that from happening again.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const here = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(here, '../apps/web/app')
const sweepDir = resolve(here, '../apps/web/render-preview/sweep')
const rows = JSON.parse(readFileSync(resolve(sweepDir, 'baseline.json'), 'utf8'))
const claims = JSON.parse(readFileSync(resolve(sweepDir, 'claims.json'), 'utf8')).claims

/** The four shots every page gets: both widths, both themes. */
const VARIANTS = ['1280-dark', '1280-light', '360-dark', '360-light']
/** The widget sizes the scene page adds on top, one per theme. */
const WIDGET_VARIANTS = ['200x250-dark', '200x250-light', '300x640-dark', '300x640-light']

/** Every state file, by id, as the sweep reads it. */
function stateFiles() {
  return readdirSync(resolve(sweepDir, 'states'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({
      id: f.replace(/\.json$/, ''),
      spec: JSON.parse(readFileSync(resolve(sweepDir, 'states', f), 'utf8')),
    }))
}

/**
 * The variants a state asks for, from its own file. The sweep names a shot
 * `<width>x<height>-<theme>` and writes the height only when it is not the default for that width,
 * so a state that asks for a 200x250 phone has to say so here in the same spelling.
 */
function variantsFor(state) {
  if (!state) return VARIANTS
  const spec = stateFiles().find((s) => s.id === state)?.spec
  assert.ok(spec, `no state file for ${state}`)
  const viewports = spec.viewports ?? [
    [1280, 900],
    [360, 800],
  ]
  const themes = spec.themes ?? ['light', 'dark']
  return viewports.flatMap(([w, h]) =>
    themes.map((t) => `${w}${h !== 900 && h !== 800 ? `x${h}` : ''}-${t}`),
  )
}

/** Every variant any committed state asks for, so a new state cannot make a row unreadable. */
const KNOWN_VARIANTS = new Set([
  ...VARIANTS,
  ...WIDGET_VARIANTS,
  ...stateFiles().flatMap((s) => variantsFor(s.id)),
])

/**
 * Reading routes the committed baseline does not cover. It is empty: all eleven reading routes have
 * rows, including the dynamic reader, the ink pad and the first-run welcome screen, which were the
 * three this list named until they were shot. The list stays so the gap cannot grow silently again:
 * a reading route that is in neither the baseline nor this list fails the run, so a new route has
 * to be shot into the baseline or named here with the reason it stays out.
 */
const NOT_IN_BASELINE = []

/** Every `page.tsx` under apps/web/app, repo-relative, as the baseline spells them. */
function pages() {
  const out = []
  const walk = (rel) => {
    for (const entry of readdirSync(resolve(appRoot, rel), { withFileTypes: true })) {
      const next = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(next)
      else if (entry.name === 'page.tsx') out.push(`app/${next}`)
    }
  }
  walk('')
  return out.sort()
}

/** The sweep's own route selector rule: a directory, or one page spelled out. */
function matchesRoute(rel, selector) {
  const want = String(selector).replace(/^\/+/, '')
  if (!want) return true
  if (want.endsWith('page.tsx')) return rel === (want.startsWith('app/') ? want : `app/${want}`)
  const dir = `app/${want}`.replace(/\/+$/, '')
  return rel === `${dir}/page.tsx` || rel.startsWith(`${dir}/`)
}

test('every reading and scene route is either in the baseline or named as uncovered', () => {
  const covered = new Set(rows.map((row) => row.page))
  const reading = pages().filter((page) => page.startsWith('app/reading/'))
  const wanted = ['app/scene/page.tsx', ...reading]
  assert.ok(
    wanted.length > NOT_IN_BASELINE.length,
    `found ${wanted.length} reading and scene pages`,
  )
  const uncovered = wanted.filter(
    (page) => !covered.has(page) && !NOT_IN_BASELINE.includes(page.replace(/^app\//, '')),
  )
  assert.deepEqual(uncovered, [], 'reading routes with no baseline rows and no reason given')
  // And the other direction: a row for a page that no longer exists is a baseline nobody
  // regenerated.
  for (const page of covered)
    assert.ok(wanted.includes(page), `${page} is in the baseline but not in the tree`)
})

test('every baseline page is shot at both widths and both themes', () => {
  for (const page of new Set(rows.map((row) => row.page))) {
    const variants = rows.filter((row) => row.page === page).map((row) => row.variant)
    for (const variant of VARIANTS)
      assert.ok(variants.includes(variant), `${page} has no ${variant}`)
  }
})

test('each state is shot at the variants its own file declares, and no row twice', () => {
  const seen = new Set()
  for (const row of rows) {
    assert.ok(KNOWN_VARIANTS.has(row.variant), `${row.page} ${row.variant} is not a known variant`)
    const key = `${row.page}|${row.state ?? ''}|${row.variant}`
    assert.ok(!seen.has(key), `${key} is recorded twice`)
    seen.add(key)
  }
  // A state with one variant and not the rest its file asks for is what a sweep interrupted
  // halfway leaves behind.
  const byPage = new Map()
  for (const row of rows) {
    if (!row.state) continue
    if (!byPage.has(row.page)) byPage.set(row.page, new Set())
    byPage.get(row.page).add(row.state)
  }
  for (const [page, states] of byPage) {
    for (const state of states) {
      const variants = rows
        .filter((row) => row.page === page && row.state === state)
        .map((row) => row.variant)
      for (const variant of variantsFor(state))
        assert.ok(variants.includes(variant), `${page} ${state} has no ${variant}`)
    }
  }
  const scene = rows.filter((row) => row.page === 'app/scene/page.tsx')
  assert.ok(
    new Set(scene.map((row) => row.state ?? '')).size > 1,
    'the scene page records no states',
  )
})

test('every row carries the recorded fields and no machine paths', () => {
  for (const row of rows) {
    for (const key of ['status', 'crashed', 'empty', 'errors', 'nodes', 'textLen', 'bg', 'fg'])
      assert.ok(key in row, `${row.page} ${row.variant} lacks ${key}`)
    assert.equal(typeof row.scrollWidth, 'number')
    assert.equal(typeof row.clientWidth, 'number')
  }
  assert.ok(!JSON.stringify(rows).includes('/home/'))
})

test('no page is cannot-bundle, crashed, empty, overflowing or a state not reached', () => {
  for (const row of rows) {
    assert.equal(row.status, 'bundled', `${row.page} ${row.status}`)
    assert.equal(row.crashed, false, `${row.page} ${row.variant} crashed`)
    assert.equal(row.empty, false, `${row.page} ${row.variant} empty`)
    assert.equal(row.overflowX, false, `${row.page} ${row.variant} overflows`)
    // A state row whose probe missed is a picture of the loaded screen, not of the state: it may
    // not be committed as evidence.
    assert.notEqual(row.reached, false, `${row.page} ${row.state} never reached its state`)
  }
})

test('every claim names routes that exist and states that exist', () => {
  const tree = pages()
  const ids = new Set(stateFiles().map((s) => s.id))
  assert.ok(claims.length > 0, 'the claim table is empty')
  for (const claim of claims) {
    assert.ok(claim.id, 'a claim has no id')
    assert.ok(claim.routes.length > 0, `${claim.id} names no route`)
    for (const selector of claim.routes) {
      const matched = tree.filter((page) => matchesRoute(page, selector))
      assert.ok(matched.length > 0, `${claim.id}: "${selector}" matches no page in the tree`)
    }
    for (const state of claim.states)
      assert.ok(state === 'default' || ids.has(state), `${claim.id}: no state file for ${state}`)
  }
  // A state file no claim names is a state nobody shoots: it is allowed, but it has to be
  // deliberate, so this list is the place to name it.
  const claimed = new Set(claims.flatMap((claim) => claim.states))
  assert.deepEqual(
    [...ids].filter((id) => !claimed.has(id)).sort(),
    [],
    'a state file no claim names',
  )
})

/**
 * The pages the harness mounts without a `'use client'` of their own: it imports their client half
 * from `CLIENT_CHILD` in the sweep. Read out of the sweep rather than copied here, so a new entry
 * counts and a deleted one fails.
 */
function clientChildren() {
  const src = readFileSync(resolve(sweepDir, 'sweep.cjs'), 'utf8')
  const block = src.slice(
    src.indexOf('const CLIENT_CHILD = {'),
    src.indexOf('function clientChildOf'),
  )
  const keys = [...block.matchAll(/'([^']+page\.tsx)':/g)].map((match) => match[1])
  assert.ok(keys.length > 0, 'CLIENT_CHILD names no page the test could read')
  return keys
}

/** `'use client'` may sit under a licence or doc comment, so the first three lines are not enough. */
const USE_CLIENT = /^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n))*\s*['"]use client['"]/

/**
 * A claim whose routes are all server components is a claim no run can answer: the sweep records
 * those pages as `server-component` and never shoots them. `--plan` prints the same split; this
 * keeps a claim from drifting into it while nobody is looking.
 */
test('every claim has at least one route a shot can answer', () => {
  const tree = pages()
  const children = clientChildren()
  const mountable = (page) =>
    children.includes(page) ||
    USE_CLIENT.test(readFileSync(resolve(here, '..', 'apps', 'web', page), 'utf8'))
  for (const claim of claims) {
    const matched = tree.filter((page) => claim.routes.some((sel) => matchesRoute(page, sel)))
    const shootable = matched.filter(mountable)
    assert.ok(
      shootable.length > 0,
      `${claim.id} names ${matched.length} routes and not one is a page a shot can answer`,
    )
  }
})
