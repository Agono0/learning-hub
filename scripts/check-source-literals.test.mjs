/**
 * The gate has to fire on the thing it exists to catch. A gate that only ever reads code that
 * passes is a report, not a gate, so the cases below plant the input rather than describing it:
 * a clean tree passes (the control, so a pass here means something), a planted hardcoded sentence
 * fails, and a failed `git` read says so on stdout and still reads the tree instead of passing
 * silently.
 *
 * The one control line: the `return 1` inside `if (findings.length > 0)` at the end of `main` in
 * scripts/check-source-literals.mjs. Delete that line and the gate prints its findings and exits 0,
 * which is exactly the failure this test exists to catch. Every other line can change without
 * turning the planted case green.
 *
 * Run: node --test scripts/check-source-literals.test.mjs
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  changedSourceLines,
  findingsFor,
  isHardcodedCopy,
  literalsOnLine,
} from './check-source-literals.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(HERE, 'check-source-literals.mjs')

function scratch(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-source-literals-'))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(root, extraEnv = {}) {
  const result = spawnSync(process.execPath, [SCRIPT], {
    env: { ...process.env, LH_GATE_ROOT: root, ...extraEnv },
    encoding: 'utf8',
    cwd: HERE,
  })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

/** A source file that keys its copy, which is the shape the gate must accept. */
const CLEAN = {
  'apps/web/src/Ok.tsx':
    "import { useAppTranslator } from '@/lib/use-app-translator'\nexport function Ok() {\n  const { t } = useAppTranslator()\n  return <p title={t('ok.title')}>{t('ok.body')}</p>\n}\n",
}

/** A source file with one sentence of English in it, which is the shape the gate must refuse. */
const PLANTED = {
  'apps/web/src/Bad.tsx': 'export function Bad() {\n  return <p>Save your changes before you leave.</p>\n}\n',
}

function brokenGitEnv() {
  const dir = mkdtempSync(join(tmpdir(), 'lh-source-literals-nogit-'))
  writeFileSync(join(dir, 'git'), '#!/bin/sh\necho "fatal: simulated" >&2\nexit 128\n')
  chmodSync(join(dir, 'git'), 0o755)
  return { dir, env: { PATH: `${dir}${delimiter}${process.env.PATH}` } }
}

test('a clean tree passes (the control)', () => {
  const root = scratch(CLEAN)
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
})

test('a planted hardcoded sentence exits non-zero and names the file', () => {
  const root = scratch({ ...CLEAN, ...PLANTED })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, `the gate printed a finding and exited 0:\n${out}`)
  assert.match(out, /Bad\.tsx:2/)
})

test('a failed git read says so and still reads the tree', () => {
  const { dir, env } = brokenGitEnv()
  const root = scratch({ ...CLEAN, ...PLANTED })
  const { status, out } = run(root, env)
  rmSync(root, { recursive: true })
  rmSync(dir, { recursive: true })
  assert.match(out, /git did not answer/)
  assert.notEqual(status, 0, `a broken git read as nothing to report:\n${out}`)
})

test('a sentence is copy and a class list is not', () => {
  assert.equal(isHardcodedCopy('Save your changes before you leave.'), true)
  assert.equal(isHardcodedCopy('Card 1 of 9'), true)
  assert.equal(isHardcodedCopy('text-sm font-medium text-secondary'), false)
  assert.equal(isHardcodedCopy('Save'), false)
  assert.equal(isHardcodedCopy('{n} due'), false)
  assert.equal(isHardcodedCopy("t('ok.title')"), false)
  assert.equal(isHardcodedCopy('https://example.com/a b'), false)
})

test('a class list behind a Tailwind arbitrary variant is not copy', () => {
  // The three lines that had to be hoisted into a module constant to get past this gate, verbatim
  // from the touch-target sweep (AdaptiveExamStudio:455, ConstellationStudio:663 and :679). The
  // coarse-pointer floor is a bracketed variant, which is the shape the class-list test missed.
  const lines = [
    "                  'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 h-6 text-xs font-semibold [@media(pointer:coarse)]:min-h-11 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',",
    "                  'flex items-center gap-1.5 rounded-lg px-2.5 py-1 h-6 font-medium [@media(pointer:coarse)]:min-h-11 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',",
  ]
  for (const line of lines) assert.deepEqual(literalsOnLine(line), [], line)
  assert.equal(
    isHardcodedCopy('sm:flex dark:bg-white [@media(pointer:coarse)]:min-h-11 @container/main:p-2'),
    false,
  )
})

test('the variant exemption is a shape, not a hole: prose with a parenthetical is still copy', () => {
  // A parenthetical in a line is what a looser token shape would have swallowed, so the control is
  // a sentence that carries one, in the same quoted-and-comma shape the class list arrives in.
  assert.equal(isHardcodedCopy('Click (twice) to save'), true)
  assert.equal(isHardcodedCopy('see (below) for details.'), true)
  assert.equal(isHardcodedCopy('see (below), for details'), true)
  assert.deepEqual(literalsOnLine("  'Save your changes before you leave.',").map((f) => f.text), [
    "'Save your changes before you leave.',",
  ])
  assert.deepEqual(literalsOnLine("  'see (below), for details',").map((f) => f.text), [
    "'see (below), for details',",
  ])
})

test('a coarse-target class inside a class helper is not copy, and prose beside it is', () => {
  const src = [
    'export function Tabs() {',
    '  return (',
    '    <button',
    '      className={cx(',
    "        'flex items-center gap-1.5 rounded-lg px-2.5 py-1 h-6 font-medium [@media(pointer:coarse)]:min-h-11 transition-[color,background-color]',",
    '        active,',
    '      )}',
    '    >',
    "      {t('tabs.twod')}",
    '    </button>',
    '  )',
    '}',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null), [])
  const withProse = src.replace('        active,', '        See the notes before you continue.')
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', withProse, null).map((f) => f.line),
    [6],
  )
})

test('the five copy attributes are read and a lookalike is not', () => {
  const found = literalsOnLine(
    '<p title="Card 1 of 9" placeholder="Search your notes" subtitle="Not copy here" />',
  )
  assert.deepEqual(
    found.map((f) => f.text),
    ['Card 1 of 9', 'Search your notes'],
  )
})

test('a bare line of JSX text is read, a line of code is not', () => {
  assert.deepEqual(
    literalsOnLine('  Save your changes before you leave.').map((f) => f.text),
    ['Save your changes before you leave.'],
  )
  assert.deepEqual(literalsOnLine('  const value = compute(input)'), [])
})

test('only the given lines are read, which is what the diff scope does', () => {
  const src = 'export const a = 1\n\n  Save your changes before you leave.\n'
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, new Set([1])), [])
  assert.equal(findingsFor('apps/web/src/X.tsx', src, new Set([3])).length, 1)
  assert.equal(findingsFor('apps/web/src/X.tsx', src, null).length, 1)
})

test('a diff that git cannot answer is null, not an empty diff', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-source-literals-norepo-'))
  const { env } = brokenGitEnv()
  const saved = process.env.PATH
  process.env.PATH = env.PATH
  try {
    assert.equal(changedSourceLines('origin/main', root), null)
  } finally {
    process.env.PATH = saved
    rmSync(root, { recursive: true })
  }
})

test('a member of a multi-line import list is a construct, not copy', () => {
  const src = [
    'import {',
    '  guardianForRun,',
    '  type ArenaChallenge,',
    "} from '@learning-hub/core/arena'",
    '',
    '      <p>Save your work before you leave.</p>',
  ].join('\n')
  const found = findingsFor('apps/web/src/X.tsx', src, null)
  assert.deepEqual(found.map((f) => f.line), [6], 'the import member must not be reported, and the prose line after it must be')
})

test('a property of a multi-line options object is a key, not a sentence', () => {
  const src = [
    'const node = (',
    "  t('s4.el.analytics.retention.footnote', {",
    '    target: 90,',
    '    count: d?.trueRetention.totalReviews ?? 0,',
    '  }),',
    ')',
    '',
    '      <p>Save your work before you leave.</p>',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line), [8])
})

test('the import construct ends with its specifier, so prose after it is still read', () => {
  const src = ["import { a } from 'b'", '', '  Save your changes before you leave.'].join('\n')
  assert.equal(findingsFor('apps/web/src/X.tsx', src, null).length, 1)
})

test('a statement line is not prose, however much it reads like a sentence', () => {
  const src = ['  return formatAppSize(bytes)', '  const total = items.length'].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null), [])
})

test('an import that never closes does not swallow the prose after it', () => {
  const src = [
    'import {',
    '  guardianForRun,',
    '  type ArenaChallenge,',
    '',
    '      <p>Save your work before you leave.</p>',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line), [5])
})

test('an import left open at the end of the file still reports prose above it', () => {
  const src = ['  <p>Save your work before you leave.</p>', 'import {', '  guardianForRun,'].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line), [1])
})

test('a key-value line is a property only inside an object literal', () => {
  const src = [
    'export function Card() {',
    '  const opts = {',
    '    count: d?.reviews ?? 0,',
    '  }',
    '  return (',
    '    <p>',
    '      Tip: Click the cross icon to strike through distractors.',
    '    </p>',
    '  )',
    '}',
  ].join('\n')
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [7],
    'the key is a property and the labelled JSX line is copy',
  )
})

test('an object opened at the start of its own line is still an object', () => {
  const src = [
    'const rows = [',
    '  {',
    "    id: 'r1',",
    '    position: 0,',
    '  },',
    ']',
    '',
    '  Save your changes before you leave.',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line), [8])
})

test('a parameter list and a destructuring pattern are constructs, not copy', () => {
  const src = [
    'function isEnvelope(',
    '  parsed: unknown,',
    '): parsed is { version: number } {',
    '  const {',
    '    data,',
    '    isPending: pending,',
    '  } = query',
    '  return (',
    '    <p>',
    '      Save your changes before you leave.',
    '    </p>',
    '  )',
    '}',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line), [10])
})

test('a labelled JSX line is copy even inside an object-valued prop', () => {
  const src = [
    'const cfg = {',
    '  render: () => (',
    '    <p>',
    '      Note: nothing here is sent to a server',
    '    </p>',
    '  ),',
    '}',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line), [4])
})

test('a file whose braces do not balance is not trusted to have constructs', () => {
  const src = [
    'const opts = {',
    '  count: d?.reviews ?? 0,',
    '}',
    '',
    'export function A() {',
    '  return (',
    '    <p>',
    '      Use {n cards',
    '    </p>',
    '  )',
    '}',
  ].join('\n')
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [2],
    'a scan that lost track of the file reports more, never less',
  )
})

test('a file that ends inside an import list fails the gate', () => {
  const root = scratch({ ...CLEAN, 'apps/web/src/Truncated.tsx': 'import {\n  guardianForRun,\n' })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, `an import left open passed the gate:\n${out}`)
  assert.match(out, /Truncated\.tsx: ends inside an import list/)
})

/**
 * The copy lines #4769 turned silent: each one was read before that change and not after it, which
 * is how the import construct and the property rule were found to swallow prose. Every row is a
 * sentence a reader can see on a screen, so the gate has to keep reading it. When one of them is
 * keyed and rendered through `t()`, delete its row.
 */
const SILENT_COPY = [
  ["apps/web/app/arena-3d/page.tsx", "Summoning the arena…"],
  ["apps/web/app/consistency/page.tsx", "Back to Metrics"],
  ["apps/web/app/courses/certificate/page.tsx", "All courses"],
  ["apps/web/app/courses/certificate/page.tsx", "← Back to course"],
  ["apps/web/app/courses/certificate/page.tsx", "Claim certificate"],
  ["apps/web/app/habits/page.tsx", "Create the first tiny one below — two minutes counts as showing up."],
  ["apps/web/app/habits/page.tsx", "Create habit"],
  ["apps/web/app/habits/page.tsx", "Delete habit"],
  ["apps/web/app/leagues/page.tsx", "Advanced: raw deck id or prompt lines"],
  ["apps/web/app/leagues/page.tsx", "Advanced: paste raw answer lines"],
  ["apps/web/src/components/AdaptiveExamStudio.tsx", "Tip: Click the cross icon to strike through distractors you have ruled out."],
  ["apps/web/src/components/AdaptiveExamStudio.tsx", "Criterion: 2 Consecutive Correct Recalls"],
  ["apps/web/src/components/ElementInteractivityStudio.tsx", "Overload: NO"],
  ["apps/web/src/components/OntologicalShiftStudio.tsx", "Micro: Stochastic independent components · Macro: Statistical steady-state pattern"],
  ["apps/web/src/components/pages/LinksPanel.tsx", "Links could not be loaded."],
  ["apps/web/src/components/pages/LinksPanel.tsx", "Create page"],
  ["apps/web/src/components/settings/PermissionSummaryLine.tsx", "Permission status unavailable on this device — open the Permission Center for details."],
  ["apps/web/src/components/tasks/TaskPlannerBoard.tsx", "The planner could not be loaded — try again."],
  ["apps/web/src/ui/CognitiveLoadFlowHUD.tsx", "Sweller-Paas-Csikszentmihalyi Engine"],
  ["apps/web/src/ui/CollaborativeScriptsHUD.tsx", "Berkowitz & Gibbs (1983) Transactive Ratio"],
  ["apps/web/src/ui/InformationGapHUD.tsx", "Kang et al. (2009 Neuron) striatal dopamine recall boost."],
]

test('the copy lines the construct rule went quiet on are read', () => {
  const missing = []
  for (const [file, text] of SILENT_COPY) {
    const src = readFileSync(join(HERE, '..', file), 'utf8')
    if (!findingsFor(file, src, null).some((finding) => finding.text === text)) missing.push(`${file}: ${text}`)
  }
  assert.deepEqual(missing, [])
})
