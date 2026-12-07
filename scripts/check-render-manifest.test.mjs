// Run: node --test scripts/check-render-manifest.test.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  baseOf,
  blobSha,
  canShoot,
  classifyStale,
  countsLine,
  EXEMPT_REASONS,
  isExempt,
  isPageFile,
  unrunCounts,
  normalizePath,
  KNOWN_VERDICTS,
  run,
  staleRoutes,
  unknownVerdicts,
  visitedPaths,
} from './check-render-manifest.mjs'

const ROWS = [
  { route: '/', name: 'dashboard', sha: 'a', verdict: 'unrun' },
  { route: 'notes', name: 'notes', sha: 'b', verdict: 'rendered' },
  { route: 'review', name: 'review', sha: 'c', verdict: 'captured' },
  { route: 'decks', name: 'decks', sha: 'd', verdict: 'not rendered' },
  { route: 'tasks', name: 'tasks', sha: 'e', verdict: 'failed' },
]
const ROUTE_FILES = [
  { route: '', name: 'dashboard', file: 'apps/web/app/page.tsx' },
  { route: 'notes', name: 'notes', file: 'apps/web/app/notes/page.tsx' },
  { route: 'review', name: 'review', file: 'apps/web/app/review/page.tsx' },
  { route: 'decks', name: 'decks', file: 'apps/web/app/decks/page.tsx' },
  { route: 'tasks', name: 'tasks', file: 'apps/web/app/tasks/page.tsx' },
]

test('the changed pages are counted from the later of the manifest commit and the branch point', () => {
  const manifest = 'm'.repeat(40)
  const point = 'p'.repeat(40)
  // The manifest is older than the branch point: count from the branch point, so main (where the
  // point is HEAD) judges nothing and a branch judges only its own pages.
  assert.equal(
    baseOf(manifest, point, () => true),
    point,
  )
  // The manifest was refreshed on the branch: it is the later commit, so count from it.
  assert.equal(
    baseOf(manifest, point, () => false),
    manifest,
  )
  // No branch point (shallow clone, no origin/main): keep the manifest commit.
  assert.equal(
    baseOf(manifest, '', () => true),
    manifest,
  )
  // No manifest commit (never committed): count from the branch point.
  assert.equal(
    baseOf('', point, () => true),
    point,
  )
  // The same commit twice is one commit.
  assert.equal(
    baseOf(point, point, () => true),
    point,
  )
})

test('isPageFile matches app page files only', () => {
  assert.equal(isPageFile('apps/web/app/page.tsx'), true)
  assert.equal(isPageFile('apps/web/app/notes/page.tsx'), true)
  assert.equal(isPageFile('apps/web/app/(hub)/deep/nested/page.jsx'), true)
  assert.equal(isPageFile('apps/web/app/notes/layout.tsx'), false)
  assert.equal(isPageFile('apps/web/app/api/notes/route.ts'), false)
  assert.equal(isPageFile('apps/web/src/ui/Menu.tsx'), false)
  assert.equal(isPageFile('packages/core/src/x.ts'), false)
})

test('a changed page with a seen verdict passes; unrun, not rendered and failed fail', () => {
  const stale = staleRoutes(ROWS, ROUTE_FILES, [
    'apps/web/app/page.tsx', // unrun -> stale
    'apps/web/app/notes/page.tsx', // rendered -> ok
    'apps/web/app/review/page.tsx', // captured -> ok
    'apps/web/app/decks/page.tsx', // not rendered -> stale
    'apps/web/app/tasks/page.tsx', // failed -> stale
  ])
  assert.deepEqual(
    stale.map((s) => s.route),
    ['/', 'decks', 'tasks'],
  )
  assert.deepEqual(
    stale.map((s) => s.verdict),
    ['unrun', 'not rendered', 'failed'],
  )
})

test('a changed page with no manifest row fails as missing', () => {
  const stale = staleRoutes([], ROUTE_FILES, ['apps/web/app/notes/page.tsx'])
  assert.equal(stale.length, 1)
  assert.equal(stale[0].verdict, 'missing')
  assert.equal(stale[0].route, 'notes')
})

test('non-page changes and unmapped pages behave', () => {
  assert.equal(staleRoutes(ROWS, ROUTE_FILES, ['apps/web/app/notes/actions.ts']).length, 0)
  const stale = staleRoutes(ROWS, [], ['apps/web/app/ghost/page.tsx'])
  assert.equal(stale.length, 1)
  assert.equal(stale[0].verdict, 'no route')
})

test('nothing changed, nothing stale', () => {
  assert.equal(staleRoutes(ROWS, ROUTE_FILES, []).length, 0)
})

// --- git integration: a real temp repository ----------------------------

function makeRepo(t) {
  const root = mkdtempSync(join(tmpdir(), 'render-manifest-'))
  const git = (args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' })
  git(['init', '-q'])
  git(['config', 'user.email', 'test@example.invalid'])
  git(['config', 'user.name', 'test'])
  git(['config', 'commit.gpgsign', 'false'])
  mkdirSync(join(root, 'apps/web/app/notes'), { recursive: true })
  mkdirSync(join(root, 'docs'), { recursive: true })
  writeFileSync(join(root, 'apps/web/app/notes/page.tsx'), 'export default () => null\n')
  const manifest = {
    generated: 'scripts/ux-shots.mjs',
    commit: '',
    shots: 4,
    routes: [
      {
        route: 'notes',
        name: 'notes',
        sha: 'stale-sha',
        widths: [360],
        themes: ['dark'],
        verdict: 'unrun',
      },
    ],
  }
  writeFileSync(join(root, 'docs/render-shots.json'), JSON.stringify(manifest, null, 2))
  git(['add', '.'])
  git(['commit', '-qm', 'start'])
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return { root, git }
}

test('git mode: a page changed after the manifest commit with an unrun verdict fails', (t) => {
  const { root, git } = makeRepo(t)
  const before = run({ root })
  assert.equal(before.stale.length, 0, 'nothing changed since the manifest commit')

  writeFileSync(join(root, 'apps/web/app/notes/page.tsx'), 'export default () => "edited"\n')
  git(['add', '.'])
  git(['commit', '-qm', 'edit notes page'])

  const after = run({ root })
  assert.equal(after.mode, 'git')
  assert.equal(after.stale.length, 1)
  assert.equal(after.stale[0].route, 'notes')
  assert.equal(after.stale[0].verdict, 'unrun')

  // A rendered verdict for the same change passes - but only when the row records the page it was
  // taken of. Marking a row rendered without moving its sha is a claim about an older page.
  const manifest = JSON.parse(readFileSync(join(root, 'docs/render-shots.json'), 'utf8'))
  manifest.routes[0].verdict = 'rendered'
  writeFileSync(join(root, 'docs/render-shots.json'), JSON.stringify(manifest, null, 2))
  const older = run({ root, base: after.base })
  assert.equal(older.stale.length, 1, 'a rendered row still naming the older page blob is stale')
  assert.match(older.stale[0].verdict, /older render/)

  manifest.routes[0].sha = blobSha(join(root, 'apps/web/app/notes/page.tsx'))
  writeFileSync(join(root, 'docs/render-shots.json'), JSON.stringify(manifest, null, 2))
  const seen = run({ root, base: after.base })
  assert.equal(seen.stale.length, 0)
})

test('blob-sha fallback: no git history still flags a page that differs from its row', () => {
  const root = mkdtempSync(join(tmpdir(), 'render-manifest-nogit-'))
  mkdirSync(join(root, 'apps/web/app/notes'), { recursive: true })
  mkdirSync(join(root, 'docs'), { recursive: true })
  const page = join(root, 'apps/web/app/notes/page.tsx')
  writeFileSync(page, 'export default () => null\n')
  const manifest = {
    routes: [
      { route: 'notes', name: 'notes', sha: blobSha(page), verdict: 'unrun' },
      { route: 'decks', name: 'decks', sha: 'somebody-elses-sha', verdict: 'unrun' },
    ],
  }
  writeFileSync(join(root, 'docs/render-shots.json'), JSON.stringify(manifest))
  const result = run({ root })
  assert.equal(result.mode, 'blob-sha (no git history)')
  // notes matches its recorded sha (unchanged): not stale even though unrun.
  // decks has no page file under app/, so only notes is even a candidate; a
  // row whose sha matches is left alone.
  assert.equal(result.stale.length, 0)

  writeFileSync(page, 'export default () => "edited"\n')
  const edited = run({ root })
  assert.equal(edited.stale.length, 1)
  assert.equal(edited.stale[0].route, 'notes')
  rmSync(root, { recursive: true, force: true })
})

test('a missing manifest is a check error, not a pass', () => {
  const root = mkdtempSync(join(tmpdir(), 'render-manifest-empty-'))
  assert.throws(() => run({ root }), /render manifest not found/)
  rmSync(root, { recursive: true, force: true })
})

test('a route is gateable only when a spec can visit it', () => {
  const visited = visitedPaths([
    "await page.goto('/exam-dates')\nawait page.goto('/courses/abc?tab=1')\nawait page.goto('/')",
  ])
  assert.ok(visited.has('/exam-dates'))
  assert.ok(visited.has('/courses/abc'), 'the query string is not part of the route')
  assert.ok(canShoot('exam-dates', visited))
  assert.ok(
    canShoot('courses/[slug]', visited),
    'a dynamic route is shootable when a visited path fits its shape',
  )
  assert.ok(!canShoot('retrieval-forgetting', visited), 'no spec visits this route')
  assert.equal(normalizePath('/notes/?x=1'), '/notes')
})

test('a changed page is a demand when a spec can shoot it, and a count only when no route maps to it', () => {
  const changed = [
    'apps/web/app/page.tsx',
    'apps/web/app/decks/page.tsx',
    'apps/web/app/tasks/page.tsx',
  ]
  // No predicate: the gate as it was, where every changed page is a demand.
  assert.deepEqual(
    staleRoutes(ROWS, ROUTE_FILES, changed).map((s) => [s.route, s.shootable]),
    [
      ['/', true],
      ['decks', true],
      ['tasks', true],
    ],
  )
  // One spec visits decks: decks is a demand, the other two are a count.
  assert.deepEqual(
    staleRoutes(ROWS, ROUTE_FILES, changed, (route) => route === 'decks').map((s) => [
      s.route,
      s.shootable,
    ]),
    [
      ['/', false],
      ['decks', true],
      ['tasks', false],
    ],
  )
})

test('a verdict the gate does not know is refused, not counted as unseen', () => {
  // "seen" lived in the manifest 37 times. It read to a person as though someone had looked, and to
  // this gate as nothing at all, because SEEN_VERDICTS has two members and anything else fell
  // through. An unknown word is a data error: it fails the gate rather than passing quietly.
  assert.deepEqual(
    unknownVerdicts([{ route: 'analytics', verdict: 'seen' }]).map((row) => row.route),
    ['analytics'],
  )
  assert.equal(unknownVerdicts([{ route: 'x' }]).length, 1, 'a missing verdict is unknown too')
  for (const verdict of KNOWN_VERDICTS) {
    assert.deepEqual(unknownVerdicts([{ route: 'x', verdict }]), [], `${verdict} is known`)
  }
})

test('a changed page no spec can shoot is a red; only a file with no route is a count', () => {
  const changed = [
    'apps/web/app/page.tsx',
    'apps/web/app/decks/page.tsx',
    'apps/web/app/tasks/page.tsx',
    'apps/web/app/ghost/page.tsx', // no live route maps to it
  ]
  const stale = staleRoutes(ROWS, ROUTE_FILES, changed, (route) => route === 'decks')
  const { blocked, unshootable, unmapped } = classifyStale(stale)
  // decks has a spec that visits it: the verdict is waiting on a picture someone can take.
  assert.deepEqual(
    blocked.map((s) => s.route),
    ['decks'],
  )
  // / and tasks changed with no spec visiting them: no run can move their verdict, which is the
  // gap the rule names. These two used to be a printed count that exited 0.
  assert.deepEqual(
    unshootable.map((s) => [s.route, s.verdict]),
    [
      ['/', 'unrun'],
      ['tasks', 'failed'],
    ],
  )
  // ghost/page.tsx maps to no live route: there is no route for a shot to describe, so it stays a
  // count and the run prints why.
  assert.deepEqual(
    unmapped.map((s) => s.file),
    ['apps/web/app/ghost/page.tsx'],
  )
  assert.equal(unmapped[0].mapped, false)
  assert.equal(
    stale.length,
    blocked.length + unshootable.length + unmapped.length,
    'every stale row lands in exactly one class',
  )
})

test('every class of stale row is accounted for, and a seen verdict is in none of them', () => {
  // A mapped, shootable row with a seen verdict never reaches the classifier.
  assert.equal(staleRoutes(ROWS, ROUTE_FILES, ['apps/web/app/notes/page.tsx']).length, 0)
  // A row a caller builds without `mapped` is read as mapped: an unshootable page is a red until
  // something in the row says it has no route.
  const { unshootable, unmapped } = classifyStale([
    { file: 'apps/web/app/x/page.tsx', route: 'x', name: 'x', verdict: 'unrun', shootable: false },
  ])
  assert.equal(unshootable.length, 1)
  assert.equal(unmapped.length, 0)
})

test('an honest absence passes the gate, and only in a word the gate knows', () => {
  const files = ['apps/web/app/notes/page.tsx']
  const row = (patch) => [{ route: 'notes', name: 'notes', sha: 'b', verdict: 'unrun', ...patch }]
  const routes = [{ route: 'notes', name: 'notes', file: 'apps/web/app/notes/page.tsx' }]

  // The exemption: unrun with a reason from the closed set.
  for (const reason of EXEMPT_REASONS) {
    assert.equal(staleRoutes(row({ reason }), routes, files).length, 0, reason)
  }
  // Silence is not a reason, and neither is a word nobody defined.
  assert.equal(staleRoutes(row({}), routes, files).length, 1)
  assert.equal(staleRoutes(row({ reason: 'because' }), routes, files).length, 1)
  // A seen verdict is not exempt - it was never waiting on an exemption.
  assert.equal(isExempt({ verdict: 'rendered', reason: 'blocked' }), false)
})

test('the count of unrun rows and their reasons is printed, never silent', () => {
  const counts = unrunCounts([
    { route: 'a', verdict: 'unrun', reason: 'blocked' },
    { route: 'b', verdict: 'unrun', reason: 'blocked' },
    { route: 'c', verdict: 'unrun' },
    { route: 'd', verdict: 'rendered' },
  ])
  assert.equal(counts.unrun, 3)
  assert.equal(countsLine(counts), '3 unrun (blocked: 2, no reason: 1)')
  assert.equal(countsLine(unrunCounts([{ route: 'd', verdict: 'rendered' }])), '0 unrun')
})
