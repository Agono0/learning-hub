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
 * One directory is exempt: `scripts/fixtures/` holds files that exist in order to be unparseable.
 * `scripts/project-partition-tsc.test.mjs` plants one file per outcome of the partition typecheck
 * and asserts that the runner names the syntax-aborted one, so the planted file has to stay
 * unparseable and this gate has to not count it. The exemption is that one path and nothing else -
 * `scripts/fixtures.ts`, a nested `scripts/fixtures/` under another root, or any other directory
 * still fails, and `scripts/check-esbuild-parses.test.mjs` proves both halves of that.
 *
 * Usage: node scripts/check-esbuild-parses.mjs [--changed]
 */
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'esbuild'

/** The one directory whose files are allowed not to parse: planted fixtures, not product code. */
export const EXEMPT_DIR = 'scripts/fixtures/'

/** True for a repo-relative path inside {@link EXEMPT_DIR}, and for nothing else. */
export function isParseExempt(file) {
  return file.replace(/^\.\//, '').startsWith(EXEMPT_DIR)
}

const loaderFor = (f) =>
  f.endsWith('.tsx') ? 'tsx' : f.endsWith('.mts') ? 'ts' : f.endsWith('.cts') ? 'ts' : 'ts'

const CONCURRENCY = 32

/**
 * The files esbuild cannot build, out of `files`. An exempt path is skipped here rather than by the
 * caller, so a test can prove the skip and the failure through the same door.
 */
export async function unbuildable(files) {
  const checked = files.filter((f) => !isParseExempt(f))
  const problems = []
  for (let i = 0; i < checked.length; i += CONCURRENCY) {
    const batch = checked.slice(i, i + CONCURRENCY)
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
  return problems
}

function trackedFiles() {
  const changedOnly = process.argv.includes('--changed')
  const list = changedOnly
    ? execSync('git diff --name-only --diff-filter=ACMR origin/main...HEAD', { maxBuffer: 1e9 })
    : execSync('git ls-files', { maxBuffer: 1e9 })
  return list
    .toString()
    .split('\n')
    .map((f) => f.trim())
    .filter((f) => /\.(ts|tsx|mts|cts)$/.test(f))
    .filter(
      (f) => !f.startsWith('node_modules/') && !/(^|\/)\.next\//.test(f) && !/(^|\/)dist\//.test(f),
    )
}

async function main() {
  const files = trackedFiles()
  const exempt = files.filter((f) => isParseExempt(f))
  const problems = await unbuildable(files)
  for (const p of problems.slice(0, 15))
    console.log(`CANNOT BUILD ${p.file}${p.where ? `:${p.where}` : ''}  ${p.text}`)
  console.log(
    `parses: files=${files.length - exempt.length} exempt=${exempt.length} unbuildable=${problems.length}`,
  )
  return problems.length === 0 ? 0 : 1
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().then((code) => process.exit(code))
}
