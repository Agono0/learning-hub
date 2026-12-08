#!/usr/bin/env node
/**
 * Regenerate the checked-in artifacts a generator writes, then verify the result.
 *
 * The land-time gate could only ever refuse a stale generated file: it runs each generator's
 * `--check`, and nothing in the landing path ever ran one with `--write`. On 2026-12-07 that cost a
 * landing (#6283) a run for a stale surface catalog that the repo can produce itself. This module is
 * the missing half.
 *
 * Two rules, and the second is what makes it safe:
 *
 *   1. Regenerate, then re-verify. If a generator's own `--check` still fails on the regenerated
 *      tree, the branch is wrong and the landing stops, naming the generator.
 *   2. Never overwrite a lane's work with the generator's answer. If a generated file carried a line
 *      the branch itself added, and the regenerated output no longer has it, the landing stops and
 *      names the file and the line. Committing the generator's answer there would delete a person's
 *      change and call it maintenance.
 *
 * Baselines are not here on purpose. A ratchet whose baseline is rewritten from the state it is about
 * to bless can only ever see future drift, so a baseline moving itself at land time is a gate that
 * cannot fail. Those stay refusals.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * Class A: deterministic generators whose output is checked in and whose own `--check` can verify it.
 * `via` records what each one was believed to need when this list was written. It is no longer how
 * anything is run: every generator goes through the same ladder below, because a generator that needs
 * a toolchain to start is a generator that never runs on the box the landings happen on (#8402).
 */
export const GENERATORS = [
  { label: 'surface catalogs', script: 'scripts/gen-surface-catalogs.mjs', via: 'tsx' },
  { label: 'surface manifests', script: 'scripts/gen-surface-manifests.mjs', via: 'tsx' },
  { label: 'lane catalogs', script: 'scripts/gen-lane-catalogs.mjs', via: 'node' },
  { label: 'key-route policy', script: 'scripts/gen-key-route-policy.mjs', via: 'node' },
  { label: 'vendored index', script: 'scripts/gen-vendored-index.mjs', via: 'node' },
  { label: 'enforcement wiring', script: 'scripts/enforcement-wiring.mjs', via: 'node' },
  { label: 'gate map', script: 'scripts/gate-map.mjs', via: 'node' },
  { label: 'schema ddl snapshot', script: 'scripts/gen-schema-ddl-snapshot.ts', via: 'tsx' },
  { label: 'motion map', script: 'scripts/motion-map.mjs', via: 'node' },
  { label: 'route baseline', script: 'scripts/generate-undeclared-routes.ts', via: 'tsx' },
]

/**
 * Baselines the write pass can touch: a generated file that records accepted debt rather than deriving
 * an answer.
 *
 * The difference decides what a landing may do with it. A derived artefact is a function of the tree, so
 * rewriting it loses nothing: if the tree is right, the artefact it implies is right. A baseline is a
 * record of a decision - these routes answer without a declared access, and that is accepted for now -
 * so rewriting it at land time erases a decision nobody made and calls it maintenance. The route
 * baseline would have been rewritten with 1029 undeclared routes that way (#8438).
 *
 * So a baseline may shrink at land time, because that is progress and the generator's own `--check`
 * proves it, and it may stay the same. A baseline that would grow refuses the landing with the field,
 * the counts and the entries that would be added, and leaves the decision to whoever reads it.
 *
 * **A baseline added to `scripts/generated-paths.json` must be registered here**, or the pass will treat
 * it as an artefact and rewrite it (AGENTS.md rule 29).
 */
export const BASELINES = [
  {
    path: 'apps/web/tests/fixtures/undeclared-routes.json',
    lists: ['undeclared'],
    what: 'routes that answer without a declared access',
  },
]

/** The manifest's path patterns, so the lane-work guard only looks inside generated artifacts. */
export function generatedEntries(root) {
  const manifest = join(root, 'scripts/generated-paths.json')
  if (!existsSync(manifest)) return []
  try {
    const parsed = JSON.parse(readFileSync(manifest, 'utf8'))
    return Array.isArray(parsed?.files) ? parsed.files.filter((r) => r?.path && r?.generator) : []
  } catch {
    return []
  }
}

/** One repo-relative path against one entry: exact, a directory prefix, or a `*`/`**` pattern. */
export function generatedMatch(file, entryPath) {
  if (entryPath.endsWith('/')) return file.startsWith(entryPath)
  if (!entryPath.includes('*')) return file === entryPath
  const pattern = entryPath
    .split('**')
    .map((part) =>
      part
        .split('*')
        .map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('[^/]*'),
    )
    .join('.*')
  return new RegExp(`^${pattern}$`).test(file)
}

const lines = (s) => s.split('\n').filter(Boolean)

/**
 * The rows a baseline gained, per listed field. Empty when it did not grow, which is the only case a
 * landing may commit.
 */
export function baselineGrowth(file, before, after, baselines = BASELINES) {
  const entry = baselines.find((candidate) => candidate.path === file)
  if (!entry) return []
  let was
  let now
  try {
    was = JSON.parse(before)
    now = JSON.parse(after)
  } catch {
    // A baseline that cannot be read cannot be compared, and treating that as "did not grow" would let a
    // rewrite through unread. It refuses instead.
    return [
      {
        file,
        field: entry.lists[0],
        before: null,
        after: null,
        added: ['(the file does not parse as JSON, so it cannot be compared)'],
      },
    ]
  }
  const grown = []
  for (const field of entry.lists) {
    const had = Array.isArray(was?.[field]) ? was[field] : []
    const has = Array.isArray(now?.[field]) ? now[field] : []
    if (has.length <= had.length) continue
    const known = new Set(had.map((row) => JSON.stringify(row)))
    grown.push({
      file,
      field,
      before: had.length,
      after: has.length,
      added: has.filter((row) => !known.has(JSON.stringify(row))),
    })
  }
  return grown
}

/**
 * Regenerate every class A artifact on `tree` and return the tree that should be committed instead.
 *
 * @param {object} o
 * @param {string} o.repo   the repository working copy the landing runs in
 * @param {string} o.tree   the merged tree the landing is about to commit
 * @param {string} o.mainSha
 * @param {string} o.headSha
 * @param {(m: string) => void} [o.log]
 * @param {Array} [o.generators]  override for tests
 * @returns {{tree: string, regenerated: Array<{file: string, added: number, removed: number, rows: string[]}>}}
 */
export function regenerateGeneratedFiles({
  repo,
  tree,
  mainSha,
  headSha,
  log = () => {},
  generators = GENERATORS,
  baselines = BASELINES,
}) {
  // A `fatal:` from git means the tree this regeneration is standing in no longer matches the base it
  // was built from - main moved under it. Continuing would write artefacts from a base already proven
  // inconsistent, which is how a stale file gets committed without anyone seeing it, so it stops here
  // and the landing's retry rebuilds from the new tip.
  const git = (args, cwd = repo) => {
    try {
      return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }).trim()
    } catch (err) {
      const said = `${err.stderr ?? ''}${err.message ?? ''}`
      if (/fatal:/.test(said)) {
        const line = said.split('\n').find((l) => /fatal:/.test(l)) ?? said.split('\n')[0]
        throw new Error(`regen:base-inconsistent - ${line.trim().slice(0, 200)}`)
      }
      throw err
    }
  }
  // A generated file the branch adds is not in the tree before regeneration, and that is not an
  // error: the guard only cares about lines that existed and are gone.
  const safeShow = (file, at) => {
    try {
      // A file that does not exist at that revision is the expected case here, so its stderr is
      // swallowed rather than printed: a `fatal:` on the way to a deliberate empty string reads like a
      // failure to anyone watching the landing log.
      return execFileSync('git', ['show', `${at}:${file}`], {
        cwd: repo,
        encoding: 'utf8',
        maxBuffer: 1 << 28,
        stdio: ['ignore', 'pipe', 'ignore'],
      })
    } catch {
      return ''
    }
  }
  const scratch = mkdtempSync(join(tmpdir(), 'land-regen-'))
  const present = generators.filter((g) => {
    try {
      execFileSync('git', ['cat-file', '-e', `${tree}:${g.script}`], { cwd: repo, stdio: 'ignore' })
      return true
    } catch {
      return false
    }
  })
  if (!present.length) {
    rmSync(scratch, { recursive: true, force: true })
    return { tree, regenerated: [], skipped: [] }
  }
  const scratchCommit = git(['commit-tree', tree, '-m', 'land: scratch tree for regeneration'])
  git(['worktree', 'add', '--detach', '--quiet', scratch, scratchCommit])
  try {
    if (existsSync(join(repo, 'node_modules'))) {
      try {
        symlinkSync(join(repo, 'node_modules'), join(scratch, 'node_modules'), 'dir')
      } catch {
        // a tree that already carries node_modules is not a case worth failing over
      }
    }
    const failed = []
    const skipped = []
    const couldNotRunLabels = new Set()
    // A generator that cannot start is not a finding about the branch. The distinction kept here is
    // the one that matters: a generator that could not run is named and skipped, a generator that ran
    // and still disagrees with itself, or whose output would delete a line the branch wrote, still
    // refuses the landing.
    //
    // Four rungs, the same ones the land-ready gate runs (#8441), because the landing box has no bun,
    // no tsx, no typescript and no node_modules/.bin, and this pass used to hand every TypeScript
    // generator to `node_modules/.bin/tsx` or skip it: six artefacts were left unregenerated on the
    // one box the door exists for, and the landing went through with only the one plain-node artefact
    // in its diff. Node 22 strips types itself, and the repo's own resolver hook loads the
    // extensionless imports the catalogs use, so tsx is the last rung and only where it exists.
    const HOOK = join(scratch, 'scripts', 'lib', 'ts-extensionless.mjs')
    const PACKAGES = join(scratch, 'scripts', 'lib', 'workspace-packages.mjs')
    // Loud when the tree carries the resolver hook and not this one: a scratch tree without either is a
    // planted one, and a scratch tree with one and not the other is a broken checkout (#8531).
    if (existsSync(HOOK) && !existsSync(PACKAGES))
      throw new Error(`the workspace-package hook is missing: ${PACKAGES}`)
    const preload = [
      ...(existsSync(HOOK) ? ['--import', HOOK] : []),
      ...(existsSync(PACKAGES) ? ['--import', PACKAGES] : []),
    ]
    const tsx = join(scratch, 'node_modules', '.bin', 'tsx')
    const rungs = [
      {
        name: 'strip-types',
        command: process.execPath,
        args: ['--experimental-strip-types', ...preload],
      },
      {
        name: 'transform-types',
        command: process.execPath,
        args: ['--experimental-transform-types', ...preload],
      },
    ]
    if (existsSync(tsx)) rungs.push({ name: 'tsx', command: tsx, args: [] })
    const LOAD_FAILURE =
      /^(?:ERR_[A-Z_]+|Cannot find (?:module|package)|SyntaxError|TypeError|ReferenceError)\b|^node:internal|^\s+at\s/m
    const attempt = (rung, script, mode) => {
      try {
        const stdout = execFileSync(rung.command, [...rung.args, script, mode], {
          cwd: scratch,
          encoding: 'utf8',
          maxBuffer: 1 << 28,
          stdio: 'pipe',
        })
        return { status: 0, stdout, stderr: '', signal: null }
      } catch (err) {
        return {
          status: err.status,
          stdout: err.stdout ?? '',
          stderr: err.stderr ?? '',
          signal: err.signal ?? null,
        }
      }
    }
    const run = (generator, mode) => {
      const script = join(scratch, generator.script)
      let last = null
      let ranUnder = null
      const tried = []
      for (const rung of rungs) {
        last = attempt(rung, script, mode)
        ranUnder = rung.name
        tried.push(rung.name)
        if (last.status === 0) break
        const said = `${last.stdout ?? ''}${last.stderr ?? ''}`
        // Only a syntax limit of strip-only mode promotes to the next rung: that is the one thing
        // `--experimental-transform-types` answers. Everything else that is not a load failure is a
        // generator that ran, and trying it again would report the same verdict twice.
        const stripOnlyLimit = /ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX/.test(said)
        if (!stripOnlyLimit && !last.signal && !LOAD_FAILURE.test(said)) break
        if (rung.name === 'tsx') break
      }
      // A warning is not a verdict. Node prints an ExperimentalWarning for the type-stripping flag on
      // some versions, and reading that as the generator's own first line would report the loader as
      // the finding.
      const out = `${last.stdout ?? ''}${last.stderr ?? ''}`
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => Boolean(l) && !/^ExperimentalWarning:|^\(Use `node --trace-warnings/.test(l))
      const base = { label: generator.label, script: generator.script, ranUnder }
      if (last.status === 0) return { ...base, message: '', couldNotRun: false }
      // Exit 2 is the repo's could-not-run contract and no loader answers it: the generator ran and
      // said it could not start, so the ladder stops there rather than paying for it three times.
      if (last.status === 2)
        return {
          ...base,
          message: `${generator.label}: ${out[0] ?? `${mode} exited 2`}`,
          couldNotRun: true,
        }
      // A stack is an import-time death: the generator's own code never ran, so it cannot have found
      // anything, and the ladder has already tried every runner there is. Named after the line that
      // names the error rather than the top of the stack, which on a resolver death is a
      // `node:internal` path that names nothing a reader can act on.
      if (last.signal || LOAD_FAILURE.test(out.join('\n')))
        return {
          ...base,
          message: `${generator.label}: could not run - ${
            out.find((l) => /^(?:Error \[|Cannot find (?:module|package))/.test(l)) ??
            out.find((l) => /\bERR_[A-Z_]+\b|Cannot find (?:module|package)\b/.test(l)) ??
            out[0] ??
            `${mode} did not exit`
          } (tried ${tried.join(', ')})`,
          couldNotRun: true,
        }
      return {
        ...base,
        message: `${generator.label}: ${out[0] ?? `${mode} exited ${last.status}`}`,
        couldNotRun: false,
      }
    }
    // Which rung a generator needed is a fact about the box the landing ran on, so it is printed and
    // not just acted on. Prefixed like the gate's own note and never with the generator's label: the
    // lines carrying that prefix are the verdicts, and a note that shares it reads as one.
    const rungsUsed = new Map()
    const noteRung = (result) => {
      if (!result.ranUnder || rungsUsed.get(result.label) === result.ranUnder) return
      rungsUsed.set(result.label, result.ranUnder)
      if (result.ranUnder === 'strip-types') return
      log(
        `generators: ${result.label} ran under ${result.ranUnder} - strip-types could not load ${result.script}`,
      )
    }
    // Generators feed each other, so one pass is not enough. On main on 2026-12-07 a single pass left
    // `src-lib--vault-items.ts` stale: surface catalogs ran, then surface manifests rewrote
    // `lib-lanes.ts`, and the subset built from that lane list was stale the moment it was written.
    // Regenerate to a fixed point instead of assuming an order; the pass cap is what keeps a
    // generator that never settles from looping forever.
    //
    // The fixed point is compared against the tree being landed, not against nothing. Starting from
    // `null` made the loop run a second write pass even when the first one changed nothing, which is
    // every landing whose artifacts are already current - the door's own log says "every generated
    // artifact was already current" after paying for it. A write pass that changes nothing is a
    // fixed point: the next pass reads the same tree and writes the same nothing. And if that
    // reasoning were ever wrong, the `--check` pass below still refuses the landing, so the failure
    // mode is a refusal rather than a stale artifact.
    let previous = tree
    for (let pass = 1; pass <= 3; pass += 1) {
      const results = present.map((generator) => run(generator, '--write'))
      for (const result of results) {
        noteRung(result)
        if (!result.message) continue
        if (result.couldNotRun) {
          couldNotRunLabels.add(result.message.split(':')[0])
          skipped.push(`${result.message} (--write failed)`)
        } else {
          failed.push(`${result.message} (--write failed)`)
        }
      }
      if (failed.length) break
      git(['add', '-A'], scratch)
      const current = git(['write-tree'], scratch)
      if (current === previous) break
      previous = current
    }
    // Rule 1: regenerate then re-verify. A generator that disagrees with itself after writing is a
    // finding about the branch, not a stale artifact to paper over.
    if (!failed.length) {
      for (const generator of present) {
        if (couldNotRunLabels.has(generator.label)) continue
        const result = run(generator, '--check')
        noteRung(result)
        if (!result.message) continue
        if (result.couldNotRun) {
          couldNotRunLabels.add(generator.label)
          skipped.push(`${result.message} (still stale after --write)`)
        } else {
          failed.push(`${result.message} (still stale after --write)`)
        }
      }
    }
    if (failed.length) {
      throw new Error(
        `generated artifacts could not be regenerated: ${[...failed, ...skipped].join('; ')}`,
      )
    }
    // The caller puts these in the landing comment; `log` here feeds the "regenerated" bullets, and a
    // generator that did not run has no regeneration to report.
    const notRun = [...new Set(skipped)]
    git(['add', '-A'], scratch)
    const nextTree = git(['write-tree'], scratch)
    if (nextTree === tree) {
      // The claim line counts what actually ran. "Every artifact was already current" is only true if
      // every generator was asked: on 2026-12-08 this line said exactly that while six of ten could
      // not run at all, and it read as a measurement of artefacts that nothing had looked at.
      const ranCount = present.length - couldNotRunLabels.size
      log(
        notRun.length
          ? `regenerated: ${ranCount} of ${present.length} generator(s) ran and left every artifact they write unchanged; ${notRun.length} could not run, so the artifacts they write were not checked`
          : 'regenerated: every generated artifact was already current',
      )
      return { tree, regenerated: [], skipped: notRun }
    }
    const changed = lines(git(['diff', '--name-only', tree, nextTree]))
    const entries = generatedEntries(repo)
    const branchAdded = branchAddedLines({ repo, mainSha, headSha })
    const lost = []
    for (const file of changed) {
      if (!entries.some((entry) => generatedMatch(file, entry.path))) continue
      const before = new Set(safeShow(file, tree).split('\n'))
      const after = new Set(safeShow(file, nextTree).split('\n'))
      for (const line of before) {
        if (after.has(line) || !line.trim()) continue
        if (branchAdded.get(file)?.has(line)) lost.push({ file, line })
      }
    }
    // Rule 2: the generator's answer must not delete a line the branch itself wrote.
    if (lost.length) {
      const named = lost.slice(0, 3).map((l) => `${l.file}: ${l.line.trim().slice(0, 90)}`)
      throw new Error(
        `regenerating would delete work this branch added, so the landing stops rather than commit the generator's answer over it: ${named.join('; ')}${lost.length > 3 ? ` (and ${lost.length - 3} more)` : ''}`,
      )
    }
    // A baseline records a decision, so it may shrink here and must not grow here.
    const grown = changed.flatMap((file) =>
      baselineGrowth(file, safeShow(file, tree), safeShow(file, nextTree), baselines),
    )
    if (grown.length) {
      const named = grown.slice(0, 3).map(
        (row) =>
          `${row.file} ${row.field}: ${row.before} to ${row.after}, would add ${row.added
            .slice(0, 5)
            .map((entry) => JSON.stringify(entry).slice(0, 80))
            .join(', ')}${row.added.length > 5 ? ` (+${row.added.length - 5} more)` : ''}`,
      )
      throw new Error(
        `regenerating would grow a baseline, and a baseline records a decision rather than deriving an answer: ${named.join('; ')}${grown.length > 3 ? ` (and ${grown.length - 3} more field(s))` : ''}. A baseline may shrink at land time; growth is a decision for whoever owns it. Declare the access, or regenerate the baseline in its own commit with the count in the message.`,
      )
    }
    // A landing that regenerates something says what it changed. gate-map.json carries its rows: a
    // gate-to-file map that rewrites itself silently is the one place a wrong regeneration would be
    // invisible, so the record shows the rows that moved.
    const detail = []
    for (const file of changed) {
      const [added, removed] = git(['diff', '--numstat', tree, nextTree, '--', file]).split('\t')
      const rows = file.endsWith('gate-map.json')
        ? lines(git(['diff', '-U0', tree, nextTree, '--', file]))
            .filter((l) => /^[+-][^+-]/.test(l))
            .slice(0, 8)
            .map((l) => l.slice(0, 80))
        : []
      // A surface manifest is a lane list, so the record says which lanes moved rather than how many
      // lines did. A silent regeneration would hide whose surface change caused the drift, which is
      // the one property the refusal had that is worth keeping.
      const lanes = file.endsWith('-lanes.ts')
        ? laneDelta(safeShow(file, tree), safeShow(file, nextTree))
        : null
      detail.push({ file, added: Number(added) || 0, removed: Number(removed) || 0, rows, lanes })
      const moved = lanes
        ? `; ${lanes.from} to ${lanes.to} lanes${lanes.added.length ? `, added ${lanes.added.join(', ')}` : ''}${lanes.removed.length ? `, removed ${lanes.removed.join(', ')}` : ''}`
        : ''
      log(
        `regenerated ${file}: +${Number(added) || 0} -${Number(removed) || 0}${moved}${rows.length ? ` [${rows.join(' | ')}]` : ''}`,
      )
    }
    return { tree: nextTree, regenerated: detail, skipped: notRun }
  } finally {
    try {
      git(['worktree', 'remove', '--force', scratch])
    } catch {
      rmSync(scratch, { recursive: true, force: true })
    }
  }
}

/** The lane ids a surface manifest names, in order, so a regeneration can say which ones moved. */
function laneIds(body) {
  const out = []
  for (const line of body.split('\n')) {
    const m = line.match(/^\s*'([^']+)',?\s*$/)
    if (m) out.push(m[1])
  }
  return out
}

function laneDelta(before, after) {
  const a = laneIds(before)
  const b = laneIds(after)
  return {
    from: a.length,
    to: b.length,
    added: b.filter((x) => !a.includes(x)),
    removed: a.filter((x) => !b.includes(x)),
  }
}

/** Lines the branch added, per file, so the guard can ask whether a lost line was the branch's own. */
function branchAddedLines({ repo, mainSha, headSha }) {
  const map = new Map()
  let out = ''
  try {
    out = execFileSync('git', ['diff', '-U0', mainSha, headSha], {
      cwd: repo,
      encoding: 'utf8',
      maxBuffer: 1 << 28,
    })
  } catch {
    return map
  }
  let file = null
  for (const line of out.split('\n')) {
    if (line.startsWith('+++ b/')) {
      file = line.slice(6)
      continue
    }
    if (!file || !line.startsWith('+') || line.startsWith('+++')) continue
    if (!map.has(file)) map.set(file, new Set())
    map.get(file).add(line.slice(1))
  }
  return map
}
