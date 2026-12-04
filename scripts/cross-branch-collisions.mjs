#!/usr/bin/env node
/**
 * Cross-branch collision report: the same migration number, or the same table, claimed on two
 * branches that are both going to land.
 *
 * Why this exists. Tonight's collisions were found by hand, one at a time, after the fact: two
 * branches each writing a migration numbered 536, a table generated on a branch another branch had
 * already created, and a migration that landed with no registry entry. The in-tree gate
 * (`packages/db/tests/migration-registration.test.ts`) only sees the branch it runs on, so it cannot
 * see a collision until both sides are merged and it is a conflict.
 *
 * It reads branches that are ALREADY fetched in the local clone. It takes no credentials and touches
 * no network, so it can run anywhere and cannot leak a token:
 *
 *   git fetch <url> feat/unit-t2:refs/lanes/t2 feat/unit-c5:refs/lanes/c5
 *   node scripts/cross-branch-collisions.mjs refs/lanes/t2 refs/lanes/c5
 *
 * Findings:
 *   number:two-files   the same migration number with different file contents on two branches. One of
 *                      them has to renumber; which one is the lead's call, not the script's.
 *   table:two-files    two different migrations creating the same table. Whichever lands second either
 *                      duplicates the DDL (harmless under IF NOT EXISTS, and a lie about which
 *                      migration owns the table) or conflicts on the statement.
 *   registry:missing   a numbered migration on that branch that its own index.ts does not import -
 *                      the defect that shipped a migration which never ran.
 *
 * Exit codes, three outcomes and not two:
 *   0  looked, and nothing needs a decision (identical shared files are reported, not counted)
 *   1  looked, and at least one collision or missing registration needs a decision
 *   2  usage error: fewer than two refs given
 *   3  did not look: a ref does not resolve, or the refs carry no migrations at all. A scan that saw
 *      nothing is not a clean scan, and this code exists so it cannot be mistaken for one - in a CI
 *      checkout with no branches fetched, the honest answer is "I saw nothing", never "no findings".
 */
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const MIGRATIONS = 'packages/db/src/migrations'

/** Table names a migration's own DDL creates, with comments stripped first. */
export function claimedTables(text) {
  const code = text
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
    .replace(/--[^\n]*/g, ' ')
  const found = []
  // A migration writes its DDL inside a template literal, so a backtick-quoted name arrives escaped.
  // Without allowing the escape the optional IF-clause backtracks and the capture lands on "IF".
  const re = /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+\\?[`"]?([A-Za-z_][A-Za-z0-9_]*)[`"]?/gi
  let m
  while ((m = re.exec(code)) !== null) {
    if (/^(IF|NOT|EXISTS|TABLE)$/i.test(m[1])) continue
    found.push(m[1])
  }
  return found
}

/**
 * Decide what needs a decision. Pure: the caller supplies what it read from the branches.
 * byNumber: number -> [{ref, path, hash}]; byTable: table -> [{ref, path}]; unregistered: [{ref, path}]
 */
export function classify(byNumber, byTable, unregistered) {
  const collisions = []
  const sameFile = []
  for (const [number, entries] of [...byNumber].sort()) {
    if (entries.length < 2) continue
    const line = `${number}: ${entries.map((e) => `${e.ref} ${e.path.split('/').pop()}`).join('  |  ')}`
    if (new Set(entries.map((e) => e.hash)).size === 1) sameFile.push(line)
    else collisions.push(`number:two-files  ${line}`)
  }
  for (const [table, entries] of [...byTable].sort()) {
    // One file on several branches is the same change, not a collision. Two files is the finding.
    if (new Set(entries.map((e) => e.path)).size < 2) continue
    collisions.push(
      `table:two-files   ${table}: ${entries.map((e) => `${e.ref} ${e.path.split('/').pop()}`).join('  |  ')}`,
    )
  }
  for (const u of unregistered) collisions.push(`registry:missing  ${u.ref} ${u.path}`)
  return { collisions, sameFile }
}

/** The report body, so the wording is testable without running git. */
export function renderReport(refs, fileCount, { collisions, sameFile }) {
  return [
    `branches: ${refs.join(' ')}`,
    `migration files: ${fileCount}`,
    '',
    collisions.length ? 'needs a decision:' : 'nothing needs a decision',
    ...collisions.map((c) => `  ${c}`),
    '',
    sameFile.length
      ? `${sameFile.length} migration numbers carry the identical file on more than one branch (one change, merges cleanly). Numbers 535 and up, the range the allocation table reserves:`
      : 'no shared migration files',
    // The long tail is every historical migration, identical everywhere: printing it buries the finding.
    ...sameFile.filter((s) => Number(s.slice(0, 3)) >= 535).map((s) => `  ${s}`),
  ].join('\n')
}

function git(args) {
  // stderr is captured, not inherited: a ref that does not resolve is reported as did-not-look below,
  // and git's own "fatal:" line next to that verdict reads like a crash rather than a result.
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function migrationFiles(ref) {
  return git(['ls-tree', '-r', '--name-only', ref, '--', MIGRATIONS])
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => new RegExp(`^${MIGRATIONS}/\\d{3}-.+\\.ts$`).test(l))
}

export function scan(refs) {
  const byNumber = new Map()
  const byTable = new Map()
  const unregistered = []
  let fileCount = 0
  const unreadable = []
  for (const ref of refs) {
    let files
    try {
      files = migrationFiles(ref)
    } catch {
      unreadable.push(ref)
      continue
    }
    let registry = null
    try {
      registry = git(['show', `${ref}:${MIGRATIONS}/index.ts`])
    } catch {
      registry = null
    }
    for (const path of files) {
      fileCount++
      const number = path.slice(MIGRATIONS.length + 1, MIGRATIONS.length + 4)
      const stem = path.slice(MIGRATIONS.length + 1).replace(/\.ts$/, '')
      const hash = git(['rev-parse', `${ref}:${path}`]).trim()
      if (!byNumber.has(number)) byNumber.set(number, [])
      byNumber.get(number).push({ ref, path, hash })
      for (const table of claimedTables(git(['show', `${ref}:${path}`]))) {
        if (!byTable.has(table)) byTable.set(table, [])
        byTable.get(table).push({ ref, path })
      }
      if (registry !== null && !registry.includes(`'./${stem}'`)) unregistered.push({ ref, path })
    }
  }
  return { ...classify(byNumber, byTable, unregistered), fileCount, unreadable }
}

function main(argv) {
  const refs = argv.slice(2)
  if (refs.length < 2) {
    console.error('usage: node scripts/cross-branch-collisions.mjs <ref> <ref> [...]')
    console.error('  refs must already be fetched locally, e.g. refs/lanes/t2')
    return 2
  }
  const result = scan(refs)
  if (result.unreadable.length > 0) {
    console.log(
      `did-not-look: these refs do not resolve in this clone: ${result.unreadable.join(', ')}`,
    )
    return 3
  }
  if (result.fileCount === 0) {
    console.log(`did-not-look: ${refs.join(' ')} carry no migrations under ${MIGRATIONS}`)
    return 3
  }
  console.log(renderReport(refs, result.fileCount, result))
  return result.collisions.length > 0 ? 1 : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv))
}
