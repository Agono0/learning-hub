/**
 * Duplicate-declaration guard for a module's own export set.
 * Run via `npm run check:duplicate-exports`.
 *
 * Fails (exit 1) when one file declares the same exported name twice in a way
 * TypeScript rejects, and stays quiet where TypeScript allows it:
 *
 *  - two `const` / `let` / `var` / `class` / `enum` / `function` with one name: error
 *    (TS2451), except a set of `function` declarations, which is an overload set;
 *  - two `type` aliases, or a `type` and an `interface`, with one name: error;
 *  - two `interface` declarations with one name: allowed, they merge;
 *  - a value and a type with one name (`const X` beside `interface X`): allowed,
 *    they live in different declaration spaces.
 *
 * Scope is the file's own declarations, so barrel re-export chains (`export *
 * from`, `export { a } from`) never trip it: a name re-exported from two
 * modules is a module-graph question, not a duplicate declaration.
 *
 * Why it exists: a squash merge can drop a declaration into a file that already
 * has it, or a merge can add an import that collides with one main gained in the
 * meantime, and the per-file typecheck a lane runs on its branch will not see it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const VALUE_KINDS = new Set(['const', 'let', 'var', 'function', 'class', 'enum'])
const TYPE_KINDS = new Set(['type', 'interface'])
const DECLARATION =
  /^export\s+(?:declare\s+)?(const|let|var|function|class|interface|type|enum)\s+([A-Za-z0-9_$]+)/gm

/**
 * Every exported name a source declares twice in a way TypeScript rejects.
 * Returns [{ name, kinds: [{ kind, line }] }].
 */
export function duplicateExports(source) {
  const byName = new Map()
  for (const match of source.matchAll(DECLARATION)) {
    const [, kind, name] = match
    const line = source.slice(0, match.index).split('\n').length
    if (!byName.has(name)) byName.set(name, [])
    byName.get(name).push({ kind, line })
  }
  const problems = []
  for (const [name, declarations] of byName) {
    if (declarations.length < 2) continue
    const values = declarations.filter((d) => VALUE_KINDS.has(d.kind))
    const types = declarations.filter((d) => TYPE_KINDS.has(d.kind))
    const valuesCollide = values.length > 1 && !values.every((d) => d.kind === 'function')
    const typesCollide = types.length > 1 && !types.every((d) => d.kind === 'interface')
    if (valuesCollide || typesCollide) problems.push({ name, kinds: declarations })
  }
  return problems
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (
      name === 'node_modules' ||
      name === '.next' ||
      name === 'dist' ||
      name === 'build' ||
      name === '.turbo'
    )
      continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.(ts|tsx|mts)$/.test(name) && !name.endsWith('.d.ts')) out.push(full)
  }
  return out
}

function main() {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  const files = [...walk(join(root, 'apps')), ...walk(join(root, 'packages'))]
  let duplicates = 0
  for (const file of files) {
    for (const problem of duplicateExports(readFileSync(file, 'utf8'))) {
      duplicates++
      const where = problem.kinds.map((d) => `${d.kind} at line ${d.line}`).join(', ')
      console.error(`error: ${relative(root, file)} declares ${problem.name} twice (${where})`)
    }
  }
  if (duplicates > 0) {
    console.error(`duplicate exports: ${duplicates} in ${files.length} files`)
    process.exit(1)
  }
  console.log(`duplicate exports: 0 in ${files.length} files`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
