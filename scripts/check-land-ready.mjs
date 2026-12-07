#!/usr/bin/env node
/**
 * The rung that was missing: a check a landing runs on the tree it is about to push.
 *
 * Why. Three commits walked past gates that already existed and would have failed them (#5898,
 * #5899, the 750 intake import), and the only thing that noticed was a test nobody runs on main.
 * `scripts/run-checks.mjs` names `check:surface-catalogs` and carries a comment describing exactly
 * this drift; it never ran, because a landing pushes and the runner does not. So this is not a new
 * gate: it runs the generators' own `--check`, and adds the two classes nothing checked on the way
 * out - a registry entry whose symbol is neither imported nor declared, and a duplicate binding or
 * object key in a file the landing touches.
 *
 * It runs in seconds, on purpose. A pre-land check that takes a minute is the check that gets
 * skipped, which is the failure this file exists to stop.
 *
 *   node scripts/check-land-ready.mjs                    # against origin/main, from this tree
 *   node scripts/check-land-ready.mjs --base HEAD~1      # a different landing base
 *   node scripts/check-land-ready.mjs --root /tmp/other  # another checkout (a worktree at an old commit)
 *
 * Four sections, reported separately so a failure names its own artifact:
 *   1. generated artifacts - every generator's own `--check`, one line each.
 *   2. registry symbols - in a file this landing touches, a top-level array of bare identifiers (a
 *      registry) must have every element bound: imported, declared, or an enum member. The 750
 *      break was `intakeOwnerMigration` registered in `packages/db/src/migrations/index.ts` with no
 *      import, and this says so in one line instead of a TS2304 inside a partition run.
 *   3. duplicate bindings and duplicate object keys, in the touched files only. The whole-tree
 *      versions are `check:duplicate-bindings` and `check:dupe-keys` in `scripts/run-checks.mjs`;
 *      this one is scoped so it stays fast, and so a landing is not blocked by a duplicate that was
 *      already there.
 *   4. the gates the pull-request template asks the author to confirm, run on this tree instead of
 *      trusted as a tick. The template's "`npm run check:direction` passes" and "`check:scope-order`
 *      passes" were claims nothing checked: `check:direction` went red on main in c1246e0b and no
 *      run refused it. `check:direction` runs on every landing because it takes a second;
 *      `check:scope-order` runs only when the landing touches `apps/web`, because it spawns tsc and
 *      that is the case the template names it for. A gate that could not run exits 2, and this
 *      script then exits 2 rather than reading it as a pass. A red the gate names in a file this
 *      landing does not touch is reported as the base's, not as this landing's failure. The rest of
 *      the template (tsc, `check`, lint, render verification) stays with the author: it does not fit
 *      in seconds, and a slow pre-land check is the check that gets skipped.
 *   5. eslint on the touched files, with warnings as errors. This is the one class no gate could
 *      catch: `@typescript-eslint/no-unused-vars` is a warning in eslint.config.mjs, CI runs eslint
 *      without `--max-warnings`, and Biome's two hook rules say nothing about an unused import, so a
 *      dead import reaches main as a warning nobody reads. A landing is the last cheap place to
 *      catch it, and this file is the thing a landing runs on the tree it is about to push. It is
 *      here rather than in a workflow because Actions does not run on this repo, and a check that
 *      never runs is the defect this file exists to stop.
 *
 * Exit 0 when every section passes, 1 when any fails, 2 when it could not run (a base git cannot
 * resolve). 2 is the repo's could-not-run, and a landing must not read it as a pass.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const here = dirname(dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
const flag = (name) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : null
}
const root = flag('--root') ?? here
const base = flag('--base') ?? 'origin/main'

const failures = []
const couldNotRun = []
const lines = []

function run(command, commandArgs, options = {}) {
  return spawnSync(command, commandArgs, { cwd: root, encoding: 'utf8', ...options })
}

/**
 * V8's default old-space ceiling on the worker box is smaller than `check-scope-order` needs: it
 * scans 5,095 files under `apps/web` in one `tsc --noResolve` pass and peaks around 1.4 GB, which
 * the default heap aborts on (SIGABRT, reported as COULD-NOT-RUN). Raising the ceiling lets the
 * same single scan finish in about 25 s; nothing about what the gate proves changes.
 */
const GATE_NODE_OPTIONS = [process.env.NODE_OPTIONS, '--max-old-space-size=2560']
  .filter(Boolean)
  .join(' ')

/** 1. Every generator's own verdict, named separately. */
function checkGenerators() {
  const before = failures.length
  const generators = [
    { label: 'surface catalogs', script: 'scripts/gen-surface-catalogs.mjs', via: 'tsx' },
    { label: 'surface manifests', script: 'scripts/gen-surface-manifests.mjs', via: 'tsx' },
    { label: 'lane catalogs', script: 'scripts/gen-lane-catalogs.mjs', via: 'node' },
    { label: 'key-route policy', script: 'scripts/gen-key-route-policy.mjs', via: 'node' },
  ]
  let ran = 0
  for (const generator of generators) {
    const script = join(root, generator.script)
    if (!existsSync(script)) continue
    const command =
      generator.via === 'tsx' ? join(root, 'node_modules', '.bin', 'tsx') : process.execPath
    if (generator.via === 'tsx' && !existsSync(command)) {
      failures.push(`${generator.label}: could not run - node_modules/.bin/tsx is missing`)
      continue
    }
    const result = run(command, [script, '--check'])
    ran += 1
    if (result.status === 0) continue
    // A generator that died - missing module, missing binary, killed - prints a stack whose first
    // line is a file position and says nothing. Quote the line that names the error instead, and
    // say so when there was no verdict at all: a crash is not a finding.
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    const lines = output
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    const named = lines.find((line) => /(Error|ERR_[A-Z_]+|Cannot find|not installed|SIG[A-Z]+|killed)/.test(line))
    const reason = named ?? lines[0] ?? `--check exited ${result.status}`
    const how = result.signal
      ? `killed by ${result.signal}`
      : result.status === null
        ? 'did not exit'
        : `exit ${result.status}`
    const verdict = named ? '' : ' - this is the crash, not a verdict on the tree'
    failures.push(`${generator.label}: ${reason} (${generator.script} --check, ${how})${verdict}`)
  }
  lines.push(
    `generated artifacts: ${failures.length > before ? 'FAIL' : 'ok'} (${ran} generator(s) checked)`,
  )
}

/** The files this landing changes, relative to the base. */
function touchedFiles() {
  const diff = run('git', ['diff', '--name-only', '--diff-filter=ACMR', base])
  if (diff.status !== 0) return []
  return diff.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/** 4. The gates the pull-request template asks the author to confirm, run here instead. */
function checkTemplateGates() {
  const before = failures.length
  const touched = touchedFiles()
  const touchedWeb = touched.some((file) => file.startsWith('apps/web/'))
  const gates = [
    { label: 'check:direction', script: 'scripts/check-logical-direction.mjs', when: true },
    { label: 'check:scope-order', script: 'scripts/check-scope-order.mjs', when: touchedWeb },
  ]
  let ran = 0
  const skipped = []
  const inherited = []
  for (const gate of gates) {
    if (!gate.when) {
      skipped.push(gate.label)
      continue
    }
    const script = join(root, gate.script)
    if (!existsSync(script)) {
      failures.push(`${gate.label}: could not run - ${gate.script} is missing`)
      continue
    }
    const result = run(process.execPath, [script], { env: { ...process.env, NODE_OPTIONS: GATE_NODE_OPTIONS } })
    ran += 1
    if (result.status === 0) continue
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    const first = output
      .split('\n')
      .map((line) => line.trim())
      .find(Boolean)
    if (result.status === 2) {
      couldNotRun.push(`${gate.label}: ${first || 'exited 2'} (${gate.script})`)
      continue
    }
    // A red the gate names in a file this landing does not touch belongs to the base. A landing is
    // answerable for its own files, not for main: the same rule section 3 already keeps for a
    // duplicate that was there before.
    if (!touched.some((file) => output.includes(file))) {
      inherited.push(`${gate.label}: ${first || `exited ${result.status}`}`)
      continue
    }
    failures.push(`${gate.label}: ${first || `exited ${result.status}`} (${gate.script})`)
  }
  const verdict = failures.length > before ? 'FAIL' : couldNotRun.length ? 'COULD-NOT-RUN' : 'ok'
  lines.push(
    `template gates: ${verdict} (${ran} gate(s) run on this tree${
      skipped.length ? `, ${skipped.join(' and ')} not applicable to this landing` : ''
    })`,
  )
  for (const note of inherited) {
    lines.push(`template gates: red on the base, not this landing - ${note}`)
  }
}

/** 2 and 3. The touched files: a registry entry nothing binds, a binding or key declared twice. */
async function checkTouchedFiles() {
  const diff = run('git', ['diff', '--name-only', '--diff-filter=ACMR', base])
  if (diff.status !== 0) {
    console.error(
      `land-ready: could not diff against ${base} (${(diff.stderr ?? '').trim() || `exit ${diff.status}`}), so no touched file was checked`,
    )
    process.exit(2)
  }
  const touched = diff.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((file) => /\.(ts|tsx|mts|cts)$/.test(file) && !file.endsWith('.d.ts'))

  const ts = await loadTypeScript()
  const registryFailures = []
  const duplicateFailures = []
  let scanned = 0

  for (const file of touched) {
    const full = join(root, file)
    if (!existsSync(full)) continue
    const source = ts.createSourceFile(
      full,
      readFileSync(full, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )

    const bound = new Set()
    const fromImport = new Set()
    const lineOf = new Map()
    const registries = []
    const duplicateBinding = (name, line) => {
      if (!bound.has(name)) return false
      duplicateFailures.push(
        `${file}: ${name} is bound twice at module scope (lines ${lineOf.get(name)} and ${line})`,
      )
      return true
    }
    const addImport = (name, line) => {
      duplicateBinding(name, line)
      bound.add(name)
      fromImport.add(name)
      if (!lineOf.has(name)) lineOf.set(name, line)
    }
    const addDeclaration = (name, line) => {
      // Only a collision with an import is reported: declaration merging, overloads and a type
      // alias beside a value of the same name are all legal TypeScript.
      if (fromImport.has(name)) duplicateBinding(name, line)
      bound.add(name)
      if (!lineOf.has(name)) lineOf.set(name, line)
    }
    const lineAt = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1

    for (const statement of source.statements) {
      if (ts.isImportDeclaration(statement) && statement.importClause) {
        const clause = statement.importClause
        if (clause.name) addImport(clause.name.text, lineAt(clause.name))
        const bindings = clause.namedBindings
        if (bindings && ts.isNamespaceImport(bindings))
          addImport(bindings.name.text, lineAt(bindings.name))
        if (bindings && ts.isNamedImports(bindings)) {
          for (const element of bindings.elements)
            addImport(element.name.text, lineAt(element.name))
        }
        continue
      }
      if (ts.isVariableStatement(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (!ts.isIdentifier(declaration.name)) continue
          addDeclaration(declaration.name.text, lineAt(declaration.name))
          // The registry shape: a top-level array literal whose elements are all bare identifiers.
          const init = declaration.initializer
          if (!init || !ts.isArrayLiteralExpression(init)) continue
          if (init.elements.length < 3) continue
          if (!init.elements.every((element) => ts.isIdentifier(element))) continue
          registries.push({
            name: declaration.name.text,
            elements: init.elements.map((e) => e.text),
          })
        }
        continue
      }
      if (statement.name && ts.isIdentifier(statement.name)) {
        addDeclaration(statement.name.text, lineAt(statement.name))
      }
      if (ts.isEnumDeclaration(statement)) {
        for (const member of statement.members) {
          if (member.name && ts.isIdentifier(member.name)) bound.add(member.name.text)
        }
      }
    }

    for (const registry of registries) {
      for (const element of registry.elements) {
        if (!bound.has(element)) {
          registryFailures.push(
            `${file}: ${element} is in ${registry.name} but is neither imported nor declared here (TS2304 in any typecheck)`,
          )
        }
      }
    }

    // Duplicate object keys, in this file only: a second property of the same name in one literal.
    const visit = (node) => {
      if (ts.isObjectLiteralExpression(node)) {
        const seen = new Map()
        for (const property of node.properties) {
          const name = property.name
          const key = name && (ts.isIdentifier(name) || ts.isStringLiteral(name)) ? name.text : null
          if (!key) continue
          if (seen.has(key)) {
            duplicateFailures.push(
              `${file}: object key "${key}" appears at lines ${seen.get(key)} and ${lineAt(name)}`,
            )
          } else {
            seen.set(key, lineAt(name))
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    scanned += 1
  }

  lines.push(
    `registry symbols: ${registryFailures.length ? 'FAIL' : 'ok'} (${scanned} touched file(s) scanned)`,
  )
  lines.push(
    `duplicate bindings and keys: ${duplicateFailures.length ? 'FAIL' : 'ok'} (${scanned} touched file(s) scanned)`,
  )
  failures.push(...registryFailures, ...duplicateFailures)
}

/** 5. eslint on the touched files, warnings as errors. */
function checkLint(touched) {
  const before = failures.length
  const binary = join(root, 'node_modules', '.bin', 'eslint')
  if (!existsSync(binary)) {
    couldNotRun.push('eslint: node_modules/.bin/eslint is missing')
    lines.push('eslint on the touched files: COULD-NOT-RUN (0 file(s))')
    return
  }
  const files = touched
    .filter((file) => /\.(ts|tsx|mts|cts)$/.test(file) && !file.endsWith('.d.ts'))
    .filter((file) => existsSync(join(root, file)))
  if (!files.length) {
    lines.push('eslint on the touched files: ok (0 file(s))')
    return
  }
  // `--max-warnings 0` is the point of this section, not a detail: every rule that would have
  // caught the classes above is configured as a warning, so without it this section reports ok on
  // the very tree it exists to stop.
  const result = run(binary, ['--max-warnings', '0', '--no-warn-ignored', ...files])
  if (result.status === 0) {
    lines.push(`eslint on the touched files: ok (${files.length} file(s), warnings as errors)`)
    return
  }
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const diagnostics = output.filter((line) => /\s(error|warning)\s/.test(line))
  for (const line of (diagnostics.length ? diagnostics : output).slice(0, 5)) {
    failures.push(`eslint: ${line}`)
  }
  if (failures.length === before) failures.push(`eslint: exited ${result.status} with no diagnostic line`)
  lines.push(`eslint on the touched files: FAIL (${files.length} file(s), warnings as errors)`)
}

/**
 * 5. The hub worker still bundles, both route tables still agree, and the boot closure still fits.
 *
 * Why a bundle in the landing path: on 2026-12-07 main was unbuildable from 15:48 to 16:31 -
 * `breathingProtocolSchema` and `updateTagInputSchema` were deleted with their importers left in
 * place - and three landings went into that tree. Nothing else in this script compiles anything: it
 * checks manifests, registries, duplicate bindings, eslint on the touched files and generated
 * artifacts, so a green run of all of it is not a build verdict. This test is. It failed naming the
 * file, the line and the missing export on both breaks, in seconds, when nothing else did.
 */
function checkWorkerRegistry() {
  const before = failures.length
  const script = join(root, 'scripts/hub-worker-lazy-registry.test.mjs')
  if (!existsSync(script)) {
    couldNotRun.push('hub worker registry: scripts/hub-worker-lazy-registry.test.mjs is missing')
    lines.push('hub worker registry: COULD-NOT-RUN (the test that proves the build is missing)')
    return
  }
  // esbuild's service dies under the box's default old-space ceiling on a cold run, which reads as a
  // broken worker rather than a starved one. Same reason as GATE_NODE_OPTIONS above.
  const env = { ...process.env, NODE_OPTIONS: GATE_NODE_OPTIONS }
  // A `node --test` started from inside another test runner is skipped with a warning and exits 0, so
  // the build verdict would be a green with no tests run. The lander is not a test runner, but a test
  // that exercises this step is, so the context is cleared for the child either way.
  delete env.NODE_TEST_CONTEXT
  const result = run(process.execPath, ['--test', script], { env, maxBuffer: 32 * 1024 * 1024 })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  if (result.status === 0 && /skipping running files|^# pass 0$/m.test(output)) {
    couldNotRun.push('hub worker registry: node --test skipped the file, so nothing proved the build')
    lines.push('hub worker registry: COULD-NOT-RUN (the test runner skipped the file)')
    return
  }
  if (result.status === 0) {
    lines.push(
      'hub worker registry: ok (the worker bundles, the eager and lazy route tables agree, the boot closure is under budget)',
    )
    return
  }
  // Both bundle tests report the same esbuild errors, so the same line arrives twice; a reader needs
  // it once. The `not ok` lines are kept only when nothing named the cause.
  const named = [...new Set(output.split('\n').map((line) => line.trim()).filter((line) => /ERROR:/.test(line)))]
  for (const line of (named.length ? named : [`the build test exited ${result.status} with no named failure`]).slice(0, 6)) {
    failures.push(`hub worker registry: ${line}`)
  }
  lines.push(`hub worker registry: FAIL (${failures.length - before} finding(s)) - this tree does not build`)
}

// A diagnostic mode for the build verdict alone: it is the step that costs seconds, and it is what
// proved tonight's two breaks, so it can be asked for on its own.
if (args.includes('--worker-only')) {
  checkWorkerRegistry()
  for (const line of lines) console.log(`land-ready: ${line}`)
  for (const failure of failures) console.error(`land-ready: FAIL ${failure}`)
  for (const blocked of couldNotRun) console.error(`land-ready: COULD-NOT-RUN ${blocked}`)
  process.exit(failures.length ? 1 : couldNotRun.length ? 2 : 0)
}

checkGenerators()
checkTemplateGates()
await checkTouchedFiles()
checkLint(touchedFiles())
checkWorkerRegistry()

for (const line of lines) console.log(`land-ready: ${line}`)
if (!failures.length && !couldNotRun.length) {
  console.log(
    `land-ready: ok - nothing this landing would push is stale, unbound, duplicated or unlinted (base ${base})`,
  )
  process.exit(0)
}
for (const failure of failures) console.error(`land-ready: FAIL ${failure}`)
for (const blocked of couldNotRun) console.error(`land-ready: COULD-NOT-RUN ${blocked}`)
if (!failures.length) {
  console.error(
    `land-ready: could not run - ${couldNotRun.length} check(s) did not fit, so this landing is unverified rather than clean`,
  )
  process.exit(2)
}
console.error(`land-ready: ${failures.length} failure(s)`)
process.exit(1)
