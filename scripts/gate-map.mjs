#!/usr/bin/env node
/**
 * A structural gate inventory, not a verdict about any gate's runtime truth.
 * --write refreshes scripts/gate-map.json; default compares it and fails when the structure drifts.
 *
 * The map records a sha256 for every gate script and workflow, and the two are compared differently
 * (issue #4820). A gate script's hash moving means the script was edited, which is the change under
 * review in the pull request that edited it; failing on it turned every gate-script edit into an
 * unrelated red on main until somebody ran --write, and the fast way out of that red was a --write
 * nobody read. A workflow's hash moving still fails: a workflow's behaviour - its triggers, `if:`
 * conditions, permissions, `continue-on-error` - is exactly what the lexical scan below cannot read,
 * so the bytes are the only witness the map has for it, and a workflow edit is rare enough that
 * asking for the refresh is not churn.
 *
 * What always fails, whatever the hashes say: a gate added or dropped, a command changed, a runner
 * group membership moved, a workflow reference appeared or went. Stale gate-script hashes are counted
 * on every run, so they are visible rather than silent, and --write is what refreshes them.
 * Workflow references below are lexical package-manager run calls, not YAML reachability:
 * conditions, events, shell functions, dynamic invocations and permissions are NOT evaluated.
 */
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { GROUPS, NOT_IN_RUNNER } from './run-checks.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
export const DISCLAIMER =
  'Structural references only. No gate was executed by this generator. Source inventory includes scripts/**/check-* entry files only, not their transitive imports. Workflow references do not prove scheduling, reachability, enforcement, failure detection or a green verdict.'

/** Explicit npm/bun/pnpm/yarn run calls only. Ignore whole-line shell/YAML comments. */
export function scriptCalls(text) {
  return [
    ...new Set(
      text
        .split('\n')
        .filter((line) => !/^\s*#/.test(line))
        .flatMap((line) =>
          [...line.matchAll(/\b(?:npm|bun|pnpm|yarn)\s+run\s+([\w:.-]+)/g)].map((m) => m[1]),
        ),
    ),
  ].sort()
}

/**
 * Bare `node scripts/x.mjs` invocations, which reach a gate without ever naming its package script.
 *
 * check:identity is the case that made this necessary: pr-checks.yml and commit-identity.yml run
 * `node scripts/check-commit-identity.mjs` directly, so the package-manager scan below saw nothing
 * and the map recorded an empty workflowReferences for a gate two workflows run. A tool that trusts
 * the map alone then reads that gate as an orphan.
 */
export function scriptPaths(text) {
  return [
    ...new Set(
      text
        .split('\n')
        .filter((line) => !/^\s*#/.test(line))
        .flatMap((line) =>
          [...line.matchAll(/\bnode\s+(scripts\/[\w./-]+\.m?js)/g)].map((m) => m[1]),
        ),
    ),
  ].sort()
}

/** Package-script closure plus known runner entry points, cycle-safe. */
export function expandCalls(initial, scripts, groups) {
  const visited = new Set()
  function visit(name) {
    if (visited.has(name)) return
    visited.add(name)
    const command = scripts[name] ?? ''
    for (const child of scriptCalls(command)) visit(child)
    if (/\bnode\s+scripts\/run-checks\.mjs(?:\s|$)/.test(command)) {
      const group = /--group\s+([\w-]+)/.exec(command)?.[1] ?? 'members'
      for (const child of groups[group] ?? []) visit(child)
    }
  }
  for (const name of initial) visit(name)
  return [...visited].sort()
}

export function makeMap({ scripts, groups, excluded, workflows, gateSources = {} }) {
  const workflowRows = Object.entries(workflows)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, text]) => {
      const directScripts = scriptCalls(text)
      return {
        path,
        sha256: createHash('sha256').update(text).digest('hex'),
        directScripts,
        directScriptPaths: scriptPaths(text),
        scriptClosure: expandCalls(directScripts, scripts, groups),
      }
    })
  const names = [
    ...new Set([
      ...Object.keys(scripts).filter((name) => name === 'check' || name.startsWith('check:')),
      ...Object.values(groups).flat(),
    ]),
  ].sort()
  return {
    schemaVersion: 1,
    disclaimer: DISCLAIMER,
    workflowReferenceMethod:
      'Lexical explicit package-manager run calls, bare node scripts/*.mjs invocations, and package-script closure; known node scripts/run-checks.mjs entry points expand their named group. Whole-line comments ignored. Other commands, shell control flow and YAML semantics are not interpreted.',
    workflows: workflowRows,
    gateSources: Object.entries(gateSources)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([path, text]) => ({
        path,
        sha256: createHash('sha256').update(text).digest('hex'),
        directScriptReferences: Object.keys(scripts)
          .filter((name) => scripts[name].includes(path))
          .sort(),
      })),
    gates: names.map((name) => {
      const scriptPath = (scripts[name] ?? '').match(/(scripts\/[\w./-]+\.m?js)/)?.[1] ?? null
      return {
        name,
        command: scripts[name] ?? null,
        groups: Object.keys(groups)
          .filter((group) => groups[group].includes(name))
          .sort(),
        exclusionReason: excluded[name] ?? null,
        workflowReferences: workflowRows
          .filter(
            (row) =>
              row.scriptClosure.includes(name) ||
              (scriptPath && row.directScriptPaths.includes(scriptPath)),
          )
          .map((row) => row.path),
      }
    }),
  }
}

/**
 * The bytes written to `scripts/gate-map.json`.
 *
 * This serializer and prettier disagree about short arrays - prettier collapses them onto one line,
 * `JSON.stringify` keeps one item per line - and the file is ignored by `.prettierignore` for that
 * reason: a hand format is undone by the next `--write`. Changing this function means changing that
 * entry too, or the ignore hides a file that no longer needs it.
 */
export function serialize(map) {
  return `${JSON.stringify(map, null, 2)}\n`
}

/**
 * The map with every sha256 removed: what the gate is a map of, as opposed to the bytes it last saw.
 *
 * Two maps that agree here describe the same gates, commands, groups and workflow references; only
 * the recorded source hashes differ, which says a file was edited and nothing about the structure.
 */
export function structuralView(map) {
  const drop = (rows) => (rows ?? []).map(({ sha256: _sha256, ...rest }) => rest)
  return { ...map, workflows: drop(map.workflows), gateSources: drop(map.gateSources) }
}

export function main(args = process.argv.slice(2), root = ROOT) {
  const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts
  const directory = join(root, '.github/workflows')
  const workflows = Object.fromEntries(
    readdirSync(directory)
      .filter((name) => /\.ya?ml$/.test(name))
      .sort()
      .map((name) => {
        const path = `.github/workflows/${name}`
        return [path, readFileSync(join(root, path), 'utf8')]
      }),
  )
  const gateSources = {}
  function scan(directory) {
    for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
      const path = `${directory}/${entry.name}`
      if (entry.isDirectory()) scan(path)
      else if (/^check-.*\.(?:mjs|cjs|ts|js)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
        gateSources[path] = readFileSync(join(root, path), 'utf8')
      }
    }
  }
  scan('scripts')
  const text = serialize(
    makeMap({ scripts, groups: GROUPS, excluded: NOT_IN_RUNNER, workflows, gateSources }),
  )
  const target = join(root, 'scripts/gate-map.json')
  if (args.includes('--write')) {
    writeFileSync(target, text)
    console.log('gate map refreshed (structural references only; no runtime verdict)')
    return 0
  }
  let stored
  try {
    stored = readFileSync(target, 'utf8')
  } catch {
    stored = null
  }
  if (stored !== text) {
    let previous = null
    try {
      previous = JSON.parse(stored ?? '')
    } catch {
      previous = null
    }
    const computed = JSON.parse(text)
    if (
      previous &&
      JSON.stringify(structuralView(previous)) === JSON.stringify(structuralView(computed))
    ) {
      const movedWorkflows = computed.workflows.filter(
        (row, index) => row.sha256 !== previous.workflows?.[index]?.sha256,
      )
      const movedSources = computed.gateSources.filter(
        (row, index) => row.sha256 !== previous.gateSources?.[index]?.sha256,
      )
      if (movedWorkflows.length === 0) {
        console.log(
          `gate map: the structure matches and ${movedSources.length} gate-script hash(es) moved, which is the edit under review, not a map change (${movedSources
            .map((row) => row.path)
            .slice(0, 3)
            .join(
              ', ',
            )}${movedSources.length > 3 ? ', ...' : ''}). Run node scripts/gate-map.mjs --write to record the new bytes.`,
        )
        return 0
      }
      console.error(
        `gate map drift: ${movedWorkflows.map((row) => row.path).join(', ')} changed, and a workflow's triggers, conditions and permissions are not read by this scan. Run node scripts/gate-map.mjs --write and review scripts/gate-map.json`,
      )
      return 1
    }
    console.error(
      'gate map drift: the gates, commands, groups or workflow references changed. Run node scripts/gate-map.mjs --write and review scripts/gate-map.json',
    )
    return 1
  }
  console.log(
    'gate map matches scripts, runner membership and workflow references (not runtime coverage)',
  )
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main()
