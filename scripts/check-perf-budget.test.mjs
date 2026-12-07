import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

/**
 * The reach gate has to see a chain that leaves `apps/web`, because that is where the bytes come from.
 * Measured 2026-12-05: zod reached 255 of 264 routes through `@learning-hub/core`'s own modules while
 * the gate reported no zod finding at all, since only `apps/web` was indexed and a file that is not
 * indexed reads as having no imports. #2089.
 *
 * Every case runs the real script against a scratch tree (`LH_GATE_ROOT`) rather than the checkout.
 * The first version of this file ran it on the live tree and asserted `--strict` exits 0 there, which
 * went red the moment a route joined zod's reach (#6508) - the test was measuring today's debt, not
 * the gate's behaviour. A fixture cannot go stale that way.
 */
const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-perf-budget.mjs')

const HEAVY = {
  packages: [{ pkg: 'zod', publishedUnpackedKb: 1 }],
  alwaysEagerAllowed: [],
}

/** A page that reaches zod through a core module: the chain the gate must cross a package to see. */
const CORE_PAGE = "import { b } from '@learning-hub/core/boards'\nexport default function P() {\n  return b\n}\n"
const CORE_MODULE = "import { z } from 'zod'\nexport const b = z\n"

function tree({ pages = {}, files = {}, accepted, routeSets }) {
  const root = mkdtempSync(join(tmpdir(), 'lh-perf-'))
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  write('packages/core/src/perf/heavy-modules.json', JSON.stringify(HEAVY))
  write('packages/core/src/boards.ts', CORE_MODULE)
  write('apps/web/src/lib/keep.ts', 'export const k = 1\n')
  for (const [path, text] of Object.entries(files)) write(path, text)
  for (const [route, text] of Object.entries(pages)) write(`apps/web/app/${route}/page.tsx`, text)
  write(
    'scripts/perf-eager-baseline.json',
    JSON.stringify({
      generatedAt: '2026-12-07',
      accepted: [
        {
          pkg: 'zod',
          kind: 'direct',
          importedBy: 'packages/core/src/boards.ts',
          routes: accepted.routes,
          importers: 1,
          why: 'planted by this test',
        },
      ],
    }),
  )
  write(
    'scripts/perf-eager-routes.json',
    JSON.stringify({ generatedAt: '2026-12-07', routes: { 'zod|direct': routeSets } }),
  )
  return root
}

function run(root, args = ['--strict']) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
  })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

describe('check-perf-budget', () => {
  it('names a core module as the shortest chain and passes when the reach is accepted', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 1 },
      routeSets: ['/alpha'],
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.match(out, /zod \(direct/, 'zod has to be reported as a finding')
    assert.match(
      out,
      /apps\/web\/app\/alpha\/page\.tsx -> packages\/core\/src\/boards\.ts/,
      'the shortest chain has to cross into packages/core/src',
    )
    assert.doesNotMatch(out, /^FAIL /m, 'an accepted finding must not fail the gate')
    assert.equal(status, 0, out)
  })

  it('names the routes that joined and left when the reach grows', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE, beta: CORE_PAGE },
      accepted: { routes: 1 },
      // /gone is in the accepted set and no longer in the tree; /beta and /alpha joined.
      routeSets: ['/gone'],
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, out)
    assert.match(out, /FAIL zod \(direct\) grew past its accepted reach: 2 route\(s\)/, out)
    assert.match(out, /joined: \/alpha, \/beta/, `the joined routes have to be named:\n${out}`)
    assert.match(out, /left: \/gone/, `the routes that left have to be named:\n${out}`)
  })

  it('says it cannot name them when the accepted route list is missing', () => {
    const root = tree({ pages: { alpha: CORE_PAGE, beta: CORE_PAGE }, accepted: { routes: 1 }, routeSets: [] })
    rmSync(join(root, 'scripts/perf-eager-routes.json'))
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, out)
    assert.match(out, /no accepted route list is recorded/, out)
    assert.doesNotMatch(out, /joined:/, 'a missing list must not invent a diff')
  })

  it('fails when the recorded route list and the baseline count disagree', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 1 },
      // Two routes recorded beside a count of one: the two must describe the same set.
      routeSets: ['/alpha', '/elsewhere'],
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, out)
    assert.match(out, /records 2 route\(s\) for zod\|direct; the baseline accepts 1/, out)
  })

  it('reports prefetch offenders as informational and does not fail on them', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 1 },
      routeSets: ['/alpha'],
      files: {
        'apps/web/src/components/Rows.tsx':
          "export function Rows({ items }) {\n  return items.map((i) => <Link href=\"/x\">{i}</Link>)\n}\n",
      },
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.equal(status, 0, out)
    assert.match(out, /route prefetch \(informational/, out)
    assert.match(out, /Rows\.tsx: 1 row link\(s\) let the default decide/, out)
    assert.match(out, /does not turn this check green/, out)
  })
})
