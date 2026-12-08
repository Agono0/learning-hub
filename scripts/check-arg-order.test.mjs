// Run: node --test scripts/check-arg-order.test.mjs
//
// A gate that prints a finding and exits 0 is a report, not a gate, so the first three cases run the
// real script against a scratch tree (LH_GATE_ROOT) and read the exit code: a correct call passes
// (the control, so the pass means something), the blank-note shape fails, and a baseline entry that
// no longer matches fails. The next two cases pin what the scan cannot see, so a later reader does
// not mistake it for a proof that argument order is safe everywhere.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { argName, blankNonCode, isMemberChain, keyOf, parseParam, splitTop } from './check-arg-order.mjs'

const scripts = dirname(fileURLToPath(import.meta.url))
const GATE = join(scripts, 'check-arg-order.mjs')

/** `createNote(scope, input, opts)` — the declaration the blank-note bug was called against. */
const DECL = `export interface NoteScope {
  workspaceId: string | null
}
export interface CreateNoteInput {
  title: string
}
export function createNote(
  scope: NoteScope,
  input: CreateNoteInput,
  opts: { db?: unknown } = {},
): string {
  return \`\${scope.workspaceId}\${input.title}\${String(opts.db)}\`
}
`

function scratch(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-arg-order-'))
  const base = {
    'packages/db/src/repos/notes.ts': DECL,
    'scripts/arg-order-baseline.json': JSON.stringify({ entries: [] }),
  }
  for (const [path, text] of Object.entries({ ...base, ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(root) {
  const result = spawnSync(process.execPath, [GATE], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
    cwd: root,
  })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

const route = (body) => `import { createNote } from '@learning-hub/db/repos/notes'
${body}
`

test('a call with its arguments in the right order passes (the control)', () => {
  const root = scratch({
    'apps/web/src/server/handlers/notes/route.ts': route(
      'export function post(scope: NoteScope, input: CreateNoteInput) {\n  return createNote(scope, input)\n}\n',
    ),
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
})

test('the blank-note shape fails: createNote(input, { db })', () => {
  const root = scratch({
    'apps/web/src/server/handlers/notes/route.ts': route(
      'export function post(input: CreateNoteInput, db: unknown) {\n  return createNote(input, { db })\n}\n',
    ),
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(out, /argument 'input' sits in parameter 'scope'/)
})

test('a baselined call passes, and the same entry goes stale when the call is fixed', () => {
  const planted = route(
    'export function post(input: CreateNoteInput, db: unknown) {\n  return createNote(input, { db })\n}\n',
  )
  const entry = {
    key: 'apps/web/src/server/handlers/notes/route.ts|createNote|input|scope',
    file: 'apps/web/src/server/handlers/notes/route.ts',
    fn: 'createNote',
    arg: 'input',
    slot: 'scope',
    why: 'planted by this test',
  }
  const baselined = scratch({
    'apps/web/src/server/handlers/notes/route.ts': planted,
    'scripts/arg-order-baseline.json': JSON.stringify({ entries: [entry] }),
  })
  const first = run(baselined)
  rmSync(baselined, { recursive: true })
  assert.equal(first.status, 0, first.out)

  const fixed = scratch({
    'apps/web/src/server/handlers/notes/route.ts': route(
      'export function post(scope: NoteScope, input: CreateNoteInput) {\n  return createNote(scope, input)\n}\n',
    ),
    'scripts/arg-order-baseline.json': JSON.stringify({ entries: [entry] }),
  })
  const second = run(fixed)
  rmSync(fixed, { recursive: true })
  assert.equal(second.status, 1, second.out)
  assert.match(second.out, /stale baseline entry/)
})

test('a baseline entry naming a file that does not exist fails', () => {
  const root = scratch({
    // A call in the tree, so the scan reads something before it reaches the baseline. Without one
    // the gate stops at "nothing was found under apps/, packages/" with exit 2, which is why this
    // case has been red since that guard landed: it asserts the missing-file verdict, not the guard's.
    'apps/web/src/server/handlers/notes/route.ts': route(
      'export function post(scope: NoteScope, input: CreateNoteInput) {\n  return createNote(scope, input)\n}\n',
    ),
    'scripts/arg-order-baseline.json': JSON.stringify({
      entries: [
        {
          key: 'apps/web/src/gone.ts|createNote|input|scope',
          file: 'apps/web/src/gone.ts',
          fn: 'createNote',
          arg: 'input',
          slot: 'scope',
          why: 'planted by this test',
        },
      ],
    }),
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(out, /gone\.ts/)
})

test('a call through an alias is not seen — the blind spot is a could-not-run, not a pass', () => {
  const root = scratch({
    'apps/web/src/server/handlers/notes/route.ts': route(
      'export function post(input: CreateNoteInput, db: unknown) {\n  const note = createNote\n  return note(input, { db })\n}\n',
    ),
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  // The call is never examined, so the run cannot call the tree clean. It used to print the count and
  // exit 0, which is a report wearing a gate's exit code.
  assert.equal(status, 2, out)
  assert.match(out, /no ceiling recorded/)
})

test('a ceiling recorded, and one more unresolved binding than it allows, fails', () => {
  const root = scratch({
    'apps/web/src/server/handlers/notes/route.ts': route(
      'export function post(input: CreateNoteInput, db: unknown) {\n  const note = createNote\n  return note(input, { db })\n}\n',
    ),
    'scripts/arg-order-skipped-baseline.json': JSON.stringify({ skipped: 0, byFile: {} }),
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(out, /unresolved binding\(s\), 0 recorded, \+1/)
})

test('a swap where neither name resembles a parameter is not seen', () => {
  const root = scratch({
    'apps/web/src/server/handlers/notes/route.ts': route(
      'export function post(body: CreateNoteInput, row: NoteScope) {\n  return createNote(body, row)\n}\n',
    ),
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
})

test('a swap between two files of the same package fails', () => {
  const root = scratch({
    'packages/core/src/a.ts':
      'export function mergeInto(scope: { id: string }, input: { title: string }): string {\n  return `${scope.id}${input.title}`\n}\n',
    'packages/core/src/b.ts':
      "import { mergeInto } from './a'\nexport function go(input: { title: string }) {\n  return mergeInto(input, input)\n}\n",
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(out, /packages\/core\/src\/b\.ts/)
  assert.match(out, /argument 'input' sits in parameter 'scope'/)
})

test('a tree with no packages/ is a could-not-run, not a pass', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-arg-order-empty-'))
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 2, out)
  assert.match(out, /could not run/)
})

test('splitTop keeps a generic type whole and still splits the parameters around it', () => {
  assert.deepEqual(splitTop('a: Record<string, number>, b: number'), [
    'a: Record<string, number>',
    'b: number',
  ])
  assert.deepEqual(splitTop("a: 'x,y', b: number"), ["a: 'x,y'", 'b: number'])
})

test('parseParam keeps a hole for a destructured parameter so the positions after it still line up', () => {
  const destructured = parseParam('{ a, b }: Options')
  assert.equal(destructured.name, null)
  assert.equal(destructured.hole, true)
  const named = parseParam('{ a }: Options = {}')
  assert.equal(named.name, null, 'an unannotated destructure has no name to match on')
  assert.equal(parseParam('input: CreateNoteInput').name, 'input')
  assert.equal(parseParam('limit = 5').optional, true)
})

test('blankNonCode keeps every line where it was and hides a call inside a string', () => {
  const text = 'const a = 1 // note\nconst b = `createNote(input, { db })`\nconst c = 2\n'
  const blank = blankNonCode(text)
  assert.equal(blank.split('\n').length, text.split('\n').length)
  assert.doesNotMatch(blank, /createNote/)
  assert.match(blank, /const c = 2/)
})

test('argName reads the last segment of a member chain and nothing from a literal', () => {
  assert.equal(argName('prevTrial?.variableSettings'), 'variableSettings')
  assert.equal(argName('n.id'), 'id')
  assert.equal(argName('{ db }'), null)
  assert.equal(argName("'literal'"), null)
})

test('keyOf is the file, the function, the argument and the slot, and nothing that moves', () => {
  const finding = { file: 'a.ts', line: 12, fn: 'f', arg: 'x', slot: 'y' }
  assert.equal(keyOf(finding), 'a.ts|f|x|y')
  assert.equal(keyOf({ ...finding, line: 99 }), keyOf(finding))
})

/** `inReadScope(column, workspaceId)` — the declaration the whole-tree blind spot was called against. */
const SCOPED = `export function inReadScope(column: unknown, workspaceId: string | null) {
  return [column, workspaceId]
}
`

test('a member chain is a field, not an argument name, so a column call passes (#8320)', () => {
  const root = scratch({
    'packages/db/src/repos/scoped.ts': SCOPED,
    'apps/web/src/server/handlers/scoped/route.ts': `import { inReadScope } from '@learning-hub/db/repos/scoped'
const ideas = { workspaceId: 'ws-a' }
export function read(scope: { workspaceId: string | null }) {
  return inReadScope(ideas.workspaceId, scope.workspaceId)
}
`,
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
})

test('a plain identifier in another parameter\'s slot still fails', () => {
  const root = scratch({
    'packages/db/src/repos/scoped.ts': SCOPED,
    'apps/web/src/server/handlers/scoped/route.ts': `import { inReadScope } from '@learning-hub/db/repos/scoped'
export function read(column: unknown, workspaceId: string | null) {
  return inReadScope(workspaceId, column)
}
`,
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
})

test('isMemberChain tells a field from a variable', () => {
  assert.equal(isMemberChain('ideas.workspaceId'), true)
  assert.equal(isMemberChain('prevTrial?.variableSettings'), true)
  assert.equal(isMemberChain('input as never'), false)
  assert.equal(isMemberChain('scope'), false)
})
