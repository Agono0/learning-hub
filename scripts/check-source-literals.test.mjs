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
  isCallExpression,
  textAlreadyInBase,
  isHardcodedCopy,
  isIdentifierList,
  isSourcePath,
  isTypeExpression,
  isProseLine,
  isVoidStatement,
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

function run(root, extraEnv = {}, args = []) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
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
  'apps/web/src/Bad.tsx':
    'export function Bad() {\n  return <p>Save your changes before you leave.</p>\n}\n',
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
  // A Tailwind variant can carry an at-rule, and the class list is still not copy (#5246).
  assert.equal(
    isHardcodedCopy(
      'flex items-center gap-1.5 rounded-lg px-2.5 py-1 h-6 font-medium [@media(pointer:coarse)]:min-h-11',
    ),
    false,
  )
  assert.equal(
    isHardcodedCopy('transition-[color,background-color,outline-color,text-decoration-color]'),
    false,
  )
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
  // The finding carries the sentence, not the quotes and comma it arrived in: main's literalsOnLine
  // reports the literal's text. The control is that the sentence is found at all.
  assert.deepEqual(
    literalsOnLine("  'Save your changes before you leave.',").map((f) => f.text),
    ['Save your changes before you leave.'],
  )
  assert.deepEqual(
    literalsOnLine("  'see (below), for details',").map((f) => f.text),
    ['see (below), for details'],
  )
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

test('a JSX text line whose next child is an expression is still copy', () => {
  // The shape three studio lines had before they were keyed: a sentence with a `Label: words` head,
  // followed by an interpolated value rather than a closing tag. Reading only the tag shape below
  // left this line silent while the same sentence before `</span>` was read.
  const src = [
    'export function Micro({ value }: { value: number }) {',
    '  return (',
    '    <span>',
    '      Micro: Stochastic independent components \u00b7 Macro: Statistical steady-state pattern',
    '      {value}',
    '    </span>',
    '  )',
    '}',
  ].join('\n')
  assert.deepEqual(
    findingsFor('apps/web/src/components/Micro.tsx', src, null).map((f) => f.text),
    ['Micro: Stochastic independent components \u00b7 Macro: Statistical steady-state pattern'],
  )
})

test('a call expression and a dependency array are code, not copy', () => {
  // The four lines scripts/source-literals-allow.json carried until these two shapes were read as
  // constructs. Each was allowed with a written reason; none of them needs one now.
  assert.deepEqual(literalsOnLine('            void findPairRef.current(pair.from, pair.to)'), [])
  assert.deepEqual(literalsOnLine('    [mode, arc]'), [])
  assert.deepEqual(literalsOnLine("      mode.on('change', redraw),"), [])
  assert.deepEqual(literalsOnLine("      arc.on('change', redraw),"), [])
  assert.equal(isCallExpression('void findPairRef.current(pair.from, pair.to)'), true)
  assert.equal(isCallExpression("mode.on('change', redraw),"), true)
  assert.equal(isCallExpression('router.push(`/a/${id}`)'), true)
  assert.equal(isIdentifierList('[mode, arc]'), true)
  assert.equal(isIdentifierList('[a, b.c, d]'), true)
})

test('the call and list shapes are shapes, not holes: copy in them is still copy', () => {
  // A sentence in an argument list is the case this gate exists for.
  assert.equal(isCallExpression("setMessage('Your card is due')"), false)
  assert.deepEqual(
    literalsOnLine("  setMessage('Your card is due')").map((f) => f.text),
    ["setMessage('Your card is due')"],
  )
  // Prose with a parenthesis is not a call: the callee would carry a space.
  assert.equal(isCallExpression('Save your work (optional)'), false)
  assert.equal(isCallExpression('Call us (24/7)'), false)
  assert.deepEqual(
    literalsOnLine('  Save your work (optional)').map((f) => f.text),
    ['Save your work (optional)'],
  )
  // A bracket holds copy when it holds quoted strings, or a sentence.
  assert.equal(isIdentifierList("['Save', 'Cancel']"), false)
  assert.equal(isIdentifierList('[Save your work]'), false)
  assert.equal(isIdentifierList('[mode]'), false)
})

test('a bare ternary head is a construct, not a sentence (#6628)', () => {
  // `weekly.isError ? (` was reported as hardcoded copy: the dot splits the subject into two words
  // and the `?` supplies the sentence punctuation, so the prose fallback read a guard as a
  // sentence. There is no string on that line.
  assert.deepEqual(literalsOnLine('        weekly.isError ? ('), [])
  assert.equal(isProseLine('weekly.isError ? ('), false)
  // The neighbours measured in the issue, pinned so a narrower fix cannot regress them.
  assert.deepEqual(literalsOnLine('        failed ? ('), [])
  assert.deepEqual(literalsOnLine('        isError ? ('), [])
  assert.deepEqual(literalsOnLine('        data ? ('), [])
  assert.deepEqual(literalsOnLine("        viewMode === 'metacognitive' ? ("), [])
  // Copy that opens a parenthesis is still copy, and a ternary arm that holds copy is still a
  // finding: this rejects the head, not the shape.
  assert.deepEqual(
    literalsOnLine('  Save your work (optional)').map((f) => f.text),
    ['Save your work (optional)'],
  )
  assert.deepEqual(
    literalsOnLine("        weekly.isError ? 'Could not load the review.' : (").map((f) => f.text),
    ["weekly.isError ? 'Could not load the review.' : ("],
  )
})

test('the gate reads packages and scripts, and not their catalogs or tests', () => {
  // The gate read only apps/web/app and apps/web/src, so a branch that repaired a script could not
  // be measured by it at all: the #6628 fix lives in scripts/check-source-literals.mjs itself.
  assert.equal(isSourcePath('packages/core/src/i18n/message.ts'), true)
  assert.equal(isSourcePath('packages/db/src/migrations/750-intake-owner.ts'), true)
  assert.equal(isSourcePath('scripts/check-source-literals.mjs'), true)
  // The catalog tree is English copy in the place copy belongs, like the generated subsets.
  assert.equal(isSourcePath('packages/core/src/i18n/catalogs/lanes/a16-announce.ts'), false)
  assert.equal(
    isSourcePath('apps/web/src/ui/lane-catalogs/subsets/app-decks--l7-review-flow.ts'),
    false,
  )
  // Tests and declaration files stay out.
  assert.equal(isSourcePath('scripts/check-source-literals.test.mjs'), false)
  assert.equal(isSourcePath('packages/core/src/types.d.ts'), false)
})

test('a diff that holds only filtered source is could-not-run, not a pass', () => {
  // The gate was asked about source under a root it walks and could read none of it. That is
  // COULD-NOT-RUN (#5853), and it must not read as a clean tree. A docs-only diff is the other
  // case: there was genuinely nothing to compare, so it stays a clean exit.
  const root = mkdtempSync(join(tmpdir(), 'lh-source-literals-filtered-'))
  const git = (args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  git(['init', '-q'])
  git(['config', 'user.email', 'gate@example.invalid'])
  git(['config', 'user.name', 'gate'])
  mkdirSync(join(root, 'apps/web/src'), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/src/Ok.tsx'),
    'export function Ok() {\n  return <p>Save your changes before you leave.</p>\n}\n',
  )
  git(['add', '-A'])
  git(['commit', '-qm', 'base'])

  // A test file is source-shaped and under a source root, and the gate does not read it.
  writeFileSync(
    join(root, 'apps/web/src/Ok.test.tsx'),
    "it('says', () => {\n  expect('x').toBe('x')\n})\n",
  )
  // Staged, not untracked: `git diff HEAD` is what the gate reads, and an untracked file is in no
  // diff at all.
  git(['add', 'apps/web/src/Ok.test.tsx'])
  const filtered = run(root, {}, ['--base', 'HEAD'])
  // #5853 made this exit 2. It is the second case of the empty-range rule, not the first: the gate
  // read the diff, applied its own rules, and they excluded every file. Exit 2 is for a range that
  // cannot be determined, and this one was.
  assert.equal(filtered.status, 0, filtered.out)
  assert.match(filtered.out, /excluded every one: 1 a test file/u)
  assert.match(filtered.out, /Ok\.test\.tsx - a test file/u)
  assert.match(filtered.out, /one rule accounted for every exclusion in this diff/u)
  assert.match(filtered.out, /not a verdict on the tree, and not a failure/u)

  // A docs-only diff has nothing to compare, and that is a clean exit rather than a could-not-run.
  git(['reset', '-q'])
  rmSync(join(root, 'apps/web/src/Ok.test.tsx'))
  writeFileSync(join(root, 'README.md'), '# notes\n')
  const docs = run(root, {}, ['--base', 'HEAD'])
  assert.equal(docs.status, 0, docs.out)
  assert.match(docs.out, /because the diff touched no file under/u)

  rmSync(root, { recursive: true })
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
  assert.deepEqual(
    found.map((f) => f.line),
    [6],
    'the import member must not be reported, and the prose line after it must be',
  )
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
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [8],
  )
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
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [5],
  )
})

test('an import left open at the end of the file still reports prose above it', () => {
  const src = ['  <p>Save your work before you leave.</p>', 'import {', '  guardianForRun,'].join(
    '\n',
  )
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [1],
  )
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

test('a quoted key in a feature-detection map is a key, not copy', () => {
  const src = [
    'export function Page() {',
    '  const support = {',
    "    'bidi-isolates': null,",
    "    'font-mark-positioning': measureMarkPositioning(),",
    "    'input-composition-events': 'CompositionEvent' in window,",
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
    [9],
    'the quoted keys are properties and the JSX sentence on line 9 is still copy',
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
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [8],
  )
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
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [10],
  )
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
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.line),
    [4],
  )
})

test('a file whose braces do not balance is not trusted to have constructs', () => {
  const src = [
    'const opts = {',
    '  count: Click the cross icon,',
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
  ['apps/web/app/arena-3d/page.tsx', 'Summoning the arena…'],
  ['apps/web/app/consistency/page.tsx', 'Back to Metrics'],
  ['apps/web/app/courses/certificate/page.tsx', 'All courses'],
  ['apps/web/app/courses/certificate/page.tsx', '← Back to course'],
  ['apps/web/app/courses/certificate/page.tsx', 'Claim certificate'],
  [
    'apps/web/app/habits/page.tsx',
    'Create the first tiny one below — two minutes counts as showing up.',
  ],
  ['apps/web/app/habits/page.tsx', 'Create habit'],
  ['apps/web/app/habits/page.tsx', 'Delete habit'],
  ['apps/web/app/leagues/page.tsx', 'Advanced: raw deck id or prompt lines'],
  ['apps/web/app/leagues/page.tsx', 'Advanced: paste raw answer lines'],
  ['apps/web/src/components/ElementInteractivityStudio.tsx', 'Overload: NO'],
  ['apps/web/src/components/pages/LinksPanel.tsx', 'Links could not be loaded.'],
  ['apps/web/src/components/pages/LinksPanel.tsx', 'Create page'],
  ['apps/web/src/components/tasks/SimpleCounters.tsx', 'Counters could not be loaded — try again.'],
  ['apps/web/src/ui/CognitiveLoadFlowHUD.tsx', 'Sweller-Paas-Csikszentmihalyi Engine'],
  ['apps/web/src/ui/CollaborativeScriptsHUD.tsx', 'Berkowitz & Gibbs (1983) Transactive Ratio'],
  [
    'apps/web/src/ui/InformationGapHUD.tsx',
    'Kang et al. (2009 Neuron) striatal dopamine recall boost.',
  ],
]

test('the copy lines the construct rule went quiet on are read', () => {
  const missing = []
  for (const [file, text] of SILENT_COPY) {
    const src = readFileSync(join(HERE, '..', file), 'utf8')
    if (!findingsFor(file, src, null).some((finding) => finding.text === text))
      missing.push(`${file}: ${text}`)
  }
  assert.deepEqual(missing, [])
})

test('an optional type member is a member, not a sentence', () => {
  const src = [
    'export interface MagnetProps {',
    '  children: React.ReactNode',
    '  /** How far outside the child box the pointer still pulls, in px. */',
    '  padding?: number',
    '  strength?: number',
    '  className?: string',
    '}',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/src/components/Magnet.tsx', src, null), [])
})

test('a type member whose right-hand side is words is still copy', () => {
  const src = ['interface Copy {', '  note?: Click the cross icon to dismiss', '}'].join('\n')
  assert.equal(findingsFor('apps/web/src/components/Copy.tsx', src, null).length, 1)
})

test('a quoted class list is a class list, not a sentence', () => {
  const grid =
    "        'grid w-full grid-cols-2 items-stretch gap-1 rounded-lg border border-(--glass-border) p-1 sm:flex',"
  assert.deepEqual(literalsOnLine(grid), [])
  const focus =
    "        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--ac-strong)',"
  assert.deepEqual(literalsOnLine(focus), [])
})

test('a quoted sentence with spaces is still copy', () => {
  // The unwrapping must not turn "quoted" into "class list": a quoted Tailwind list is not copy, and
  // a quoted sentence is. This one asserts the count, so it passes on both gates and proves the
  // narrowing did not open a hole rather than describing the finding text.
  assert.equal(literalsOnLine("        'Save your changes before you leave.',").length, 1)
  assert.equal(literalsOnLine("  'Please confirm you want to delete this page',").length, 1)
})

test('a JSX text node is still copy after the narrowing', () => {
  assert.deepEqual(
    literalsOnLine('<p className="text-sm">Card 1 of 9</p>').map((f) => f.text),
    ['Card 1 of 9'],
  )
})

test('a .ts handler is read, because a handler has no JSX for the other shapes to see', () => {
  const src = [
    "import { NextResponse } from 'next/server'",
    'export async function POST() {',
    "  return NextResponse.json({ error: 'Please try again later' }, { status: 503 })",
    '}',
  ].join('\n')
  const found = findingsFor('apps/web/src/server/handlers/x/route.ts', src, null)
  assert.deepEqual(
    found.map((hit) => hit.text),
    ['Please try again later'],
    `a handler sentence was not read: ${JSON.stringify(found)}`,
  )
})

test('a quoted registration key in a .ts file is a name, not copy', () => {
  const src = [
    'registerLaneCatalogs({',
    "  'l23-original-ideas': en_l23_original_ideas,",
    '})',
  ].join('\n')
  assert.deepEqual(findingsFor('apps/web/app/ideas/ideas-lane-catalogs.ts', src, null), [])
})

test('the generated surface subsets are out of scope, because they hold catalog values', () => {
  assert.equal(isSourcePath('apps/web/src/ui/lane-catalogs/subsets/src-components--x.ts'), false)
  assert.equal(isSourcePath('apps/web/src/components/x.ts'), true)
  assert.equal(isSourcePath('apps/web/src/components/x.tsx'), true)
  assert.equal(isSourcePath('apps/web/src/components/x.d.ts'), false)
  assert.equal(isSourcePath('apps/web/src/components/x.test.ts'), false)
  assert.equal(isSourcePath('apps/web/src/components/x.js'), false)
})

test('the run names the base and what it read, split by extension', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-source-literals-git-'))
  const git = (...args) =>
    spawnSync('git', ['-c', 'user.email=t@example.com', '-c', 'user.name=t', ...args], {
      cwd: root,
      encoding: 'utf8',
    })
  git('init', '-q')
  writeFileSync(join(root, 'README.md'), 'x\n')
  git('add', '-A')
  git('commit', '-qm', 'base')
  mkdirSync(join(root, 'apps/web/src'), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/src/thing.ts'),
    "export const message = 'Please try again later'\n",
  )
  git('add', '-A')
  git('commit', '-qm', 'a handler line')
  const { status, out } = run(root, {}, ['--base', 'HEAD~1'])
  rmSync(root, { recursive: true })
  assert.match(out, /1 changed source file\(s\) against HEAD~1 \(0 \.tsx, 1 \.ts\)/)
  assert.notEqual(status, 0, `a .ts sentence was read and the gate exited 0:\n${out}`)
})

test('--all reads the whole tree and finds a planted sentence without any diff', () => {
  const root = scratch({ ...CLEAN, ...PLANTED })
  const { status, out } = run(root, {}, ['--all'])
  rmSync(root, { recursive: true })
  assert.match(out, /--all, so every source file is read/)
  assert.notEqual(status, 0, out)
  assert.match(out, /Bad\.tsx:2/)
})

test('an empty diff says nothing was compared instead of claiming a clean tree', () => {
  const root = scratch(CLEAN)
  const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' })
  git('init', '-q', '-b', 'main')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.test', 'add', '-A')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '-q', '-m', 'c')
  const { status, out } = run(root, { CI_BASE: 'main' })
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
  assert.match(out, /0 files compared/)
  assert.doesNotMatch(out, /no new hardcoded strings/)
})

/**
 * The allowlist is the one way a line gets through, so it has to be visible and it has to be honest:
 * a suppression prints with its reason, a suppression without one is not a suppression at all, and
 * an entry that no longer matches anything fails rather than sitting there quietly. Without the
 * third case this file would be a baseline that grows and never shrinks, which is the thing the gate
 * header refuses.
 */
function allowFile(root, entries) {
  mkdirSync(join(root, 'scripts'), { recursive: true })
  writeFileSync(join(root, 'scripts/source-literals-allow.json'), JSON.stringify(entries, null, 2))
}

test('an allowlisted line is suppressed with its reason and the gate passes', () => {
  const root = scratch({ ...CLEAN, ...PLANTED })
  const planted = run(root)
  const finding = /^(\S+\.tsx):\d+: hardcoded string "(.*)" - key it/m.exec(planted.out)
  assert.ok(finding, `the planted case printed nothing to allow:\n${planted.out}`)
  allowFile(root, [
    {
      file: finding[1],
      text: finding[2],
      reason: 'planted by the test that proves the allowlist works',
    },
  ])
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, `an allowed line still failed the gate:\n${out}`)
  assert.match(out, /suppressed "/)
  assert.match(out, /planted by the test that proves the allowlist works/)
})

test('an allowlist entry with no reason fails the run', () => {
  const root = scratch({ ...CLEAN, ...PLANTED })
  const planted = run(root)
  const finding = /^(\S+\.tsx):\d+: hardcoded string "(.*)" - key it/m.exec(planted.out)
  assert.ok(finding, `the planted case printed nothing to allow:\n${planted.out}`)
  allowFile(root, [{ file: finding[1], text: finding[2], reason: '   ' }])
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, `a suppression with no reason passed the gate:\n${out}`)
  assert.match(out, /carries no reason/)
})

test('an allowlist entry that matches nothing fails the run', () => {
  const root = scratch({ ...CLEAN, ...PLANTED })
  const planted = run(root)
  const finding = /^(\S+\.tsx):\d+: hardcoded string "(.*)" - key it/m.exec(planted.out)
  assert.ok(finding, `the planted case printed nothing to allow:\n${planted.out}`)
  allowFile(root, [
    { file: finding[1], text: 'a line that is no longer there', reason: 'stale on purpose' },
  ])
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, `a stale allowlist entry passed the gate:\n${out}`)
  assert.match(out, /matched nothing/)
})

test('an entry for a file outside the diff is not stale, because this run could not read it', () => {
  const root = scratch(CLEAN)
  allowFile(root, [
    {
      file: 'apps/web/src/components/Gone.tsx',
      text: 'a line that is no longer there',
      reason: 'the file is not in this diff',
    },
  ])
  const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' })
  git('init', '-q', '-b', 'main')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.test', 'add', '-A')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '-q', '-m', 'c')
  const { status, out } = run(root, { CI_BASE: 'main' })
  rmSync(root, { recursive: true })
  // The substance is the allowlist entry, not the exit code: a diff-scoped run cannot read a file
  // outside its diff, so the entry is out of scope rather than stale.
  assert.doesNotMatch(out, /stale/)
  assert.equal(status, 0, `a diff-scoped run treated an out-of-scope entry as stale:\n${out}`)
})

// The shapes below were reported as findings on real branches: a comment read as prose, a call with
// its arguments on one line, and a type annotation. Each one is code the gate cannot key, and each
// one cost a landing. The controls beside them are the point: the gate still fires on copy.
test('a comment is never copy, however it is shaped', () => {
  for (const line of [
    " * The day is the caller's: `today` is built from the server clock and the client's offset",
    ' * and one habit cannot mint an award per invented date. */',
    '  // Save your work before you leave.',
    '        {/* Save your work before you leave. */}',
  ]) {
    assert.deepEqual(literalsOnLine(line), [], line)
  }
})

test('an apostrophe in a comment is not a string literal in a .ts file', () => {
  // Read as a whole file, because whether a line is inside a block comment is a fact about the lines
  // above it: `the caller's` and `the client's` are one pair of quotes to a per-line regex, and the
  // text between them was reported as a hardcoded string.
  const src = [
    '/**',
    " * The day is the caller's: `today` is built from the server clock",
    " * and the client's offset, so the streak and the log agree.",
    ' */',
    'export const POST = handler',
    '',
    "const note = 'Save your work before you leave.'",
  ].join('\n')
  assert.deepEqual(
    findingsFor('apps/web/src/server/handlers/habits/checkin/route.ts', src, null).map(
      (f) => f.line,
    ),
    [7],
    'the comment is silent and the real sentence on line 7 is not',
  )
})

test('a call with its arguments on one line is code, optional chaining included', () => {
  for (const line of [
    "    setWorkspaceId(fromUrl || readDeviceStorage('pages-active-workspace') || '')",
    '    void navigator.clipboard?.writeText(lensPrompt)',
    '    void controllerRef.current?.saveWrapUpNote(recordId, text)',
  ]) {
    assert.deepEqual(literalsOnLine(line), [], line)
  }
  // A call that carries a sentence in an argument is still copy: that is the case the gate exists for.
  assert.equal(literalsOnLine("    void sendTurn('Could you give me a hint?')").length, 1)
})

test('a void statement over a bare callee is code', () => {
  assert.equal(isVoidStatement('void membersAttempt'), true)
  assert.deepEqual(literalsOnLine('    void membersAttempt'), [])
  assert.equal(isVoidStatement('void sendTurn(1)'), false, "a call is isCallExpression's shape")
})

test('a type annotation or an operator chain is not prose', () => {
  for (const line of [
    '  onCopyCode?: (code: string) => boolean | Promise<boolean>',
    '        : e.target.value || null,',
    "        (draft.draft.density as Density | undefined) ?? 'comfortable',",
    "    submittedBy?: 'person' | 'timeout' | null",
  ]) {
    assert.deepEqual(literalsOnLine(line), [], line)
  }
  assert.equal(isTypeExpression('Save your work & come back'), false, 'an ampersand is copy')
  assert.deepEqual(
    literalsOnLine('        <p>Save your work before you leave.</p>').map((f) => f.text),
    ['Save your work before you leave.'],
  )
})

test("a surface's own string module and the lane catalogs are out of scope", () => {
  assert.equal(isSourcePath('apps/web/src/components/pages/aliases-strings.ts'), false)
  assert.equal(isSourcePath('apps/web/src/lib/form-strings.ts'), false)
  assert.equal(isSourcePath('apps/web/src/ui/lane-catalogs/a11-metacognition.ts'), false)
  assert.equal(isSourcePath('apps/web/src/ui/lane-catalogs/subsets/x.ts'), false)
  assert.equal(
    isSourcePath('apps/web/src/components/pages/Aliases.tsx'),
    true,
    'a component is still read',
  )
})

// A string thrown as one of the language's own errors is a developer message, not copy (#5140).
test('a TypeError message is not copy, a plain Error message still is', () => {
  const ts =
    "if (!scope) throw new TypeError('pageScope needs the need: omitting it falls back to read access')\n"
  assert.deepEqual(findingsFor('apps/web/src/server/handlers/pages/route.ts', ts, null), [])
  // Plain `Error` is outside the carve-out: this one renders through `prep.error.message`.
  const plain = "  if (!value.trim()) throw new Error('Enter a whole number.')\n"
  assert.equal(findingsFor('apps/web/src/components/exam-prep/types.ts', plain, null).length, 1)
})

// An app's own error class is the HTTP body a client reads back, so its message is copy.
test('an app error class keeps its message as a finding', () => {
  const single =
    "  if (seat === null) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')\n"
  assert.equal(
    findingsFor('apps/web/src/server/handlers/diagnostics/outbound/route.ts', single, null).length,
    1,
  )
  const multi =
    "  throw new ApiError(\n    403,\n    'A key cannot export or restore the database.',\n  )\n"
  assert.equal(findingsFor('apps/web/src/server/handlers/backup/route.ts', multi, null).length, 1)
})

// A comparison is not a tag, and an optional-chained call is not a sentence.
test('a comparison inside an expression is not JSX text', () => {
  const src = [
    'export function X({ blocks, min }: Props) {',
    '  const inBlock = blocks.find((b) => min >= b.startMin && min < b.endMin)',
    '  const hit = valueMin >= b.startMin && valueMin < b.endMin',
    '  return <p>Hello there</p>',
    '}',
  ].join('\n')
  assert.deepEqual(
    findingsFor('apps/web/src/X.tsx', src, null).map((f) => f.text),
    ['Hello there'],
  )
})

// The same false positive with a ternary between two comparisons, which is where it was reported:
// the `>` of one comparison and the `<` of the next are not a tag pair, and the value between them is
// not copy.
test('a comparison on both sides of a ternary is not a tag pair', () => {
  const src = [
    'export function Band({ stats }: Props) {',
    "  const band = stats.accuracy > 80 ? 'optimal_flow' : stats.accuracy < 55 ? 'needs_work' : 'steady'",
    '  return <span>{band}</span>',
    '}',
  ].join('\n')
  assert.deepEqual(
    findingsFor('apps/web/src/Band.tsx', src, null).map((f) => f.text),
    [],
  )
  // The control: the same shape with copy in the branches is still read from a tag.
  assert.deepEqual(
    findingsFor('apps/web/src/Band.tsx', 'const x = <p>Accuracy is low today</p>\n', null).map(
      (f) => f.text,
    ),
    ['Accuracy is low today'],
  )
})

test('an optional-chained call is a call, not a line of prose', () => {
  assert.deepEqual(literalsOnLine('  onSelectBlock?.(pressed ? pressed.id : null)', {}), [])
  assert.deepEqual(literalsOnLine("  battery.addEventListener?.('levelchange', read)", {}), [])
  // The control: a line that is one quoted sentence is still read.
  assert.equal(literalsOnLine("  'Nothing was saved. Try again.'", {}).length, 1)
})

// The fourth shape, and the one that blocked #5257: a ternary arm on its own line inside a JSX prop.
// The `?` of the arm is an operator, not the punctuation of a sentence, so the arm line must be read
// as the value it holds. `isHardcodedCopy('optimal_flow')` is false on its own; it only became copy
// when the operator was glued to it.
test('a ternary arm on its own line is a value, not a sentence', () => {
  const src = [
    'export function Meter({ stats }: Props) {',
    '  return (',
    '    <CognitiveLoadMeter',
    '      zone={',
    '        stats.accuracy >= 80',
    "          ? 'optimal_flow'",
    '          : stats.accuracy <= 55',
    "            ? 'overload'",
    "            : 'underload'",
    '      }',
    '    />',
    '  )',
    '}',
  ].join('\n')
  assert.deepEqual(
    findingsFor('apps/web/app/review/page.tsx', src, null).map((f) => f.text),
    [],
  )
  // The control: an arm that carries a sentence is still a finding, read as the sentence itself.
  assert.deepEqual(
    literalsOnLine("  ? 'Nothing was saved. Try again.'", {}).map((h) => h.text),
    ['Nothing was saved. Try again.'],
  )
  assert.deepEqual(literalsOnLine("  : 'optimal_flow'", {}), [])
})

test('a ternary arm that is a call is an expression, not a sentence', () => {
  // #6418's shape: a lone `? diffHistory(pageId, workspaceId, selected)` was read as a bare JSX
  // text line, so an argument list with no capital letter and a comma became a sentence.
  assert.equal(isCallExpression('? diffHistory(pageId, workspaceId, selected)'), true)
  assert.equal(isCallExpression(': diffHistory(pageId, workspaceId, selected),'), true)
  // The marker alone must not turn copy into code: a ternary arm holding a sentence is still copy.
  assert.equal(isCallExpression('? Save your work before you leave'), false)
})

test('a sentence the base version already carried is a rewrap, not new copy', () => {
  // TaskDetail.tsx is not prettier-clean on main, so a formatting pass moves a pre-existing
  // sentence onto its own line and the gate read that as a new hardcoded string.
  const existing = 'It is removed for good: this path keeps no trash snapshot to restore from.'
  assert.equal(
    textAlreadyInBase('origin/main', 'apps/web/src/components/tasks/TaskDetail.tsx', existing),
    true,
  )
  assert.equal(
    textAlreadyInBase(
      'origin/main',
      'apps/web/src/components/tasks/TaskDetail.tsx',
      'A sentence that exists nowhere in that file at all.',
    ),
    false,
  )
})
