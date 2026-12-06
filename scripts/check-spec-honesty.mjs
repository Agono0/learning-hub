#!/usr/bin/env node
/**
 * Spec honesty check (spec 22/22 REL-2401 … REL-2408).
 *
 * The product spec is a claim about the code. These are the parts of that claim
 * a machine can check:
 *
 *   1. Every entry id is defined once across the whole spec tree.
 *   2. In a file that records a baseline, every entry carries a baseline marker
 *      that is exactly `[x]`, `[~]` or `[ ]` (done, partial, absent).
 *   3. A folder README that states "N files, M distinct entries" states the
 *      real numbers.
 *   4. A header that pins the commit it was checked against names a commit-shaped
 *      sha, and with --strict that commit exists in this clone.
 *
 * What it cannot check: whether a `[x]` is true. That is a person's claim, and
 * the review of the pull request is where it is tested.
 *
 * Usage:
 *   node scripts/check-spec-honesty.mjs            # report and exit 1 on a violation
 *   node scripts/check-spec-honesty.mjs --fix      # rewrite folder README counts
 *   node scripts/check-spec-honesty.mjs --strict   # also resolve pinned commits
 *   node scripts/check-spec-honesty.mjs --unresolved # name the done marks whose placement is absent
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SPEC_DIR = 'docs/product-spec'
const ENTRY_RE = /^###\s+([A-Za-z][A-Za-z0-9]{1,10}-\d+(?:\.\d+)*)\b/
const HEADER_COMMIT_RE = /repo checked at commit ([^\s.,)]+)/
const COUNT_RE = /(\d+)\s+files?,\s*(\d+)\s+distinct entries/

/** Every markdown file under the spec tree, relative to `root`, sorted. */
export function specFiles(root) {
  const base = join(root, SPEC_DIR)
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name)
      const info = statSync(full)
      if (info.isDirectory()) walk(full)
      else if (name.endsWith('.md')) out.push(relative(root, full))
    }
  }
  if (existsSync(base)) walk(base)
  return out
}

/** Split a spec file into `{id, title, body}` entries. */
export function parseEntries(text) {
  const parts = text.split(/^###\s+/m).slice(1)
  return parts.map((part) => {
    const title = part.split('\n', 1)[0] ?? ''
    const id = ENTRY_RE.exec(`### ${title}`)?.[1] ?? null
    return { id, title, body: part }
  })
}

/**
 * Check the tree. Returns violations (each with a file and a reason) and the
 * per-folder counts the READMEs should state.
 */
/**
 * Where each done entry says it lives, and whether that file is in the tree.
 *
 * This is the parse the reading module `evidence.ts` used to carry, moved here so the spec check reads
 * the entries itself instead of a second copy of the rules living in `packages/core`. It is a report,
 * not a gate: 515 of the 1,702 entries marked done that name a placement point at a path that is not in
 * this tree, so a missing file is a warning a reader can act on rather than a violation that blocks
 * every merge until the spec is rewritten.
 */
export function placementRows(root, text) {
  const rows = []
  for (const entry of parseEntries(text)) {
    if (!entry.id) continue
    const baseline = /\*\*Baseline:\*\*(.*)/.exec(entry.body)?.[1]
    const marker = baseline === undefined ? null : (/[\[(](x|~| )[\])]/.exec(baseline)?.[1] ?? null)
    if (marker !== 'x') {
      rows.push({ id: entry.id, state: 'open', file: null })
      continue
    }
    const placement = /^\s*-\s+\*\*Repo placement:\*\*\s*`?([^`\n]+?)`?(?:\s*\(|$)/m.exec(
      entry.body,
    )?.[1]
    const first = placement === undefined ? null : placement.split(',')[0].trim()
    if (first === null) {
      rows.push({ id: entry.id, state: 'unverified', file: null })
      continue
    }
    rows.push({
      id: entry.id,
      state: existsSync(join(root, first)) ? 'verified' : 'unverified',
      file: first,
    })
  }
  return rows
}

export function checkSpec(root, { strictCommits = false } = {}) {
  const files = specFiles(root).filter((file) => !file.endsWith('README.md'))
  const violations = []
  const warnings = []
  /** Done entries whose named placement is not in the tree: reported, never fatal. */
  const unplaced = []
  const ids = new Map()
  const counts = new Map()
  for (const file of files) {
    const text = readFileSync(join(root, file), 'utf8')
    const folder = file.split('/')[2] ?? ''
    const entries = parseEntries(text)
    const current = counts.get(folder) ?? { entries: 0, files: 0 }
    counts.set(folder, { entries: current.entries + entries.length, files: current.files + 1 })

    const header = HEADER_COMMIT_RE.exec(text)
    if (header) {
      const sha = header[1]
      if (!/^[0-9a-f]{7,40}$/i.test(sha)) {
        violations.push({ file, reason: `header commit "${sha}" is not a 7-40 character sha` })
      } else if (strictCommits) {
        try {
          execFileSync('git', ['cat-file', '-e', `${sha}^{commit}`], { cwd: root, stdio: 'ignore' })
        } catch {
          violations.push({ file, reason: `header pins commit ${sha}, which is not in this clone` })
        }
      }
    }

    for (const entry of entries) {
      if (!entry.id) continue
      const seen = ids.get(entry.id)
      if (seen && seen !== file) {
        violations.push({ file, reason: `id ${entry.id} is also defined in ${seen}` })
      } else if (seen) {
        violations.push({ file, reason: `id ${entry.id} is defined twice in this file` })
      }
      ids.set(entry.id, file)

      // A baseline line is optional, but one that exists must carry a marker a
      // reader can act on: [x] done, [~] partial, [ ] absent.
      const baseline = /\*\*Baseline:\*\*(.*)/.exec(entry.body)?.[1]
      const marker =
        baseline === undefined ? null : (/[\[(](x|~| )[\])]/.exec(baseline)?.[1] ?? null)
      if (marker === 'x') {
        const placement = /^\s*-\s+\*\*Repo placement:\*\*\s*`?([^`\n]+?)`?(?:\s*\(|$)/m.exec(
          entry.body,
        )?.[1]
        const first = placement === undefined ? null : placement.split(',')[0].trim()
        if (first !== null && !existsSync(join(root, first))) {
          unplaced.push({
            file,
            reason: `${entry.id} is marked done, but ${first} is not in this tree`,
          })
        }
      }
      if (baseline !== undefined && !/[\[(](x|~| )[\])]/.test(baseline)) {
        // A baseline without a marker is a gap in the entry, not a broken id or
        // a wrong count, so it is reported and the run continues: 2,231 legacy
        // entries would otherwise block every merge until someone re-read them.
        warnings.push({ file, reason: `${entry.id} baseline has no [x], [~] or [ ] marker` })
      }
    }
  }

  // Folder README counts, when the README states them.
  for (const [folder, actual] of counts) {
    const readme = join(root, SPEC_DIR, folder, 'README.md')
    if (!existsSync(readme)) continue
    const text = readFileSync(readme, 'utf8')
    const stated = COUNT_RE.exec(text)
    if (!stated) continue
    const statedFiles = Number(stated[1])
    const statedEntries = Number(stated[2])
    if (statedFiles !== actual.files || statedEntries !== actual.entries) {
      violations.push({
        file: `${SPEC_DIR}/${folder}/README.md`,
        reason: `states ${statedFiles} files and ${statedEntries} entries; the tree has ${actual.files} files and ${actual.entries} entries`,
        counts: {
          folder,
          statedFiles,
          statedEntries,
          actualFiles: actual.files,
          actualEntries: actual.entries,
        },
      })
    }
  }

  return { violations, warnings, unplaced, counts }
}

/** Rewrite the stated counts in every folder README that states them. */
export function fixCounts(root) {
  const { counts } = checkSpec(root)
  const changed = []
  for (const [folder, actual] of counts) {
    const readme = join(root, SPEC_DIR, folder, 'README.md')
    if (!existsSync(readme)) continue
    const text = readFileSync(readme, 'utf8')
    if (!COUNT_RE.test(text)) continue
    const next = text.replace(COUNT_RE, `${actual.files} files, ${actual.entries} distinct entries`)
    if (next !== text) {
      writeFileSync(readme, next)
      changed.push(`${SPEC_DIR}/${folder}/README.md`)
    }
  }
  return changed
}

function main(argv) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  if (argv.includes('--fix')) {
    const changed = fixCounts(root)
    console.log(
      changed.length ? `Updated counts in ${changed.length} README(s):` : 'Counts already correct.',
    )
    for (const file of changed) console.log(`  ${file}`)
    return 0
  }
  const { violations, warnings, unplaced, counts } = checkSpec(root, {
    strictCommits: argv.includes('--strict'),
  })
  const totalEntries = [...counts.values()].reduce((sum, c) => sum + c.entries, 0)
  console.log(`Spec honesty: ${counts.size} folders, ${totalEntries} entries.`)
  if (warnings.length > 0) {
    console.log(`${warnings.length} warning(s): a baseline line without a [x], [~] or [ ] marker.`)
  }
  if (unplaced.length > 0) {
    console.log(
      `${unplaced.length} entry(s) marked done name a placement that is not in this tree (report only).`,
    )
    // --unresolved names them. Bounded so the output stays readable, and it changes nothing about
    // pass/fail: the list is still report-only, as it was before this option existed.
    if (argv.includes('--unresolved')) {
      const limit = Number(process.env.SPEC_HONESTY_LIST_LIMIT ?? '') || 50
      for (const entry of unplaced.slice(0, limit)) console.log(`  ${entry.file}: ${entry.reason}`)
      if (unplaced.length > limit) console.log(`  … and ${unplaced.length - limit} more`)
    }
  }
  if (violations.length === 0) {
    console.log('No violations.')
    return 0
  }
  console.error(`${violations.length} violation(s):`)
  for (const v of violations.slice(0, 50)) console.error(`  ${v.file}: ${v.reason}`)
  if (violations.length > 50) console.error(`  … and ${violations.length - 50} more`)
  return 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exit(main(process.argv.slice(2)))
}
