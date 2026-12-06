import ts from 'typescript'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const roots = ['apps', 'packages']
const skip = new Set(['node_modules', '.next', 'dist', '.turbo', 'coverage', '.git'])
const files = []
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p)
    else if (/\.(ts|tsx|mts|cts)$/.test(name) && !/\.d\.ts$/.test(name)) files.push(p)
  }
}
for (const r of roots) if (existsSync(r)) walk(r)

const hits = []
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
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
// A checker that reports and exits 0 is not a gate: it sat in check:members printing findings and
// failing nothing. A duplicate key is a TS1117, so anything found is a failure.
if (hits.length > 0) {
  console.error(`\ncheck-duplicate-keys: ${hits.length} duplicate key(s)`)
  process.exitCode = 1
}
