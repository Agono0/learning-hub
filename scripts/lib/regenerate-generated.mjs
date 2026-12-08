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
 * `via` is how the generator has to be run - the TypeScript ones need tsx.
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
    // A generator that cannot start is not a finding about the branch. On a checkout with no
    // `node_modules` four of these are TypeScript and need tsx, two read a package manifest, and the
    // landing path used to refuse every landing on the first one - which is how a landing ended up
    // going around the door. The distinction kept here is the one that matters: a generator that
    // could not run is named and skipped, a generator that ran and still disagrees with itself, or
    // whose output would delete a line the branch wrote, still refuses the landing.
    const MISSING_DEPENDENCY =
      /ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|Cannot find module|Cannot find package|package_json_reader|node_modules\/\.bin\//
    const couldNotRun = (err, out) =>
      err?.status === 2 || MISSING_DEPENDENCY.test(`${out.join(' ')} ${err?.message ?? ''}`)
    const run = (generator, mode) => {
      const command =
        generator.via === 'tsx' ? join(scratch, 'node_modules', '.bin', 'tsx') : process.execPath
      if (generator.via === 'tsx' && !existsSync(command)) {
        return {
          message: `${generator.label}: could not run - node_modules/.bin/tsx is missing`,
          couldNotRun: true,
        }
      }
      try {
        execFileSync(command, [join(scratch, generator.script), mode], {
          cwd: scratch,
          encoding: 'utf8',
          maxBuffer: 1 << 28,
          stdio: 'pipe',
        })
        return { message: '', couldNotRun: false }
      } catch (err) {
        const out = `${err.stdout ?? ''}${err.stderr ?? ''}`
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
        return {
          message: `${generator.label}: ${out[0] ?? `${mode} exited ${err.status}`}`,
          couldNotRun: couldNotRun(err, out),
        }
      }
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
      log('regenerated: every generated artifact was already current')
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
