/**
 * Every TypeScript file in the tree has to be a file esbuild can build.
 *
 * Why this exists: on 2026-12-04 a lane landed a component that declared `t` twice
 * (`const { t } = useAppTranslator()` and `const t = r.timing`). The TypeScript parser used by the
 * static gate accepts it - a duplicate declaration is a semantic error, not a syntax one - and the
 * route-byte check was the only thing that noticed, so every branch was red for about forty minutes.
 * esbuild's transform rejects it in a millisecond, per file, which is cheap enough to run before
 * everything else.
 *
 * It is not a type check and does not replace one: it answers only "can this file be built".
 *
 * Usage: node scripts/check-esbuild-parses.mjs [--changed]
 */
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { transform } from 'esbuild'
import { edgesOf, resolveRelative } from './check-client-graph.mjs'

const changedOnly = process.argv.includes('--changed')
const list = changedOnly
  ? execSync('git diff --name-only --diff-filter=ACMR origin/main...HEAD', { maxBuffer: 1e9 })
  : execSync('git ls-files', { maxBuffer: 1e9 })

const files = list
  .toString()
  .split('\n')
  .map((f) => f.trim())
  .filter((f) => /\.(ts|tsx|mts|cts)$/.test(f))
  .filter(
    (f) => !f.startsWith('node_modules/') && !/(^|\/)\.next\//.test(f) && !/(^|\/)dist\//.test(f),
  )

const loaderFor = (f) =>
  f.endsWith('.tsx') ? 'tsx' : f.endsWith('.mts') ? 'ts' : f.endsWith('.cts') ? 'ts' : 'ts'

const problems = []
const CONCURRENCY = 32
for (let i = 0; i < files.length; i += CONCURRENCY) {
  const batch = files.slice(i, i + CONCURRENCY)
  await Promise.all(
    batch.map(async (file) => {
      let source
      try {
        source = readFileSync(file, 'utf8')
      } catch {
        return
      }
      try {
        await transform(source, { loader: loaderFor(file), sourcefile: file, logLevel: 'silent' })
      } catch (error) {
        const first = error?.errors?.[0]
        problems.push({
          file,
          text: first?.text ?? String(error).slice(0, 160),
          where: first?.location ? `${first.location.line}:${first.location.column}` : '',
        })
      }
    }),
  )
}

// A file can parse and still name a module that does not exist: `transform` reads one file and never
// resolves a specifier, which is how a page importing a `*-lane-catalogs` module that existed nowhere
// reached main (#3027). The files that register a lane catalog are where that broke, so they also get
// a resolution pass, through the resolver `scripts/check-client-graph.mjs` already carries.
const workspaceDir = (spec) => {
  if (spec.startsWith('@/')) return [join('apps', 'web', 'src'), 1]
  if (spec.startsWith('@learning-hub/core/')) return [join('packages', 'core', 'src'), 19]
  if (spec.startsWith('@learning-hub/db/')) return [join('packages', 'db', 'src'), 17]
  return null
}

const laneFiles = files.filter((file) => {
  try {
    return readFileSync(file, 'utf8').includes('registerLaneCatalogs(')
  } catch {
    return false
  }
})

for (const file of laneFiles) {
  const source = readFileSync(file, 'utf8')
  for (const spec of edgesOf(source).static) {
    const relative = spec.startsWith('./') || spec.startsWith('../')
    const workspace = relative ? null : workspaceDir(spec)
    if (!relative && !workspace) continue
    const target = relative
      ? resolveRelative(file, spec)
      : resolveRelative(join(workspace[0], '__resolve-probe__.ts'), `.${spec.slice(workspace[1])}`)
    if (target) continue
    problems.push({ file, text: `unresolved import ${spec}`, where: '' })
  }
}

for (const p of problems.slice(0, 15))
  console.log(`CANNOT BUILD ${p.file}${p.where ? `:${p.where}` : ''}  ${p.text}`)
console.log(`parses: files=${files.length} unbuildable=${problems.length}`)
process.exit(problems.length === 0 ? 0 : 1)
