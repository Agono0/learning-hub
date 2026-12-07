/**
 * The entity check has one job: catch copy that ships a named character reference the JSX compiler
 * does not decode. These cases pin the boundary from both sides - a name it does not decode fails,
 * a name it does decode passes - plus the two shapes that are deliberately out of scope (a string
 * the author typed, a comment) and the empty-tree case, which must fail rather than pass on nothing.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { transformSync } from 'esbuild'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const script = resolve(root, 'scripts/check-jsx-entities.mjs')

function run(files) {
  const dir = mkdtempSync(join(tmpdir(), 'jsx-entities-'))
  try {
    for (const [name, source] of Object.entries(files)) {
      const file = join(dir, name)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, source)
    }
    const result = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' })
    return { status: result.status, stdout: result.stdout, stderr: result.stderr }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const page = (body) => `export default function Page() {\n  return (\n${body}\n  )\n}\n`

test('an HTML 5-only reference in JSX text fails, with its file and line', () => {
  const { status, stderr } = run({
    'a.tsx': page(
      '    <p>\n      Attempting to answer boosts retention (d &approx; 0.30).\n    </p>',
    ),
  })
  assert.equal(status, 1)
  assert.match(stderr, /a\.tsx:4\s+&approx;/)
})

test('an HTML 5-only reference in an attribute value fails too, because the compiler decodes it', () => {
  const { status, stderr } = run({ 'b.tsx': page('    <span title="d &approx; 0.30" />') })
  assert.equal(status, 1)
  assert.match(stderr, /&approx;/)
})

test('HTML 4.01 names pass: they decode to their characters', () => {
  const { status, stdout } = run({
    'c.tsx': page('    <p>Richland &amp; Kornell &rarr; d &asymp; 0.30 &hellip; &nbsp;done</p>'),
  })
  assert.equal(status, 0, stdout)
  assert.match(stdout, /no undecoded character reference/)
})

test('a reference the author typed into an expression, or into a comment, is not copy', () => {
  const { status, stdout } = run({
    'd.tsx': page("    <p>{'d &approx; 0.30'}{/* &approx; is fine here */}</p>"),
  })
  assert.equal(status, 0, stdout)
})

test('a tree with no .tsx fails instead of passing on nothing', () => {
  const { status, stderr } = run({ 'notes.md': '# nothing to scan\n' })
  assert.equal(status, 1)
  assert.match(stderr, /refusing to pass on an empty set/)
})

/**
 * The boundary itself, so the guard cannot quietly start disagreeing with the toolchains this repo
 * builds with: `&approx;` survives compilation everywhere, `&asymp;` does not.
 */
test('the compilers agree on where the HTML 4 table ends', () => {
  const probe = (reference) => `const x = <p>${reference}</p>`
  for (const reference of ['&approx;', '&asymp;']) {
    const viaTs = ts.transpileModule(probe(reference), {
      compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 },
      fileName: 'probe.tsx',
    }).outputText
    const viaEsbuild = transformSync(probe(reference), { loader: 'tsx', jsx: 'transform' }).code
    const survived = (output) => output.includes(reference)
    assert.equal(
      survived(viaTs),
      reference === '&approx;',
      `typescript: ${reference} survived=${survived(viaTs)}`,
    )
    assert.equal(
      survived(viaEsbuild),
      reference === '&approx;',
      `esbuild: ${reference} survived=${survived(viaEsbuild)}`,
    )
  }
})
