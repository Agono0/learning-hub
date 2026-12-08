/**
 * Every TypeScript file in the tree has to be a file a parser can build.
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
 * ## The two engines, and why there are two
 *
 * esbuild is the first engine: it is the one this gate was written against, and it rejects the
 * duplicate declaration that put the gate here. It is a dev dependency, so on a box with no
 * `node_modules` - the landing lane's - the module is not there, and a static `import 'esbuild'` at
 * the top made the whole gate fail to load rather than answer anything.
 *
 * TypeScript's parser is the second: `createSourceFile` plus `parseDiagnostics`, no program, no type
 * resolution, no memory ceiling. It is slower per file than esbuild's transform and it catches the
 * syntax class the tree has actually shipped - on 2026-12-08 `apps/web/src/components/SelfExplanationStudio.tsx`
 * had a `</p>` with no opening tag at five sites, which esbuild reported as `Unexpected closing "p"
 * tag does not match opening "Panel" tag` and which the tree carried to main unnoticed because CI is
 * paused.
 *
 * The two do not answer the same question, so the gate says which one answered: TypeScript's parser
 * sees syntax, so it does not reject the duplicate declaration esbuild refuses. `engine=` in the
 * summary line is that disclosure. Neither installed is exit 2 with both named, because a box that
 * cannot parse the tree must not report it clean.
 *
 * One directory is exempt, and it is named rather than described: `scripts/fixtures/` holds inputs
 * that exist in order to fail. partition-tsc/syntax.ts is 24 bytes of `export const broken = {` so
 * project-partition-tsc.test.mjs can prove the typecheck reports `syntax-aborted` instead of a clean
 * partition; a fixture esbuild can build tests nothing. #4520 added it and this gate went red on the
 * file it was written to break. The exemption is that prefix and nothing else - `scripts/fixtures.ts`,
 * a `scripts/fixtures/` nested under another root, and every other directory still fail - and
 * scripts/check-esbuild-parses.test.mjs proves both halves through the same function the gate uses.
 *
 * Usage: node scripts/check-esbuild-parses.mjs [--changed]
 */
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The one directory whose files are allowed not to parse: planted fixtures, not product code. */
export const EXEMPT_DIR = 'scripts/fixtures/'

/** True for a repo-relative path inside {@link EXEMPT_DIR}, and for nothing else. */
export function isParseExempt(file) {
  return file.replace(/^\.\//, '').startsWith(EXEMPT_DIR)
}

const loaderFor = (f) =>
  f.endsWith('.tsx') ? 'tsx' : f.endsWith('.mts') ? 'ts' : f.endsWith('.cts') ? 'ts' : 'ts'

const CONCURRENCY = 32

/** A module that is not installed, as opposed to a module that threw while loading. */
const isMissingModule = (error) =>
  error?.code === 'ERR_MODULE_NOT_FOUND' || error?.code === 'MODULE_NOT_FOUND'

/** Neither engine is installed: the gate cannot answer, which is exit 2 and not a pass. */
export class NoParseEngine extends Error {
  constructor(missing) {
    super(`no parse engine: ${missing.join('; ')}`)
    this.name = 'NoParseEngine'
    this.missing = missing
  }
}

/**
 * The engine that answers: esbuild when it is installed, else TypeScript's parser, else `name: null`
 * with both failures in `missing`. The import is lazy so that a box without `node_modules` gets a
 * named exit 2 from the gate instead of a module-load stack from node.
 */
export async function loadEngine() {
  const missing = []
  try {
    const { transform } = await import('esbuild')
    return { name: 'esbuild', transform }
  } catch (error) {
    if (!isMissingModule(error)) throw error
    missing.push(`esbuild: ${String(error.message).split('\n')[0]}`)
  }
  try {
    const ts = await import('typescript')
    return { name: 'typescript', ts }
  } catch (error) {
    if (!isMissingModule(error)) throw error
    missing.push(`typescript: ${String(error.message).split('\n')[0]}`)
  }
  return { name: null, missing }
}

/** One file through the engine that was resolved. A file that cannot be read is a finding. */
async function checkOne(file, cwd, engine, problems) {
  let source
  try {
    source = readFileSync(resolve(cwd, file), 'utf8')
  } catch (error) {
    // A file the sweep cannot read is a file it did not check. Skipping it silently is how a
    // gate ends up green over a tree it never looked at, so it is a finding with the reason.
    problems.push({ file, text: `cannot read: ${error?.message ?? String(error)}`, where: '' })
    return
  }
  if (engine.name === 'esbuild') {
    try {
      await engine.transform(source, {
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
    return
  }
  const ts = engine.ts
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, kind)
  const first = (parsed.parseDiagnostics ?? [])[0]
  if (!first) return
  const at =
    typeof first.start === 'number' ? parsed.getLineAndCharacterOfPosition(first.start) : null
  problems.push({
    file,
    text: ts.flattenDiagnosticMessageText(first.messageText, ' '),
    where: at ? `${at.line + 1}:${at.character + 1}` : '',
  })
}

/**
 * The files the engine cannot build, out of `files`. The exempt prefix is skipped here rather than
 * by the caller, so the test can prove the skip and the failure through one door.
 */
export async function unbuildable(files, { cwd = process.cwd(), engine } = {}) {
  const resolved = engine ?? (await loadEngine())
  if (!resolved.name) throw new NoParseEngine(resolved.missing)
  const checked = files.filter((f) => !isParseExempt(f))
  const problems = []
  for (let i = 0; i < checked.length; i += CONCURRENCY) {
    const batch = checked.slice(i, i + CONCURRENCY)
    await Promise.all(batch.map((file) => checkOne(file, cwd, resolved, problems)))
  }
  return problems
}

export function trackedFiles({ changedOnly = false, cwd = process.cwd() } = {}) {
  const list = changedOnly
    ? execSync('git diff --name-only --diff-filter=ACMR origin/main...HEAD', {
        cwd,
        maxBuffer: 1e9,
      })
    : execSync('git ls-files', { cwd, maxBuffer: 1e9 })
  return list
    .toString()
    .split('\n')
    .map((f) => f.trim())
    .filter((f) => /\.(ts|tsx|mts|cts)$/.test(f))
    .filter(
      (f) => !f.startsWith('node_modules/') && !/(^|\/)\.next\//.test(f) && !/(^|\/)dist\//.test(f),
    )
}

/**
 * The gate. Returns the exit code: 0 only when every non-exempt tracked file parses, 1 when one does
 * not, 2 when no engine is installed and the question could not be asked at all. Every unbuildable
 * file is printed with its path, because the finding is the file, and a truncated list is a gate that
 * reports a number nobody can act on.
 *
 * `cwd` and `log` exist so the test can prove the code this function returns on a tree with a
 * planted broken file, rather than only proving the helper underneath it. `resolveEngine` exists so a
 * case can prove the exit-2 path without uninstalling anything.
 */
export async function main({
  argv = process.argv,
  cwd = process.cwd(),
  log = console.log,
  resolveEngine = loadEngine,
} = {}) {
  const files = trackedFiles({ changedOnly: argv.includes('--changed'), cwd })
  const exempt = files.filter((f) => isParseExempt(f))
  const engine = await resolveEngine()
  if (!engine.name) {
    log(`parses: could not start - ${engine.missing.join('; ')}`)
    log(
      '  install the tree (npm ci), or typescript alone (npm i typescript@5.6.3); a box that cannot parse the tree must not report it clean',
    )
    return 2
  }
  const problems = await unbuildable(files, { cwd, engine })
  for (const p of problems) log(`CANNOT BUILD ${p.file}${p.where ? `:${p.where}` : ''}  ${p.text}`)
  log(
    `parses: engine=${engine.name} files=${files.length - exempt.length} exempt=${exempt.length} unbuildable=${problems.length}`,
  )
  return problems.length === 0 ? 0 : 1
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().then((code) => {
    process.exitCode = code
    process.exit(code)
  })
}
