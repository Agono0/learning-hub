// Checks the committed render-sweep baseline for the reading and scene routes (READ-6).
// Run: node --test scripts/sweep-baseline.test.mjs, as the `check:sweep-baseline` member of
// `bun run check:members` (scripts/run-checks.mjs).
//
// It reads the baseline and the app tree, nothing else. It used to import `ROUTES` from
// `./ux-shots.mjs`, which stopped exporting it when routes became discovered rather than listed, so
// the file could not load at all and the baseline it guards went unread while two refactors changed
// the shape under it. Nothing ran it either; it is a member of `check:members` now, which is what
// stops that from happening again.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const here = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(here, '../apps/web/app')
const rows = JSON.parse(
  readFileSync(resolve(here, '../apps/web/render-preview/sweep/baseline.json'), 'utf8'),
)

/** The four shots every page gets: both widths, both themes. */
const VARIANTS = ['1280-dark', '1280-light', '360-dark', '360-light']
/** The widget sizes the scene page adds on top, one per theme. */
const WIDGET_VARIANTS = ['200x250-dark', '200x250-light', '300x640-dark', '300x640-light']
const ALL_VARIANTS = [...VARIANTS, ...WIDGET_VARIANTS]

/**
 * Reading routes the committed baseline does not cover. It is eight pages, and the app tree has
 * eleven: the dynamic reader, the ink pad and the first-run welcome screen have no rows. That gap is
 * older than this test and is not this test's to close - but it is not allowed to grow silently
 * either, so a reading route that is in neither the baseline nor this list fails the run. Add its
 * rows to the baseline and delete it from here, or say why it stays out.
 */
const NOT_IN_BASELINE = [
  'reading/[id]/page.tsx',
  'reading/pen/page.tsx',
  'reading/welcome/page.tsx',
]

/** Every `page.tsx` under apps/web/app/reading, repo-relative, as the baseline spells them. */
function readingPages() {
  const pages = []
  const walk = (dir) => {
    for (const entry of readdirSync(resolve(appRoot, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`
      if (entry.isDirectory()) walk(rel)
      else if (entry.name === 'page.tsx') pages.push(rel)
    }
  }
  walk('reading')
  return pages.sort()
}

test('every reading and scene route is either in the baseline or named as uncovered', () => {
  const covered = new Set(rows.map((row) => row.page))
  const wanted = ['app/scene/page.tsx', ...readingPages().map((page) => `app/${page}`)].sort()
  assert.ok(
    wanted.length > NOT_IN_BASELINE.length,
    `found ${wanted.length} reading and scene pages`,
  )
  const uncovered = wanted.filter(
    (page) => !covered.has(page) && !NOT_IN_BASELINE.includes(page.replace(/^app\//, '')),
  )
  assert.deepEqual(uncovered, [], 'reading routes with no baseline rows and no reason given')
  // And the other direction: a row for a page that no longer exists is a baseline nobody regenerated.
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

test('each scene state is shot at both widths and both themes, and no row is recorded twice', () => {
  const seen = new Set()
  for (const row of rows) {
    assert.ok(
      ALL_VARIANTS.includes(row.variant),
      `${row.page} ${row.variant} is not a known variant`,
    )
    const key = `${row.page}|${row.state ?? ''}|${row.variant}`
    assert.ok(!seen.has(key), `${key} is recorded twice`)
    seen.add(key)
  }
  // The scene page is shot per state; a state with one variant and not the other three is what a
  // sweep interrupted halfway leaves behind.
  const sceneStates = [
    ...new Set(
      rows.filter((row) => row.page === 'app/scene/page.tsx').map((row) => row.state ?? ''),
    ),
  ]
  assert.ok(sceneStates.length > 1, 'the scene page records no states')
  for (const state of sceneStates) {
    const variants = rows
      .filter((row) => row.page === 'app/scene/page.tsx' && (row.state ?? '') === state)
      .map((row) => row.variant)
    for (const variant of VARIANTS)
      assert.ok(variants.includes(variant), `scene ${state || '(default)'} has no ${variant}`)
  }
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

test('no page is cannot-bundle, crashed, empty or overflowing in the baseline', () => {
  for (const row of rows) {
    assert.equal(row.status, 'bundled', `${row.page} ${row.status}`)
    assert.equal(row.crashed, false, `${row.page} ${row.variant} crashed`)
    assert.equal(row.empty, false, `${row.page} ${row.variant} empty`)
    assert.equal(row.overflowX, false, `${row.page} ${row.variant} overflows`)
  }
})
