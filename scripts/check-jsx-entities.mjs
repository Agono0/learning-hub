#!/usr/bin/env node
/**
 * Fail when JSX copy ships a named character reference that the JSX compiler does not decode.
 *
 * A JSX text child is decoded against the HTML 4.01 entity table, and only that table. `&amp;`,
 * `&rarr;`, `&hellip;`, `&nbsp;` and `&asymp;` are HTML 4 names and become their characters. An
 * HTML 5-only name is not in the table at all, so it passes through as the literal characters it is
 * spelled with: `d &approx; 0.30` reaches a learner as `d &approx; 0.30`. `/courses/lesson` shipped
 * exactly that in its Priming Pretest copy, in a sentence a learner reads before answering.
 *
 * The check is not a list of names. It asks the compiler: each distinct reference found in copy is
 * transformed once, and it is a defect when the compiled string still contains it. A name the
 * compiler learns later stops being a defect without anyone editing this file, and a name it does
 * not decode cannot be mistaken for one it does. TypeScript's JSX transform is the reference here
 * because it is the one every toolchain in this repo agrees with: the same table decides in
 * `tsc`, in esbuild and in the SWC build Next ships (the test beside this file pins that).
 *
 * What counts as copy: the text of a JSX child, and the string value of a JSX attribute. The
 * compiler decodes both, so `title="a &approx; b"` is the same defect as text. A reference inside a
 * JS expression (`{'&approx;'}`) is a string the author typed, not JSX copy, and is out of scope
 * here; so is a `.ts` file, which has no JSX to decode.
 *
 *   node scripts/check-jsx-entities.mjs [dir...]        default apps/web packages
 *
 * Exits 1 on a hit, listing file:line and the reference.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const targets = process.argv.slice(2)
const SCAN = targets.length
  ? targets.map((dir) => resolve(process.cwd(), dir))
  : [resolve(root, 'apps/web'), resolve(root, 'packages')]

/** Directories that hold no copy a person reads, or hold build output rather than source. */
const SKIP_DIRS = new Set([
  'node_modules',
  '.next',
  '.next-tauri',
  'dist',
  'build',
  'coverage',
  '.git',
])
/** A reference is a name between `&` and `;`, the shape both HTML tables use. */
const REFERENCE = /&([A-Za-z][A-Za-z0-9]{1,31});/g

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path, out)
    } else if (entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx')) {
      out.push(path)
    }
  }
  return out
}

/** Every copy string in the file with the line it sits on: JSX text and JSX attribute values. */
function copyStrings(file, source) {
  const out = []
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const visit = (node) => {
    if (ts.isJsxText(node)) {
      out.push({
        text: node.text,
        line: parsed.getLineAndCharacterOfPosition(node.getStart(parsed)).line + 1,
      })
      return
    }
    if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)) {
      out.push({
        text: node.initializer.text,
        line: parsed.getLineAndCharacterOfPosition(node.initializer.getStart(parsed)).line + 1,
      })
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(parsed)
  return out
}

/** Ask the compiler once per distinct reference whether it survives compilation. */
const decoded = new Map()
function isDecoded(reference) {
  if (!decoded.has(reference)) {
    const { outputText } = ts.transpileModule(`const x = <p>${reference}</p>`, {
      compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 },
      fileName: 'probe.tsx',
    })
    decoded.set(reference, !outputText.includes(reference))
  }
  return decoded.get(reference)
}

const files = SCAN.flatMap((dir) => walk(dir))
const hits = []
for (const file of files) {
  const source = readFileSync(file, 'utf8')
  if (!source.includes('&')) continue
  for (const { text, line } of copyStrings(file, source)) {
    if (!text || !text.includes('&')) continue
    for (const match of text.matchAll(REFERENCE)) {
      const reference = match[0]
      if (isDecoded(reference)) continue
      hits.push({
        file: relative(root, file),
        line,
        reference,
        excerpt: text.replace(/\s+/g, ' ').trim().slice(0, 120),
      })
    }
  }
}

if (!files.length) {
  console.error('check-jsx-entities: no .tsx files found to scan; refusing to pass on an empty set')
  process.exit(1)
}

if (hits.length) {
  console.error(
    `check-jsx-entities: ${hits.length} named character reference${hits.length === 1 ? '' : 's'} in copy the compiler will not decode (each ships as the literal characters):`,
  )
  for (const hit of hits) {
    console.error(`  ${hit.file}:${hit.line}  ${hit.reference}`)
    console.error(`    ${hit.excerpt}`)
  }
  console.error(
    'Write the character itself (≈, →, …) or use its HTML 4.01 name; an HTML 5-only name is not decoded in JSX.',
  )
  process.exit(1)
}

console.log(
  `check-jsx-entities: ${files.length} .tsx files, no undecoded character reference in copy`,
)
