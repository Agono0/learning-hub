// Checks the committed render-sweep baseline for the reading and scene routes (READ-6).
// Run: node --test scripts/sweep-baseline.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { ROUTES } from './ux-shots.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const rows = JSON.parse(
  readFileSync(resolve(here, '../apps/web/render-preview/sweep/baseline.json'), 'utf8'),
)
const VARIANTS = ['1280-dark', '1280-light', '360-dark', '360-light']

test('the baseline has one row per page per variant for each reading and scene route', () => {
  const wanted = ROUTES.filter(([r]) => r.startsWith('reading') || r === 'scene').map(([r]) =>
    r === 'scene' ? 'app/scene/page.tsx' : `app/${r}${r === 'reading' ? '/page.tsx' : '/page.tsx'}`,
  )
  assert.equal(wanted.length, 8)
  for (const page of wanted) {
    const got = rows.filter((row) => row.page === page).map((row) => row.variant)
    assert.deepEqual(got.sort(), [...VARIANTS].sort(), page)
  }
  assert.equal(rows.length, 32)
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
