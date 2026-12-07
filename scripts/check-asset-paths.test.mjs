/**
 * The asset-path gate has to fire on the defect it exists to catch. A gate that only ever reads a
 * tree that passes is a report, not a gate, so every case below plants its input: the clean tree
 * passes (the control, so a pass here means something), `/icons/icon-192.png` fails while
 * `/icon-192.png` passes in the same tree, and the shapes the header says are out of scope are
 * pinned so a later change cannot widen the gate by accident.
 *
 * The one control line: the `return 1` inside `if (kept.length > 0)` in `main` of
 * scripts/check-asset-paths.mjs. Delete it and the gate prints its finding and exits 0, which is
 * exactly the failure this test exists to catch. Every other line can change without turning the
 * planted case green.
 *
 * Run: node --test scripts/check-asset-paths.test.mjs
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { isAssetLiteral, literals, pathOf } from './check-asset-paths.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(HERE, 'check-asset-paths.mjs')

function scratch(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-asset-paths-'))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(root) {
  const result = spawnSync(process.execPath, [SCRIPT], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
  })
  return { code: result.status, out: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

/** A tree that ships one icon, so a pass and a finding can be told apart on the same tree. */
function tree(source) {
  return {
    'apps/web/public/icon-192.png': 'not really a png',
    'apps/web/src/lib/share.ts': source,
  }
}

test('the control: a literal that names a file in public/ passes', () => {
  const root = scratch(tree(`export const icon = '/icon-192.png'\n`))
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
    assert.match(out, /1 root-absolute asset literal\(s\) in 1 file\(s\)/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the planted defect: /icons/icon-192.png names no file and fails', () => {
  const root = scratch(
    tree(`export const icon = '/icons/icon-192.png'\nexport const badge = '/icon-192.png'\n`),
  )
  try {
    const { code, out } = run(root)
    assert.equal(code, 1, out)
    assert.match(out, /apps\/web\/src\/lib\/share\.ts:1: \/icons\/icon-192\.png/)
    assert.match(out, /1 root-absolute asset literal\(s\) name no file/)
    // The right path in the same file is not a finding, so the gate names the defect and not the file.
    assert.doesNotMatch(out, /:2: \/icon-192\.png/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a query or fragment is stripped before the file is looked up', () => {
  const root = scratch({
    'apps/web/public/icon.svg': '<svg/>',
    'apps/web/src/a.ts': `export const a = '/icon.svg?v=2'\nexport const b = '/icon.svg#top'\n`,
  })
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a path inside a comment is not a path the app serves', () => {
  const root = scratch(tree(`// the old path was /icons/icon-192.png\nexport const x = 1\n`))
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
    assert.match(out, /0 root-absolute asset literal/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the out-of-scope shapes stay out: a built path, a route, a suggested filename', () => {
  const root = scratch(
    tree(
      [
        'const name = "icon"',
        'export const built = `/icons/${name}.png`',
        "export const joined = '/icons/' + name + '.png'",
        "export const route = '/capture/share'",
        'export const placeholder = "/learning-hub-sync.json"',
        "export const relative = './icon-192.png'",
        "export const remote = 'https://example.com/icon-192.png'",
        '',
      ].join('\n'),
    ),
  )
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
    assert.match(out, /0 root-absolute asset literal/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('an allowlisted literal passes and is printed, with its reason', () => {
  const root = scratch({
    ...tree(`export const legacy = '/icons/legacy.png'\n`),
    'scripts/asset-paths-allow.json': JSON.stringify({
      note: 'URLs a route answers instead of public/.',
      entries: [
        {
          literal: '/icons/legacy.png',
          reason: 'apps/web/app/icons/route.ts answers this path from the icon registry',
        },
      ],
    }),
  })
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
    assert.match(out, /suppressed apps\/web\/src\/lib\/share\.ts:1: \/icons\/legacy\.png/)
    assert.match(out, /\(1 allowlisted\)/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('an allowlist entry with no reason fails the run', () => {
  const root = scratch({
    ...tree(`export const legacy = '/icons/legacy.png'\n`),
    'scripts/asset-paths-allow.json': JSON.stringify({
      entries: [{ literal: '/icons/legacy.png' }],
    }),
  })
  try {
    const { code, out } = run(root)
    assert.equal(code, 1, out)
    assert.match(out, /carries no reason/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('an allowlist entry that matches nothing fails the run', () => {
  const root = scratch({
    ...tree(`export const icon = '/icon-192.png'\n`),
    'scripts/asset-paths-allow.json': JSON.stringify({
      entries: [
        {
          literal: '/icons/gone.png',
          reason: 'apps/web/app/icons/route.ts answers this path from the icon registry',
        },
      ],
    }),
  })
  try {
    const { code, out } = run(root)
    assert.equal(code, 1, out)
    assert.match(out, /matched nothing in this run/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a tree with no public folder is COULD-NOT-RUN, not a pass', () => {
  const root = scratch({ 'apps/web/src/a.ts': `export const a = '/icon-192.png'\n` })
  try {
    const { code, out } = run(root)
    assert.equal(code, 2, out)
    assert.match(out, /could not run/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a tree with no source file is COULD-NOT-RUN, not a pass', () => {
  const root = scratch({ 'apps/web/public/icon-192.png': 'not really a png' })
  try {
    const { code, out } = run(root)
    assert.equal(code, 2, out)
    assert.match(out, /could not run/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the scanner reads a quoted path and skips an interpolated one', () => {
  const found = literals(`const a = '/icon.svg'\nconst b = \`/icons/\${name}.png\`\n// '/x.png'\n`)
  assert.deepEqual(
    found.map((literal) => [literal.value, literal.dynamic]),
    [
      ['/icon.svg', false],
      ['/icons/${name}.png', true],
    ],
  )
})

test('the extension list decides, and a route has none', () => {
  assert.equal(isAssetLiteral('/icon-192.png'), true)
  assert.equal(isAssetLiteral('/fonts/inter.woff2'), true)
  assert.equal(isAssetLiteral('/capture/share'), false)
  assert.equal(isAssetLiteral('/learning-hub-sync.json'), false)
  assert.equal(isAssetLiteral('//cdn.example.com/a.png'), false)
  assert.equal(isAssetLiteral('/icon 192.png'), false)
  assert.equal(pathOf('/icon.svg?v=2#top'), '/icon.svg')
})
