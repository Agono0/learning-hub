#!/usr/bin/env node
/**
 * A structural gate inventory, not a verdict about any gate's runtime truth.
 * --write refreshes scripts/gate-map.json; default compares it and fails on drift.
 * Workflow references below are lexical package-manager run calls, not YAML reachability:
 * conditions, events, shell functions, dynamic invocations and permissions are NOT evaluated.
 */
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { GROUPS, NOT_IN_RUNNER } from './run-checks.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
export const DISCLAIMER = 'Structural references only. No gate was executed by this generator. Source inventory includes scripts/**/check-* entry files only, not their transitive imports. Workflow references do not prove scheduling, reachability, enforcement, failure detection or a green verdict.'

/** Explicit npm/bun/pnpm/yarn run calls only. Ignore whole-line shell/YAML comments. */
export function scriptCalls(text) {
  return [...new Set(text.split('\n').filter((line) => !/^\s*#/.test(line)).flatMap((line) =>
    [...line.matchAll(/\b(?:npm|bun|pnpm|yarn)\s+run\s+([\w:.-]+)/g)].map((m) => m[1]),
  ))].sort()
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
  const workflowRows = Object.entries(workflows).sort(([a], [b]) => a.localeCompare(b)).map(([path, text]) => {
    const directScripts = scriptCalls(text)
    return {
      path,
      sha256: createHash('sha256').update(text).digest('hex'),
      directScripts,
      scriptClosure: expandCalls(directScripts, scripts, groups),
    }
  })
  const names = [...new Set([
    ...Object.keys(scripts).filter((name) => name === 'check' || name.startsWith('check:')),
    ...Object.values(groups).flat(),
  ])].sort()
  return {
    schemaVersion: 1,
    disclaimer: DISCLAIMER,
    workflowReferenceMethod: 'Lexical explicit package-manager run calls and package-script closure; known node scripts/run-checks.mjs entry points expand their named group. Whole-line comments ignored. Other commands, shell control flow and YAML semantics are not interpreted.',
    workflows: workflowRows,
    gateSources: Object.entries(gateSources).sort(([a], [b]) => a.localeCompare(b)).map(([path, text]) => ({
      path,
      sha256: createHash('sha256').update(text).digest('hex'),
      directScriptReferences: Object.keys(scripts).filter((name) => scripts[name].includes(path)).sort(),
    })),
    gates: names.map((name) => ({
      name,
      command: scripts[name] ?? null,
      groups: Object.keys(groups).filter((group) => groups[group].includes(name)).sort(),
      exclusionReason: excluded[name] ?? null,
      workflowReferences: workflowRows.filter((row) => row.scriptClosure.includes(name)).map((row) => row.path),
    })),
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

export function main(args = process.argv.slice(2), root = ROOT) {
  const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts
  const directory = join(root, '.github/workflows')
  const workflows = Object.fromEntries(readdirSync(directory).filter((name) => /\.ya?ml$/.test(name)).sort().map((name) => {
    const path = `.github/workflows/${name}`
    return [path, readFileSync(join(root, path), 'utf8')]
  }))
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
  const text = serialize(makeMap({ scripts, groups: GROUPS, excluded: NOT_IN_RUNNER, workflows, gateSources }))
  const target = join(root, 'scripts/gate-map.json')
  if (args.includes('--write')) {
    writeFileSync(target, text)
    console.log('gate map refreshed (structural references only; no runtime verdict)')
    return 0
  }
  let stored
  try { stored = readFileSync(target, 'utf8') } catch { stored = null }
  if (stored !== text) {
    console.error('gate map drift: run node scripts/gate-map.mjs --write and review scripts/gate-map.json')
    return 1
  }
  console.log('gate map matches scripts, runner membership and workflow references (not runtime coverage)')
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main()
