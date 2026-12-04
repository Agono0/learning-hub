// Run: node --test scripts/update-manifest.test.mjs
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  symlinkSync,
  readFileSync,
  readdirSync,
  lstatSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { unzipSync } from 'fflate'
import {
  MAX_PATCHES,
  hashTree,
  diffManifests,
  buildPatchBundle,
  sha256Hex,
  derivePatchBaseUrl,
  generateManifest,
  writeOutputs,
  parseArgs,
  validateOpts,
  validateAndroidPackages,
  main,
} from './update-manifest.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'update-manifest-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = join(root, 'tree')
  mkdirSync(dir)
  const write = (path, value) => {
    const target = join(dir, path)
    mkdirSync(join(target, '..'), { recursive: true })
    writeFileSync(target, value)
  }
  return { root, dir, write }
}

const hash = (text) => createHash('sha256').update(text).digest('hex')
const baseOptions = (dir, extra = {}) => ({
  dir,
  version: '2.0.0',
  buildSha: 'abcdef1234567890',
  minNativeVersion: '1.0.0',
  fullPackageUrl: 'https://example.test/releases/app.zip',
  createdAt: '2026-12-01T00:00:00.000Z',
  ...extra,
})

test('hashTree streams content, sorts paths, uses forward slashes, and skips only root version.json', async (t) => {
  const { dir, write } = fixture(t)
  write('z.txt', 'z')
  write('dir/a.txt', 'alpha')
  write('dir/version.json', 'nested')
  write('version.json', 'volatile')
  const entries = await hashTree(dir)
  assert.deepEqual(
    entries.map((entry) => entry.path),
    ['dir/a.txt', 'dir/version.json', 'z.txt'],
  )
  assert.deepEqual(entries[0], { path: 'dir/a.txt', sha256: hash('alpha'), size: 5 })
})

test('hashTree skips symlinks, including a symlinked directory, and rejects an empty export', async (t) => {
  const { root, dir, write } = fixture(t)
  const outside = join(root, 'outside')
  mkdirSync(outside)
  writeFileSync(join(outside, 'secret.txt'), 'not-hashed')
  write('real.txt', 'ok')
  symlinkSync(join(outside, 'secret.txt'), join(dir, 'file-link'))
  symlinkSync(outside, join(dir, 'dir-link'), 'dir')
  assert.deepEqual(
    (await hashTree(dir)).map((entry) => entry.path),
    ['real.txt'],
  )
  const empty = join(root, 'empty')
  mkdirSync(empty)
  await assert.rejects(() => hashTree(empty), /No files found/)
})

test('diffManifests compares exact paths, hashes, and sizes but does not report deletions', () => {
  const old = {
    files: [
      { path: 'a', sha256: 'old', size: 1 },
      { path: 'gone', sha256: 'x', size: 1 },
    ],
  }
  const next = [
    { path: 'a', sha256: 'old', size: 1 },
    { path: 'b', sha256: 'new', size: 2 },
    { path: 'A', sha256: 'old', size: 1 },
  ]
  assert.deepEqual(diffManifests(old, next), [next[1], next[2]])
  assert.deepEqual(diffManifests({}, next), next)
})

test('patch bundles contain only requested in-tree files and reject hostile paths and symlinks', async (t) => {
  const { root, dir, write } = fixture(t)
  write('a.txt', 'A')
  write('nested/b.txt', 'B')
  const bytes = await buildPatchBundle(dir, [{ path: 'nested/b.txt' }])
  const zip = unzipSync(bytes)
  assert.deepEqual(Object.keys(zip), ['nested/b.txt'])
  assert.equal(Buffer.from(zip['nested/b.txt']).toString(), 'B')
  for (const path of [
    '../outside',
    '/etc/passwd',
    'nested/../a.txt',
    'a//b',
    'bad\\path',
    'nul\u0000path',
  ]) {
    await assert.rejects(() => buildPatchBundle(dir, [{ path }]), /Suspicious path|Path escapes/)
  }
  const outside = join(root, 'outside.txt')
  writeFileSync(outside, 'outside')
  symlinkSync(outside, join(dir, 'link.txt'))
  await assert.rejects(() => buildPatchBundle(dir, [{ path: 'link.txt' }]), /not a regular file/)
  await assert.rejects(() => buildPatchBundle(dir, []), /empty patch bundle/)
  assert.ok((await buildPatchBundle(dir, [], { allowEmpty: true })).length > 0)
})

test('hash helpers and patch-base derivation are stable', () => {
  assert.equal(sha256Hex(Buffer.from('abc')), hash('abc'))
  assert.equal(
    derivePatchBaseUrl('https://example.test/releases/app.zip'),
    'https://example.test/releases/',
  )
  assert.equal(derivePatchBaseUrl('https://example.test'), null)
})

test('generateManifest validates values, caps previous manifests, and skips unchanged builds', async (t) => {
  const { root, dir, write } = fixture(t)
  write('index.html', 'current')
  const previous = join(root, 'previous.json')
  writeFileSync(
    previous,
    JSON.stringify({
      version: '1.0.0',
      files: [{ path: 'index.html', sha256: hash('current'), size: 7 }],
    }),
  )
  const identical = await generateManifest(baseOptions(dir, { prev: [previous] }))
  assert.equal(identical.manifest.patches.length, 0)
  assert.equal(identical.manifest.files[0].size, 7)
  assert.equal(identical.manifest.createdAt, '2026-12-01T00:00:00.000Z')
  assert.equal(MAX_PATCHES, 5)
  for (const options of [
    { buildSha: 'short' },
    { fullPackageUrl: 'http://example.test/a.zip' },
    { channel: 'canary' },
    { fullPackageSize: 0 },
  ])
    await assert.rejects(() => generateManifest(baseOptions(dir, options)))
})

test('duplicate previous versions get distinct patch names and same bytes have stable digest', async (t) => {
  const { root, dir, write } = fixture(t)
  write('index.html', 'next')
  const prevA = join(root, 'prev-a.json')
  const prevB = join(root, 'prev-b.json')
  for (const path of [prevA, prevB])
    writeFileSync(path, JSON.stringify({ version: '1.0.0', files: [] }))
  const result = await generateManifest(baseOptions(dir, { prev: [prevA, prevB] }))
  assert.equal(result.patchArtifacts.length, 2)
  assert.notEqual(result.patchArtifacts[0].filename, result.patchArtifacts[1].filename)
  assert.match(result.patchArtifacts[1].filename, /-[0-9a-f]{12}-1\.zip$/)
  assert.equal(result.manifest.patches[1].sha256, result.manifest.patches[0].sha256)
})

test('deletion-only patch has an empty zip payload; at most five predecessors are used', async (t) => {
  const { root, dir, write } = fixture(t)
  write('keep.txt', 'same')
  const prev = []
  for (let i = 0; i < 6; i++) {
    const path = join(root, `prev-${i}.json`)
    writeFileSync(
      path,
      JSON.stringify({
        version: `v${i}`,
        files: [
          { path: 'keep.txt', sha256: hash('same'), size: 4 },
          { path: 'deleted.txt', sha256: hash('gone'), size: 4 },
        ],
      }),
    )
    prev.push(path)
  }
  const result = await generateManifest(baseOptions(dir, { prev }))
  assert.equal(result.patchArtifacts.length, MAX_PATCHES)
  assert.equal(Object.keys(unzipSync(result.patchArtifacts[0].bytes)).length, 0)
})

test('writeOutputs writes local output with manifest last and keeps JSON formatting', async (t) => {
  const { root } = fixture(t)
  const output = join(root, 'out/manifest.json')
  const result = {
    manifest: { manifestVersion: 1, version: 'v2', patches: [] },
    patchArtifacts: [{ filename: 'patch.zip', bytes: Buffer.from('zip') }],
  }
  assert.equal(await writeOutputs(output, result), resolve(output))
  assert.equal(readFileSync(join(root, 'out/patch.zip'), 'utf8'), 'zip')
  assert.equal(readFileSync(output, 'utf8'), `${JSON.stringify(result.manifest, null, 2)}\n`)
  assert.deepEqual(readdirSync(join(root, 'out')).sort(), ['manifest.json', 'patch.zip'])
})

test('writeOutputs rolls prior local state back if a patch install fails', async (t) => {
  const { root } = fixture(t)
  const outDir = join(root, 'out')
  mkdirSync(outDir)
  const output = join(outDir, 'manifest.json')
  const patch = join(outDir, 'patch.zip')
  writeFileSync(output, 'old manifest')
  mkdirSync(patch) // Makes rename of the new patch to this path fail.
  const result = {
    manifest: { version: 'new' },
    patchArtifacts: [{ filename: 'patch.zip', bytes: Buffer.from('new patch') }],
  }
  await assert.rejects(() => writeOutputs(output, result))
  assert.equal(readFileSync(output, 'utf8'), 'old manifest')
  assert.equal(lstatSync(patch).isDirectory(), true)
  assert.deepEqual(readdirSync(outDir).sort(), ['manifest.json', 'patch.zip'])
})

test('parseArgs handles equals/repeated prev and fails invalid or missing flags early', () => {
  const parsed = parseArgs([
    '--dir=/tmp/tree',
    '--prev',
    'one.json',
    '--prev=two.json',
    '--requires-native',
    'true',
  ])
  assert.deepEqual(parsed.prev, ['one.json', 'two.json'])
  assert.equal(parsed.requiresNative, true)
  assert.equal(parseArgs(['--requires-native']).requiresNative, true)
  assert.equal(parseArgs(['--requires-native=false']).requiresNative, false)
  assert.throws(() => parseArgs(['--nope']), /Unknown option/)
  assert.throws(() => parseArgs(['--dir']), /Missing value/)
  assert.throws(() => parseArgs(['--channel', 'night']), /Invalid channel/)
  assert.throws(() => parseArgs(['--build-sha', 'x']), /7–40 characters/)
  assert.throws(() => parseArgs(['--full-package-url', 'http://example.test/a']), /https/)
  assert.throws(() => parseArgs(['--requires-native', 'yes']), /must be true or false/)
  assert.throws(() => validateOpts(parseArgs(['--dir', 'tree'])), /Missing required option/)
})

test('Android package map validates all entries and returns a clean null-prototype object', () => {
  const packages = {
    'android-arm64-v8a': {
      url: 'https://example.test/a.apk',
      sha256: 'a'.repeat(64),
      size: 42,
      extra: true,
    },
  }
  const clean = validateAndroidPackages(packages)
  assert.equal(Object.getPrototypeOf(clean), null)
  assert.deepEqual(clean['android-arm64-v8a'], {
    url: packages['android-arm64-v8a'].url,
    sha256: 'a'.repeat(64),
    size: 42,
  })
  for (const value of [
    null,
    [],
    { bad: {} },
    { 'android-a': null },
    { 'android-a': { url: 'http://x', sha256: 'a'.repeat(64), size: 1 } },
    { 'android-a': { url: 'https://x', sha256: 'A'.repeat(64), size: 1 } },
    { 'android-a': { url: 'https://x', sha256: 'a'.repeat(64), size: 0 } },
  ]) {
    assert.throws(() => validateAndroidPackages(value))
  }
})

test('main writes only local temp artifacts and reports the output summary', async (t) => {
  const { root, dir, write } = fixture(t)
  write('app.txt', 'local')
  const out = join(root, 'result/manifest.json')
  const lines = []
  const oldLog = console.log
  console.log = (line) => lines.push(line)
  t.after(() => {
    console.log = oldLog
  })
  const result = await main([
    '--dir',
    dir,
    '--out',
    out,
    '--version',
    'v1',
    '--build-sha',
    'abcdef0',
    '--min-native-version',
    '1',
    '--full-package-url',
    'https://example.test/app.zip',
  ])
  assert.equal(result.outPath, out)
  assert.equal(
    lines.some((line) => line.startsWith('manifest: v1')),
    true,
  )
  assert.ok(lines.some((line) => line.includes('no changed files')))
})
