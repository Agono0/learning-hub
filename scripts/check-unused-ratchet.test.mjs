import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  TEST_FACING_LIMIT,
  acceptedFileProblems,
  compare,
  importsSymbol,
  parseSummary,
  testFacingLimitProblem,
  testFacingProblems,
  withoutAcceptedFiles,
  withoutTestFacing,
} from './check-unused-ratchet.mjs'

test('reads the counts knip prints, and only those lines', () => {
  const text = [
    'Unused files (554)',
    'apps/web/src/lib/utils.ts',
    'Unused dependencies (9)',
    'Unused exports (1509)',
    'Unused exported types (443)',
    'Duplicate exports (51)',
    'Configuration hints (2)',
  ].join('\n')
  assert.deepEqual(parseSummary(text), {
    'Unused files': 554,
    'Unused dependencies': 9,
    'Unused exports': 1509,
    'Unused exported types': 443,
    'Duplicate exports': 51,
    'Configuration hints': 2,
  })
})

test('a file line is not a category, whatever it contains', () => {
  assert.deepEqual(parseSummary('apps/web/src/components/Foo (2).tsx'), {})
})

test('a category at its ceiling is not a failure', () => {
  const rows = compare({ 'Unused files': 554 }, { 'Unused files': 554 })
  assert.deepEqual(rows, [{ name: 'Unused files', now: 554, was: 554, state: 'same' }])
})

test('one more finding in a category fails it', () => {
  const rows = compare(
    { 'Unused files': 555, 'Unused exports': 10 },
    { 'Unused files': 554, 'Unused exports': 10 },
  )
  assert.deepEqual(
    rows.filter((row) => row.state === 'up'),
    [{ name: 'Unused files', now: 555, was: 554, state: 'up' }],
  )
})

test('a decrease is welcome, not a failure, and says so', () => {
  const rows = compare({ 'Duplicate exports': 46 }, { 'Duplicate exports': 51 })
  assert.deepEqual(rows, [{ name: 'Duplicate exports', now: 46, was: 51, state: 'down' }])
})

test('a category the ceiling has never seen starts from zero, so it cannot slip in', () => {
  const rows = compare({ 'Unresolved imports': 1 }, { 'Unused files': 554 })
  assert.deepEqual(
    rows.filter((row) => row.state === 'up'),
    [{ name: 'Unresolved imports', now: 1, was: 0, state: 'up' }],
  )
})

test('a category that stops being reported counts as zero, not as missing', () => {
  const rows = compare({}, { 'Unused files': 554 })
  assert.deepEqual(rows, [{ name: 'Unused files', now: 0, was: 554, state: 'down' }])
})

test('an import counts whether it is one line or several', () => {
  const oneLine = "import { digestWhenLabel, isWorkspaceId } from '@/components/NotificationDigest'"
  const wrapped =
    "import {\n  PALETTE_MODES,\n  initialThemeChoice,\n} from '../src/lib/theme-mode'"
  assert.equal(importsSymbol(oneLine, 'isWorkspaceId'), true)
  assert.equal(importsSymbol(wrapped, 'initialThemeChoice'), true)
  assert.equal(importsSymbol(wrapped, 'PALETTE_MODES'), true)
})

test('a symbol the file mentions without importing does not count as a reader', () => {
  const source =
    "import { a } from './a'\n// isWorkspaceId is tested elsewhere\nconst x = 'isWorkspaceId'"
  assert.equal(importsSymbol(source, 'isWorkspaceId'), false)
})

test('a test-facing entry is accepted when the named test imports the symbol', () => {
  const entries = {
    'apps/web/src/lib/theme-mode.ts::initialThemeChoice': 'apps/web/tests/theme-palettes.test.ts',
  }
  const read = (path) =>
    path === 'apps/web/tests/theme-palettes.test.ts'
      ? "import { initialThemeChoice } from '../src/lib/theme-mode'"
      : null
  assert.deepEqual(testFacingProblems(entries, read), [])
})

test('an entry naming a glob, a directory or a missing file is refused', () => {
  const key = 'apps/web/src/lib/theme-mode.ts::initialThemeChoice'
  const glob = testFacingProblems({ [key]: 'apps/web/tests/*.test.ts' }, () => '')
  const dir = testFacingProblems({ [key]: 'apps/web/tests/' }, () => '')
  const missing = testFacingProblems({ [key]: 'apps/web/tests/nope.test.ts' }, () => null)
  assert.equal(glob.length, 1)
  assert.match(glob[0], /directory or a glob/)
  assert.equal(dir.length, 1)
  assert.equal(missing.length, 1)
  assert.match(missing[0], /is not a file/)
})

test('an entry whose test stopped importing the symbol fails, rather than silently counting', () => {
  const entries = {
    'apps/web/src/lib/theme-mode.ts::initialThemeChoice': 'apps/web/tests/theme-palettes.test.ts',
  }
  const problems = testFacingProblems(
    entries,
    () => "import { PALETTE_MODES } from '../src/lib/theme-mode'",
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /outlived its reason/)
})

test('a key that is not file::symbol is refused', () => {
  assert.equal(
    testFacingProblems({ initialThemeChoice: 'apps/web/tests/theme-palettes.test.ts' }, () => '')
      .length,
    1,
  )
  assert.equal(testFacingProblems({ 'a.ts::b::c': 'apps/web/tests/x.test.ts' }, () => '').length, 1)
})

test('test-facing exports come out of the unused export count and nothing else moves', () => {
  const counts = { 'Unused exports': 1518, 'Unused files': 560 }
  const entries = { 'a.ts::one': 't.test.ts', 'b.ts::two': 't.test.ts' }
  assert.deepEqual(withoutTestFacing(counts, entries), {
    'Unused exports': 1516,
    'Unused files': 560,
  })
  assert.deepEqual(withoutTestFacing(counts, {}), counts)
})

test('the list itself is the finding once it is past a handful', () => {
  const many = Object.fromEntries(
    Array.from({ length: TEST_FACING_LIMIT + 1 }, (_, i) => [`a.ts::s${i}`, 't.test.ts']),
  )
  const few = Object.fromEntries(
    Array.from({ length: TEST_FACING_LIMIT }, (_, i) => [`a.ts::s${i}`, 't.test.ts']),
  )
  assert.equal(testFacingLimitProblem(few), null)
  assert.match(testFacingLimitProblem(many), /past the handful/)
})

test('a known orphan is accepted when it names a file and the issue that tracks it', () => {
  const entries = { 'apps/web/src/components/FlowStatePanel.tsx': '#4982' }
  assert.deepEqual(
    acceptedFileProblems(entries, () => true),
    [],
  )
})

test('a known orphan whose file is gone fails, rather than outliving it', () => {
  const entries = { 'apps/web/src/components/FlowStatePanel.tsx': '#4982' }
  const problems = acceptedFileProblems(entries, () => false)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /the file is gone/)
})

test('a known orphan names one file and a real issue number', () => {
  const key = 'apps/web/src/components/FlowStatePanel.tsx'
  assert.equal(acceptedFileProblems({ [key]: 'ticket 4982' }, () => true).length, 1)
  assert.equal(acceptedFileProblems({ [key]: '#4982' }, () => true).length, 0)
  assert.equal(acceptedFileProblems({ 'apps/web/src/*.tsx': '#4982' }, () => true).length, 1)
  assert.equal(acceptedFileProblems({ 'apps/web/src/': '#4982' }, () => true).length, 1)
})

test('known orphans come out of the unused file count and nothing else moves', () => {
  const counts = { 'Unused files': 560, 'Unused exports': 1516 }
  const entries = { 'a.tsx': '#1' }
  assert.deepEqual(withoutAcceptedFiles(counts, entries), {
    'Unused files': 559,
    'Unused exports': 1516,
  })
  assert.deepEqual(withoutAcceptedFiles(counts, {}), counts)
})
