import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, sep } from 'node:path'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()

/**
 * The two source trees are TypeScript and the tooling tree is JavaScript, so the roots do not carry
 * the same extension set.
 *
 * `scripts` is a root because the two lists that decide which gates run are object literals in
 * `scripts/run-checks.mjs` - `MEMBERS` and `NOT_IN_RUNNER` - and a duplicate property there is not
 * an error in JavaScript: the later entry wins and the earlier reason disappears from the map that
 * `run-checks.test.mjs` reads and that `gate-map.mjs` generates. Nothing in the runner reported one
 * until eslint ran on the touched files at the door, which is not where the runner runs (#8582).
 */
const roots = [
  { dir: 'apps', pattern: /\.(ts|tsx|mts|cts)$/ },
  { dir: 'packages', pattern: /\.(ts|tsx|mts|cts)$/ },
  { dir: 'scripts', pattern: /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/ },
]
const skip = new Set(['node_modules', '.next', 'dist', '.turbo', 'coverage', '.git'])
/**
 * `scripts/fixtures` holds files that are deliberately broken - one that does not parse and one with
 * a type error - and `eslint.config.mjs` ignores the directory for that reason. A parser handed a
 * file that does not parse answers about the fixture rather than about the tree.
 */
const skipPaths = new Set(['scripts/fixtures'])
const files = []
function walk(dir, pattern) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue
    const p = join(dir, name)
    if (skipPaths.has(p.split(sep).join('/'))) continue
    const st = statSync(p)
    if (st.isDirectory()) walk(p, pattern)
    else if (pattern.test(name) && !/\.d\.ts$/.test(name)) files.push(p)
  }
}
for (const { dir, pattern } of roots) {
  // A checkout without one of the trees is not a finding: the gate's own test builds a scratch tree
  // with only the directories a case needs, and a root that is not there has no duplicate in it.
  try {
    walk(dir, pattern)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
}

const scriptKindOf = (file) => {
  if (/\.(js|mjs|cjs)$/.test(file)) return ts.ScriptKind.JS
  if (/\.(jsx|tsx)$/.test(file)) return ts.ScriptKind.TSX
  return ts.ScriptKind.TS
}

const hits = []
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindOf(file),
  )
  const keyOf = (n) => {
    const name = n.name
    if (!name) return null
    if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name))
      return name.text
    return null
  }
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const seen = new Map()
      for (const prop of node.properties) {
        const key = keyOf(prop)
        if (!key) continue
        const line = sf.getLineAndCharacterOfPosition(prop.getStart(sf)).line + 1
        if (seen.has(key)) hits.push({ file, key, first: seen.get(key), again: line })
        else seen.set(key, line)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
}
const byFile = new Map()
for (const h of hits) {
  if (!byFile.has(h.file)) byFile.set(h.file, [])
  byFile.get(h.file).push(h)
}
for (const [file, list] of byFile) {
  console.log(file)
  for (const h of list) console.log(`  ${h.key}: lines ${h.first} and ${h.again}`)
}
console.log(
  `\nfiles scanned: ${files.length}, files with a duplicate key: ${byFile.size}, duplicates: ${hits.length}`,
)

// A gate that prints findings and exits 0 is a report. Two keys with one name in one object literal
// mean the first is silently dropped; that is a failure, whatever the count.
if (hits.length > 0) process.exitCode = 1
