/**
 * The baseline-quantity write path, which is the half that records numbers.
 *
 * The check half has been exercised on every tree since it landed. The write half had no case of its
 * own, and it had the defect that matters: it advanced every entry's `measured` date to today
 * whether or not anything measured it, so one `--write` restamped 27 numbers that nobody had
 * re-run. The date and the command are in the file so a number can be traced to a measurement;
 * a date nothing measured is the opposite of that.
 *
 * Each case builds a fixture tree and runs the real script against it through
 * `LH_BASELINE_ROOT`, so what is tested is the script's behaviour and not a copy of it.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-baseline-quantity.mjs')
const today = new Date().toISOString().slice(0, 10)

/** A tree with a registry, the baseline files it names, and the measurer they point at. */
function fixture(entries, files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-baseline-'))
  mkdirSync(join(root, 'scripts'))
  writeFileSync(join(root, 'scripts', 'fixture-measurer.mjs'), '// a command that exists\n')
  writeFileSync(
    join(root, 'scripts', 'baseline-quantities.json'),
    JSON.stringify({ schemaVersion: 1, baselines: entries }, null, 2),
  )
  for (const [name, value] of Object.entries(files)) {
    writeFileSync(join(root, 'scripts', name), JSON.stringify(value, null, 2))
  }
  return root
}

const run = (root, ...args) => {
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, ...args], {
      encoding: 'utf8',
      env: { ...process.env, LH_BASELINE_ROOT: root },
    })
    return { code: 0, stdout }
  } catch (error) {
    return { code: error.status ?? 1, stdout: `${error.stdout ?? ''}${error.stderr ?? ''}` }
  }
}

const registryOf = (root) =>
  JSON.parse(readFileSync(join(root, 'scripts', 'baseline-quantities.json'), 'utf8')).baselines

const entry = (count, measured, extra = {}) => ({
  quantity: 'things',
  unit: 'things',
  shape: 'array',
  count,
  measuredBy: 'scripts/fixture-measurer.mjs',
  command: 'node scripts/fixture-measurer.mjs',
  measured,
  ...extra,
})

test('a count that changed is written, with the date it changed', () => {
  const root = fixture({ 'scripts/a-baseline.json': entry(3, '2026-01-01') }, {
    'a-baseline.json': ['one', 'two'],
  })
  const { code, stdout } = run(root, '--write')
  assert.equal(code, 0)
  assert.match(stdout, /3 -> 2 things/)
  const written = registryOf(root)['scripts/a-baseline.json']
  assert.equal(written.count, 2)
  assert.equal(written.measured, today)
})

test('an unchanged count keeps its date, because nothing measured it', () => {
  // The regression: `--write` used to stamp today on every entry whose date was not today.
  const root = fixture({ 'scripts/a-baseline.json': entry(2, '2026-01-01') }, {
    'a-baseline.json': ['one', 'two'],
  })
  const { code, stdout } = run(root, '--write')
  assert.equal(code, 0)
  assert.match(stdout, /no date was touched/)
  assert.equal(registryOf(root)['scripts/a-baseline.json'].measured, '2026-01-01')
})

test('--restamp moves the date of the entry it names, and only that one', () => {
  const root = fixture(
    {
      'scripts/a-baseline.json': entry(2, '2026-01-01'),
      'scripts/b-baseline.json': entry(2, '2026-02-02'),
    },
    { 'a-baseline.json': ['one', 'two'], 'b-baseline.json': ['one', 'two'] },
  )
  const { code, stdout } = run(root, '--restamp=scripts/b-baseline.json')
  assert.equal(code, 0)
  assert.match(stdout, /b-baseline\.json: count unchanged at 2 things/)
  const registry = registryOf(root)
  assert.equal(registry['scripts/a-baseline.json'].measured, '2026-01-01')
  assert.equal(registry['scripts/b-baseline.json'].measured, today)
})

test('--restamp of a file the registry does not know is refused', () => {
  const root = fixture({ 'scripts/a-baseline.json': entry(2, '2026-01-01') }, {
    'a-baseline.json': ['one', 'two'],
  })
  const { code, stdout } = run(root, '--restamp=scripts/typo-baseline.json')
  assert.equal(code, 1)
  assert.match(stdout, /names no entry/)
  assert.equal(registryOf(root)['scripts/a-baseline.json'].measured, '2026-01-01')
})

test('an entry with no command is refused, and nothing is written', () => {
  const root = fixture(
    { 'scripts/a-baseline.json': entry(3, '2026-01-01', { command: '' }) },
    { 'a-baseline.json': ['one', 'two'] },
  )
  const { code, stdout } = run(root, '--write')
  assert.equal(code, 1)
  assert.match(stdout, /COULD-NOT-RUN|no command/)
  assert.equal(registryOf(root)['scripts/a-baseline.json'].count, 3)
})

test('a baseline file with no entry is a finding, not a silent pass', () => {
  const root = fixture({}, { 'a-baseline.json': ['one', 'two'] })
  const { code, stdout } = run(root)
  assert.equal(code, 1)
  assert.match(stdout, /no entry in scripts\/baseline-quantities\.json/)
})
