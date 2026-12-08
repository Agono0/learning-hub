#!/usr/bin/env node
/**
 * check-test-collection.mjs — run a vitest project and say, in the run's own words, how many of the
 * files it selected actually collected.
 *
 * Why. A file that fails to collect makes vitest exit 1, so the job is red — but the line a person
 * quotes is the test count, and that line reads green: `Test Files 1 failed | 30 passed (31)` next
 * to `Tests 238 passed (238)`. Two files were absent from the suite and nothing said so (#3047).
 *
 * A count of the test files the tree holds cannot catch that: the file that failed to collect is
 * still a file in the tree, so the tree count does not move. `check-test-hygiene.mjs`'s rule 4 is
 * that count, and it answers a different question (the suite did not shrink on disk). Only the
 * runner knows which files it selected — on a `--changed` run that set is the import graph of the
 * diff, not a glob — so the runner is asked, through its own JSON report.
 *
 * The other direction is the same defect in a nicer outfit (#5824). A file that collected and then
 * executed no test — every case skipped, or a `beforeAll` that threw and took the cases with it — is
 * collected by this script's first rule and reads as exercised: the shard prints `1 failed` and
 * `3 skipped`, and a reader counting files moves on. So a selected file is also asked how many of its
 * cases ran, and one that ran none fails the run by name, unless it is on `ZERO_EXECUTED_EXEMPT` with
 * a stated reason.
 *
 * The third and fourth rules are the same defect one step earlier: the run never reached the file at
 * all. #3047's live instance was a lane that ran `apps/web/tests/deck-export-refusal-api.test.ts`
 * through a config whose include is `tests/**\/*.test.tsx`. The runner selected nothing, vitest said
 * `No test files found`, `--passWithNoTests` turned that into exit 0, and the script printed
 * `collection: 0 files selected by this run` and passed: green, having executed nothing, with the one
 * suite that mattered never reached. Two rules close it.
 *
 *   - The suite's own file set is read back from the config the run used (`globTestFiles` on each
 *     vitest project, with the run's own filters), and every file in it has to appear in the report.
 *     A run that selected fewer files than its config selects is red, whatever vitest's exit code
 *     says. A `--changed` or `--shard` run selects a subset on purpose and is not compared this way.
 *   - A file the run named on the command line has to collect something. Naming a path the config
 *     does not collect is the failure above, and it is named in the words that say so.
 *
 * The run happens in the config's own directory. Vitest takes its `root` from the process's working
 * directory and reads a config's `include` against that root, so `--config packages/core/vitest.config.ts`
 * typed at the repo root resolves `include: ['tests/**\/*.test.ts']` to the repo's `tests/` and
 * collects a different file entirely. The config is right and the run is somewhere else. A
 * package's own `test` script never meets this because it runs from the package directory; a lane
 * that reaches for a package config from the root does, and gets a green line about files it never
 * meant. So the config file's directory is the run's directory, and a path named on the command
 * line is resolved against the directory it was typed in and handed to the runner as that absolute
 * path, which matches wherever the run happens.
 *
 * A config that matches no test file at all is the same defect one step earlier: the run is green,
 * the line reads `collection: 0 files selected by this run`, and nothing was tested. A run whose
 * config selects nothing is red and names the config, unless the config says so itself, in one line
 * of its own:
 *
 *   // check-test-collection: no tests - this package is types only, its behaviour is in apps/web
 *
 * The reason is required: a declaration without one is the silent skip this gate exists to catch.
 * A declaration on a config that does select files is red as well, so it cannot outlive the truth
 * it records.
 *
 * Usage:
 *   node scripts/check-test-collection.mjs --config apps/web/vitest.dom.config.ts [vitest args...]
 *   node scripts/check-test-collection.mjs --report <json>     # read a report, run nothing
 *
 * Everything this script does not recognise is passed to `vitest run` unchanged, so
 * `bun run --filter @learning-hub/web test:dom --changed "$CI_BASE" --passWithNoTests` keeps its
 * meaning.
 *
 * Exit codes: 1 when any selected file did not collect or collected and ran no test, when the
 * config selects a file the run never reached, when a named file collected nothing, or when the
 * config selects no file at all and does not declare itself empty, naming each one; otherwise the
 * runner's own exit code, so a genuine test failure is still a failure with its own output.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'

/** Statuses a file can hold when its contents ran. Anything else with no assertion is a collection failure. */
const RAN = new Set(['passed', 'pending', 'skipped', 'todo'])

/**
 * Files allowed to collect and execute nothing, with the reason. A file belongs here only when it has
 * no case that could run on this box (a device, a speech engine, a browser the runner does not have),
 * and the reason is read out loud rather than kept as a silent skip: the entry is the record of a
 * decision, and an entry without a reason is the defect this gate exists for.
 */
export const ZERO_EXECUTED_EXEMPT = new Map([])

/** Whether a file's name is on the exempt list. Suffix rather than equality: reports carry absolute paths. */
function isExempt(name) {
  for (const path of ZERO_EXECUTED_EXEMPT.keys()) if (name.endsWith(path)) return true
  return false
}

/** How many of a file's cases ran, from the counts when the runner sends them and the cases when it does not. */
function executedTests(file) {
  const counted = Number(file?.numPassedTests ?? 0) + Number(file?.numFailedTests ?? 0)
  if (counted > 0) return counted
  const assertions = Array.isArray(file?.assertionResults) ? file.assertionResults : []
  return assertions.filter((a) => a?.status === 'passed' || a?.status === 'failed').length
}

/**
 * Split a runner's JSON report into the files that collected and the files that did not.
 *
 * A file whose tests ran and failed has `status: 'failed'` **and** assertion results, so it is not a
 * collection failure: the suite saw it, ran it, and the failure is reported where it belongs. A file
 * that never collected has no assertion results at all, which is the shape this looks for.
 */
export function collectionVerdict(report) {
  const files = Array.isArray(report?.testResults) ? report.testResults : []
  const collected = []
  const uncollected = []
  const zeroExecuted = []
  for (const file of files) {
    const name = file?.name ?? '(unnamed file)'
    const assertions = Array.isArray(file?.assertionResults) ? file.assertionResults.length : 0
    if (assertions > 0 || RAN.has(file?.status)) {
      collected.push(name)
      if (executedTests(file) === 0 && !isExempt(name)) zeroExecuted.push(name)
    } else uncollected.push(name)
  }
  return { selected: files.length, collected, uncollected, zeroExecuted }
}

/** The line a person reads, whatever the verdict. */
export function summaryLine(verdict) {
  const { selected, collected, uncollected, zeroExecuted = [] } = verdict
  if (selected === 0) return 'collection: 0 files selected by this run'
  const head =
    uncollected.length === 0
      ? `collection: ${collected.length} of ${selected} selected files collected`
      : `collection: ${collected.length} of ${selected} selected files collected, ${uncollected.length} did not collect:\n${uncollected
          .map((name) => `  ${name}`)
          .join('\n')}`
  if (zeroExecuted.length === 0) return head
  return `${head}, ${zeroExecuted.length} collected but executed no test:\n${zeroExecuted
    .map((name) => `  ${name}`)
    .join('\n')}`
}

/**
 * Options that take the next argument as their value, so that value is not read as a file filter.
 * `--config=x` and `--shard=1/2` carry theirs inline and need no entry here.
 */
const VALUE_OPTIONS = new Set([
  '-c',
  '--config',
  '--project',
  '--reporter',
  '--outputFile',
  '--outputFile.json',
  '--shard',
  '--changed',
  '--base',
  '--testNamePattern',
  '-t',
  '--exclude',
  '--dir',
  '--root',
  '--environment',
  '--pool',
  '--maxWorkers',
  '--minWorkers',
  '--testTimeout',
  '--hookTimeout',
  '--bail',
  '--retry',
  '--mode',
  '--logLevel',
  '--workspace',
  '--typecheck.include',
])

/**
 * The run's own arguments, split into the files it named, the flags it set and the values those
 * flags carry. Only the filters reach `globTestFiles`, so a `--testNamePattern 'renders a list'`
 * cannot be mistaken for a path.
 */
export function scanArgs(argv) {
  const filters = []
  const flags = new Set()
  const values = new Map()
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--report') {
      index += 1
      continue
    }
    // `vitest run` is the subcommand this wrapper passes itself, so a caller who writes it is
    // naming the subcommand and not a file filter.
    if (arg === 'run') continue
    if (!arg.startsWith('-')) {
      filters.push(arg)
      continue
    }
    const equals = arg.indexOf('=')
    const name = equals === -1 ? arg : arg.slice(0, equals)
    flags.add(name)
    if (equals !== -1) values.set(name, arg.slice(equals + 1))
    else if (VALUE_OPTIONS.has(name)) {
      values.set(name, argv[index + 1] ?? '')
      index += 1
    }
  }
  return { filters, flags, values }
}

/**
 * Where the run happens and what reaches the runner.
 *
 * `runCwd` is the config file's directory when the run names one, so a package config collects that
 * package's files whatever directory the command was typed in. `runFilters` are the paths the caller
 * named, resolved against the caller's directory: vitest matches a file filter against the file's
 * absolute path, so an absolute filter finds the file from any root, and a name that is not a path
 * (a substring, a directory that does not exist) is passed through untouched.
 */
export function runPlan(argv, cwd = process.cwd()) {
  const { filters, flags, values } = scanArgs(argv)
  const configArg = values.get('--config') ?? values.get('-c') ?? null
  const config = configArg ? resolve(cwd, configArg) : null
  const configDir = config !== null && existsSync(config) ? dirname(config) : null
  return {
    filters,
    flags,
    values,
    config,
    // A caller who names a root has said where the run belongs; the config's directory is only the
    // answer when nobody said.
    root: values.get('--root') ? resolve(cwd, values.get('--root')) : null,
    runCwd: configDir ?? cwd,
    runFilters: filters.map((filter) => {
      const path = resolve(cwd, filter)
      return existsSync(path) ? path : filter
    }),
  }
}

/**
 * The run's own arguments as the runner needs them: the config as an absolute path, because the run
 * happens in the config's directory and a path typed from somewhere else no longer means the same
 * file; named paths as absolute paths; every other flag and its value untouched.
 */
export function childArgs(argv, plan) {
  const out = []
  let next = 0
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--report') {
      index += 1
      continue
    }
    if (arg === 'run') continue
    if (!arg.startsWith('-')) {
      out.push(plan.runFilters[next] ?? arg)
      next += 1
      continue
    }
    const equals = arg.indexOf('=')
    const name = equals === -1 ? arg : arg.slice(0, equals)
    const isConfig = name === '--config' || name === '-c'
    const absolute = isConfig ? plan.config : name === '--root' ? plan.root : null
    if (equals !== -1) {
      out.push(absolute ? `${name}=${absolute}` : arg)
      continue
    }
    out.push(arg)
    if (VALUE_OPTIONS.has(name)) {
      const value = argv[index + 1] ?? ''
      index += 1
      out.push(absolute ?? value)
    }
  }
  return out
}

/** A named path that exists and is a file, so a directory filter is not held to this rule. */
function isNamedFile(filter) {
  const path = resolve(filter)
  return existsSync(path) && statSync(path).isFile()
}

/**
 * The files the config selects against the files the run reached, plus the files the run named.
 *
 * `suite` is what the config's own include/exclude resolves to (with the run's filters applied), so
 * it is the count a person means when they say "the suite". `reportFiles` is what the runner
 * actually reached. A file in the first set and not the second never ran.
 */
export function suiteVerdict(suite, reportFiles, filters = []) {
  const reached = new Set(reportFiles.map((name) => resolve(name)))
  const neverReached = suite.map((file) => resolve(file)).filter((file) => !reached.has(file))
  const namedNothing = filters
    .filter((filter) => isNamedFile(filter))
    .filter((filter) => {
      const path = resolve(filter)
      if (reached.has(path)) return false
      // A named directory is satisfied by any file under it.
      return ![...reached].some((name) => name.startsWith(path + sep))
    })
  return {
    suite: suite.length,
    reached: suite.length - neverReached.length,
    neverReached,
    namedNothing,
  }
}

/** The line for the suite comparison, or null when there is nothing to say. */
export function suiteLine(verdict) {
  const { suite, reached, neverReached, namedNothing = [] } = verdict
  const lines = []
  if (namedNothing.length > 0) {
    lines.push(
      `collection: this run failed: it named ${namedNothing.length} file(s) that collected nothing, so nothing in them was tested:\n${namedNothing
        .map((name) => `  ${name}`)
        .join('\n')}`,
    )
  }
  if (neverReached.length > 0) {
    lines.push(
      `suite: ${reached} of ${suite} files this config selects reached the report, ${neverReached.length} never did:\n${neverReached
        .map((name) => `  ${name}`)
        .join('\n')}`,
    )
  } else if (lines.length === 0 && suite > 0) {
    lines.push(`suite: ${suite} of ${suite} files this config selects collected`)
  }
  return lines.join('\n')
}

/**
 * The config's own declaration that it has no tests to collect.
 *
 * `// check-test-collection: no tests - <reason>`, on a line of its own. The reason is required: an
 * entry without one is the silent skip this gate exists for, so a declaration without a reason is
 * not an opt-out and the run stays red.
 */
export function emptyDeclaration(text) {
  const match = /^[ \t]*\/\/[ \t]*check-test-collection:[ \t]*no tests\b[ \t]*(?:[-:][ \t]*)?(.*)$/m.exec(
    text ?? '',
  )
  if (!match) return { declared: false, reason: '' }
  return { declared: true, reason: match[1].trim() }
}

/** The config file the run used, and its text: the one named, or the one vitest discovers there. */
export function configFile(plan) {
  const candidates = plan.config
    ? [plan.config]
    : ['vitest.config.ts', 'vitest.config.mts', 'vitest.config.mjs', 'vitest.config.js'].map(
        (name) => join(plan.runCwd, name),
      )
  for (const path of candidates) {
    try {
      return { path, text: readFileSync(path, 'utf8') }
    } catch {
      continue
    }
  }
  return { path: plan.config, text: '' }
}

/** How a config is named in a line a person reads: as they typed it, or absolute from elsewhere. */
export function configLabel(path) {
  if (!path) return 'vitest resolved for this run'
  const short = relative(process.cwd(), path)
  return short && !short.startsWith('..') ? short : path
}

/** The line for a run whose config selected no file at all, or declares that it has none. */
export function emptySuiteLine(label, declaration, selected) {
  if (selected > 0) {
    return `suite: the config ${label} declares no tests and selected ${selected} file(s), so the declaration is stale and needs removing`
  }
  if (declaration.declared && declaration.reason) {
    return `suite: the config ${label} declares no tests (${declaration.reason}), so this run was allowed to select nothing`
  }
  if (declaration.declared) {
    return `suite: the config ${label} declares itself empty without a reason, and the reason is the record; say why on the same line`
  }
  return `suite: the config ${label} matches no test file, and a run that selects nothing is not a pass; if the package has none, say so in the config with "// check-test-collection: no tests - <reason>"`
}

/**
 * The files the config the run used selects, through vitest's own resolver so the answer is the
 * runner's and not a second copy of the glob. Null when it cannot be read: a count this script
 * cannot take is said out loud, and the run keeps its own exit code.
 */
async function suiteFiles(config, filters, project, root) {
  let ctx
  try {
    const { createVitest } = await import('vitest/node')
    // The same root the run itself used, so this answers for the config the run ran, not for a
    // config read from wherever this process happens to be standing.
    ctx = await createVitest('test', {
      config: config ?? undefined,
      root: root ?? undefined,
      watch: false,
      run: true,
    })
    const projects = (ctx.projects ?? []).filter((entry) => {
      if (!project) return true
      const name = typeof entry.getName === 'function' ? entry.getName() : entry.name
      return name === project
    })
    const files = []
    for (const entry of projects) {
      const globbed = await entry.globTestFiles(filters)
      files.push(...(globbed?.testFiles ?? []))
    }
    return files
  } catch (error) {
    console.log(
      `suite: the files this config selects could not be read (${error?.message ?? error})`,
    )
    return null
  } finally {
    await ctx?.close?.()
  }
}

function reportPath() {
  return join(mkdtempSync(join(tmpdir(), 'lh-collection-')), 'report.json')
}

async function main(argv) {
  const reportIndex = argv.indexOf('--report')
  if (reportIndex !== -1) {
    const path = argv[reportIndex + 1]
    if (!path) {
      console.error('check-test-collection: --report needs a path to a JSON report')
      return 1
    }
    const verdict = collectionVerdict(JSON.parse(readFileSync(path, 'utf8')))
    console.log(summaryLine(verdict))
    return verdict.uncollected.length === 0 && verdict.zeroExecuted.length === 0 ? 0 : 1
  }

  const plan = runPlan(argv)
  const { filters, flags, values } = plan
  const config = configFile(plan)
  const declaration = emptyDeclaration(config.text)
  const declaresEmpty = declaration.declared && declaration.reason !== ''
  const output = reportPath()
  const run = spawnSync(
    process.execPath,
    [
      join(import.meta.dirname, '..', 'node_modules', 'vitest', 'vitest.mjs'),
      'run',
      ...childArgs(argv, plan),
      // A config that says it has no tests is the one case where the runner's "No test files found"
      // is the answer rather than the failure.
      ...(declaresEmpty && !flags.has('--passWithNoTests') ? ['--passWithNoTests'] : []),
      '--reporter=default',
      '--reporter=json',
      `--outputFile.json=${output}`,
    ],
    { stdio: 'inherit', cwd: plan.runCwd },
  )

  let report = null
  try {
    report = JSON.parse(readFileSync(output, 'utf8'))
  } catch {
    // The runner died before it could write a report (a bad flag, a missing config, a killed
    // process). Its own output and exit code are the verdict then; there is nothing to count.
    console.log('collection: no report written by this run, so the file count is unknown')
    rmSync(output, { force: true })
    return run.status ?? 1
  }
  rmSync(output, { force: true })

  const verdict = collectionVerdict(report)
  console.log(summaryLine(verdict))
  let red = verdict.uncollected.length > 0 || verdict.zeroExecuted.length > 0

  // A `--changed` or `--shard` run selects a subset of the suite on purpose, so comparing its file
  // count with the config's would fail every honest shard. The named-file rule still applies.
  const subsetRun = flags.has('--changed') || flags.has('--shard')
  const namedNothing = suiteVerdict([], report.testResults?.map((file) => file.name) ?? [], filters)
  const suite = subsetRun
    ? null
    : await suiteFiles(
        plan.config,
        plan.runFilters,
        values.get('--project'),
        plan.root ?? plan.runCwd,
      )
  if (suite !== null) {
    const comparison = suiteVerdict(
      suite,
      report.testResults?.map((file) => file.name) ?? [],
      filters,
    )
    const line = suiteLine(comparison)
    if (line) console.log(line)
    if (comparison.neverReached.length > 0 || comparison.namedNothing.length > 0) red = true
    // A config that selects nothing observed nothing, whatever the runner's exit code says. A run
    // that named files is the named-file rule's business: its filters can empty the suite without
    // the config having nothing to collect.
    if (filters.length === 0 && (suite.length === 0 || declaration.declared)) {
      console.log(emptySuiteLine(configLabel(config.path), declaration, suite.length))
      if (!(suite.length === 0 && declaresEmpty)) red = true
    }
  } else if (namedNothing.namedNothing.length > 0) {
    console.log(suiteLine(namedNothing))
    red = true
  }

  if (red) return 1
  return run.status ?? 1
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(await main(process.argv.slice(2)))
