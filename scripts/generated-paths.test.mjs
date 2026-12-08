import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const here = dirname(fileURLToPath(import.meta.url))
const root = dirname(here)
const manifest = JSON.parse(readFileSync(join(here, 'generated-paths.json'), 'utf8'))
const entries = manifest.files

test('every entry names a generator that exists and mentions the path it is said to write', () => {
  for (const entry of entries) {
    const generator = join(root, entry.generator)
    assert.ok(existsSync(generator), `${entry.generator} does not exist`)
    const source = readFileSync(generator, 'utf8')
    // The anchor is the last segment, without the pattern or directory syntax: a generator that
    // renames its output fails here instead of leaving a stale entry that silently stops matching.
    const anchor = entry.path.replace(/\/$/, '').split('/').pop().replace(/\*/g, '')
    assert.ok(
      source.includes(anchor),
      `${entry.generator} does not mention "${anchor}", so ${entry.path} is not its output any more`,
    )
  }
})

test('every listed path exists', () => {
  for (const entry of entries) {
    if (entry.path.includes('*')) continue
    assert.ok(
      existsSync(join(root, entry.path)),
      `${entry.path} is listed as generated but is not in the tree`,
    )
  }
})

test('a file that names its own generator is in the list', () => {
  // Best effort by design: `gate-map.json` names no generator in the file, so an explicit entry is
  // the only thing that covers it. This test is the other direction - a new generated file that does
  // say who wrote it cannot be added without also being excluded from the line-count rule.
  const found = execFileSync(
    'git',
    ['grep', '-l', '-E', '(GENERATED|Generated) by scripts/', '--', '*.json', '*.ts', '*.md'],
    {
      cwd: root,
      encoding: 'utf8',
    },
  )
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  assert.ok(
    found.length >= 2,
    `expected the scan to find the known generated files, found ${found.length}`,
  )
  const covered = (file) =>
    entries.some((entry) => {
      if (entry.path.endsWith('/')) return file.startsWith(entry.path)
      if (!entry.path.includes('*')) return file === entry.path
      const pattern = entry.path
        .split('**')
        .map((part) =>
          part
            .split('*')
            .map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join('[^/]*'),
        )
        .join('.*')
      return new RegExp(`^${pattern}$`).test(file)
    })
  const missing = found.filter((file) => !covered(file))
  assert.deepEqual(
    missing,
    [],
    `these files name their generator but are not listed in generated-paths.json: ${missing.join(', ')}`,
  )
})

test('a hand-written lane catalog is not claimed as generated', () => {
  // The generator writes the five registry files and nothing else; the 600-odd catalog files beside
  // them are written by hand. A directory entry here takes every one of those out of the deletion
  // guard and out of the collision note in the same line, which is what it did until this test.
  const dir = 'packages/core/src/i18n/catalogs/lanes'
  const oneHandWritten = readdirSync(join(root, dir)).find(
    (file) => file.endsWith('.ts') && !entries.some((entry) => entry.path === `${dir}/${file}`),
  )
  assert.ok(
    oneHandWritten,
    `every file in ${dir} is claimed as generated; the generator writes five`,
  )
  const handWritten = `${dir}/${oneHandWritten}`
  const covered = entries.filter((entry) =>
    entry.path.endsWith('/') ? handWritten.startsWith(entry.path) : entry.path === handWritten,
  )
  assert.deepEqual(
    covered.map((entry) => entry.generator),
    [],
    'a hand-written lane catalog is claimed as generated',
  )
  // The five the generator does write, one exact path each.
  assert.deepEqual(
    entries
      .filter((entry) => entry.generator === 'scripts/gen-lane-catalogs.mjs')
      .map((entry) => entry.path)
      .sort(),
    [
      'packages/core/src/i18n/catalogs/lanes/ar-lanes.ts',
      'packages/core/src/i18n/catalogs/lanes/en-lanes.ts',
      'packages/core/src/i18n/catalogs/lanes/files.ts',
      'packages/core/src/i18n/catalogs/lanes/lane-loaders.d.ts',
      'packages/core/src/i18n/catalogs/lanes/lane-loaders.mjs',
    ],
  )
})

test('the entries that are directories are directories', () => {
  for (const entry of entries) {
    if (!entry.path.endsWith('/')) continue
    const path = join(root, entry.path)
    assert.ok(
      existsSync(path) && statSync(path).isDirectory(),
      `${entry.path} is listed as a generated directory`,
    )
  }
})
