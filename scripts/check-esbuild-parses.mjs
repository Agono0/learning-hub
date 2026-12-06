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
 * One exemption exists, and it is by exact path: `scripts/fixtures/partition-tsc/syntax.ts` is
 * unbuildable on purpose. That directory holds clean.ts, typed.ts, syntax.ts and fake-tsc.sh, and
 * the partition typecheck (#4520) drives its "syntax error" outcome from this file, so a whole-tree
 * "everything must build" rule applied to it is the rule being wrong rather than the file. The
 * exemption is a path, never a directory or a basename: a copy of that fixture anywhere else still
 * fails, and `check:parses:test` holds both directions - an unbuildable file elsewhere is still
 * reported, and the exempt fixture is still unbuildable, so the exemption cannot outlive its reason.
 *
 * Usage: node scripts/check-esbuild-parses.mjs [--changed]
 */
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { transform } from 'esbuild'

/** Files that are supposed to be unbuildable, by exact repo path, each with the reason. */
export const EXEMPT_UNBUILDABLE = new Map([
  [
    'scripts/fixtures/partition-tsc/syntax.ts',
    'Fixture, unbuildable on purpose: the partition typecheck (#4520) names its four outcomes, and ' +
      'this file is what makes the "syntax error" outcome fire. Its siblings clean.ts and typed.ts ' +
      'are the buildable cases. Exempt by exact path only, so a copy anywhere else still fails.',
  ],
])

/** True when this exact path is exempt. A directory or a basename never is. */
export function isExemptUnbuildable(file) {
  return EXEMPT_UNBUILDABLE.has(file)
}

/** The candidate files from `git ls-files` output, minus the exempt fixtures. */
export function selectFiles(list) {
  return list
    .toString()
    .split('\n')
    .map((f) => f.trim())
    .filter((f) => /\.(ts|tsx|mts|cts)$/.test(f))
    .filter(
      (f) => !f.startsWith('node_modules/') && !/(^|\/)\.next\//.test(f) && !/(^|\/)dist\//.test(f),
    )
    .filter((f) => !isExemptUnbuildable(f))
}

const loaderFor = (f) =>
  f.endsWith('.tsx') ? 'tsx' : f.endsWith('.mts') ? 'ts' : f.endsWith('.cts') ? 'ts' : 'ts'

/** Transform every file in `files` and return the ones esbuild refuses, with the first error. */
export async function scan(files) {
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
          await transform(source, {
            loader: loaderFor(file),
            sourcefile: file,
            logLevel: 'silent',
          })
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
  return problems
}

async function main() {
  const changedOnly = process.argv.includes('--changed')
  const list = changedOnly
    ? execSync('git diff --name-only --diff-filter=ACMR origin/main...HEAD', { maxBuffer: 1e9 })
    : execSync('git ls-files', { maxBuffer: 1e9 })

  const files = selectFiles(list)
  const problems = await scan(files)

  for (const p of problems.slice(0, 15))
    console.log(`CANNOT BUILD ${p.file}${p.where ? `:${p.where}` : ''}  ${p.text}`)
  console.log(`parses: files=${files.length} unbuildable=${problems.length}`)
  for (const file of EXEMPT_UNBUILDABLE.keys()) console.log(`parses: exempt by path: ${file}`)
  process.exit(problems.length === 0 ? 0 : 1)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main()
