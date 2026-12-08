import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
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
const CORE_PAGE =
  "import { b } from '@learning-hub/core/boards'\nexport default function P() {\n  return b\n}\n"
const CORE_MODULE = "import { z } from 'zod'\nexport const b = z\n"

function tree({
  pages = {},
  files = {},
  accepted,
  routeSets,
  packages = {},
  packageAccepted = { files: 1, importers: ['packages/core/src/boards.ts'] },
  coreModule = CORE_MODULE,
}) {
  const root = mkdtempSync(join(tmpdir(), 'lh-perf-'))
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  write('packages/core/src/perf/heavy-modules.json', JSON.stringify(HEAVY))
  if (coreModule) write('packages/core/src/boards.ts', coreModule)
  for (const [path, text] of Object.entries(packages)) write(path, text)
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
      packageImports: {
        generatedAt: '2026-12-07',
        accepted: [
          {
            pkg: 'zod',
            files: packageAccepted.files,
            importers: packageAccepted.importers,
            why: 'planted by this test',
          },
        ],
      },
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

  it('does not treat an on-demand import as an eager edge', () => {
    // The exclusion that says `import('x')` breaks the eager chain lives in the shape of FROM_RE
    // and BARE_RE, not in a named rule, and nothing tested it: a later edit to either regex - to
    // catch `export * from` spellings, say - would re-admit every route that lazy-loads a heavy
    // package as a finding, with nothing failing to say why. This case is the rule. The page
    // reaches zod only through an on-demand specifier, so the gate must report no zod finding.
    const ON_DEMAND_PAGE = [
      "const load = async () => (await import('zod')).z",
      'export default function P() {',
      '  return load',
      '}',
      '',
    ].join('\n')
    const root = tree({
      pages: { alpha: ON_DEMAND_PAGE },
      coreModule: 'export const b = 1\n',
      accepted: { routes: 0 },
      routeSets: [],
      packageAccepted: { files: 0, importers: [] },
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.match(out, /package tree: \d+ file\(s\)/, `the walk has to have run:\n${out}`)
    assert.doesNotMatch(out, /zod \(direct/, `an on-demand import is not an eager edge:\n${out}`)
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
    const root = tree({
      pages: { alpha: CORE_PAGE, beta: CORE_PAGE },
      accepted: { routes: 1 },
      routeSets: [],
    })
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

  it('counts a package file no route reaches, and passes when the count is accepted', () => {
    // `orphan.ts` is imported by nothing: the route walk cannot see it, which is the whole gap.
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 1 },
      routeSets: ['/alpha'],
      packages: { 'packages/core/src/orphan.ts': "import { z } from 'zod'\nexport const o = z\n" },
      packageAccepted: {
        files: 2,
        importers: ['packages/core/src/boards.ts', 'packages/core/src/orphan.ts'],
      },
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.match(out, /package tree: \d+ file\(s\) under \d+ packages\/\*\/src root\(s\)/, out)
    assert.match(out, /zod: 2 file\(s\) import it statically, accepted at 2/, out)
    assert.doesNotMatch(out, /^FAIL /m, out)
    assert.equal(status, 0, out)
  })

  it('fails when a package file nothing imports starts importing a heavy package, and names it', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 1 },
      routeSets: ['/alpha'],
      packages: { 'packages/core/src/orphan.ts': "import { z } from 'zod'\nexport const o = z\n" },
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, out)
    assert.match(
      out,
      /FAIL zod grew past its accepted package-tree reach: 2 file\(s\), accepted at 1\./,
      out,
    )
    assert.match(
      out,
      /joined: packages\/core\/src\/orphan\.ts/,
      `the file that joined has to be named:\n${out}`,
    )
  })

  it('treats an empty package scan as a broken root, not a clean tree', () => {
    // No `.ts` file under packages/*/src at all: the walk reads nothing, which must never be a pass.
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 0 },
      routeSets: [],
      coreModule: false,
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, out)
    assert.match(out, /FAIL the package scan read no files/, out)
    assert.doesNotMatch(out, /^ok: /m, out)
  })

  it('refuses to write a baseline from an empty package scan', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 0 },
      routeSets: [],
      coreModule: false,
    })
    const before = readFileSync(join(root, 'scripts/perf-eager-baseline.json'), 'utf8')
    const { status } = run(root, ['--write-baseline'])
    const after = readFileSync(join(root, 'scripts/perf-eager-baseline.json'), 'utf8')
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, 'an empty scan must not exit 0')
    assert.equal(after, before, 'the baseline must be left exactly as it was')
  })

  it('writes the package-tree section with the count and the sorted list', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 1 },
      routeSets: ['/alpha'],
      packages: {
        'packages/core/src/a-orphan.ts': "import { z } from 'zod'\nexport const o = z\n",
      },
    })
    const { status, out } = run(root, ['--write-baseline'])
    const written = JSON.parse(readFileSync(join(root, 'scripts/perf-eager-baseline.json'), 'utf8'))
    rmSync(root, { recursive: true })
    assert.equal(status, 0, out)
    assert.equal(written.packageImports.accepted.length, 1, out)
    assert.equal(written.packageImports.accepted[0].files, 2, out)
    assert.deepEqual(written.packageImports.accepted[0].importers, [
      'packages/core/src/a-orphan.ts',
      'packages/core/src/boards.ts',
    ])
  })

  it('does not charge a route for a clause that only binds types with the inline modifier', () => {
    // `import { type B }` is erased before the bundle, so the route downloads nothing. Measured
    // 2026-12-08: the check read this spelling as a static import and reported 234 routes as
    // reaching zod, one line of FeynmanExplanationCard.tsx among them.
    const root = tree({
      pages: {
        alpha:
          "import { type B } from '@learning-hub/core/boards'\nexport default function P() {\n  return null\n}\n",
      },
      accepted: { routes: 0 },
      routeSets: [],
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.doesNotMatch(out, /zod \(direct/, `a type-only clause must not reach zod:\n${out}`)
    assert.doesNotMatch(out, /^FAIL /m, out)
    assert.equal(status, 0, out)
  })

  it('still charges a clause that binds one value beside a type', () => {
    const root = tree({
      pages: {
        alpha:
          "import { type B, b } from '@learning-hub/core/boards'\nexport default function P() {\n  return b\n}\n",
      },
      accepted: { routes: 0 },
      routeSets: [],
    })
    const { status, out } = run(root)
    rmSync(root, { recursive: true })
    assert.match(out, /zod \(direct/, `a clause that binds a value has to be charged:\n${out}`)
    assert.notEqual(status, 0, out)
  })

  it('reports prefetch offenders as informational and does not fail on them', () => {
    const root = tree({
      pages: { alpha: CORE_PAGE },
      accepted: { routes: 1 },
      routeSets: ['/alpha'],
      files: {
        'apps/web/src/components/Rows.tsx':
          'export function Rows({ items }) {\n  return items.map((i) => <Link href="/x">{i}</Link>)\n}\n',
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
