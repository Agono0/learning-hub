#!/usr/bin/env node
/**
 * A squash merge can quietly undo main-side work.
 *
 * When a PR branch is stale or stacked, its squash carries the branch's version
 * of every file it touches. If another PR landed on main after the branch
 * point, that landing is reverted in the same commit, and no other gate notices:
 * the removed modules simply have no importers left, so parse, duplicate-export,
 * barrel and tsc all stay green.
 *
 * 59a9661f9 (#542) reverted three merges that had landed 2-5 minutes earlier,
 * 200 files and 3545 lines, and nothing went red. This gate exists so the next
 * one does not have to be found by hand.
 *
 * Three modes:
 *   (default) branch mode - would merging this branch into the base delete work
 *             the base gained after the branch point? Run it on a PR branch.
 *   --range   history mode - audit squashes that already landed, e.g.
 *             `--range origin/main~40..origin/main`.
 *   --refs    queue mode - the same test over every branch about to land, reported
 *             as two numbers. See queueMode below.
 *
 * A deletion is reported with the commit that added the file, and a line-level
 * revert is reported with the commit whose change it undoes. Both are proven
 * with `git diff <add>^ <squash> -- <file>` being empty, which means the squash
 * restored exactly the pre-add version.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(name)
  return i === -1 ? fallback : args[i + 1]
}
const BASE = opt('--base', 'origin/main')
const RANGE = opt('--range', null)
const REFS = opt('--refs', null)
const LIMIT = Number(opt('--limit', '40'))
const MIN_LINE = 12
const MIN_LINES = 3

const git = (...a) => {
  try {
    return execFileSync('git', a, { encoding: 'utf8' })
  } catch {
    return ''
  }
}
const lines = (s) => s.split('\n').filter(Boolean)

function addedLines(from, to, file) {
  const out = new Set()
  for (const l of git('diff', '-U0', from, to, '--', file).split('\n')) {
    if (l.startsWith('+') && !l.startsWith('+++')) out.add(l.slice(1).trim())
  }
  return out
}

function removedLines(from, to, file) {
  const out = new Set()
  for (const l of git('diff', '-U0', from, to, '--', file).split('\n')) {
    if (l.startsWith('-') && !l.startsWith('---')) out.add(l.slice(1).trim())
  }
  return out
}

const short = (sha) => (sha ? sha.slice(0, 9) : '?')
const subject = (sha) => git('log', '-1', '--format=%s', sha).trim().slice(0, 80)
const isFullRevert = (add, squash, file) =>
  git('diff', '--stat', `${add}^`, squash, '--', file).trim() === ''

const findings = []

function report({ kind, squash, file, add, lostLines }) {
  findings.push({ kind, squash, file, add, lostLines })
}

/** Branch mode: what would this branch's merge delete that the base gained? */
function branchMode() {
  const mb = git('merge-base', BASE, 'HEAD').trim()
  if (!mb) {
    console.error(`merge-reverts: no merge base between ${BASE} and HEAD`)
    process.exit(2)
  }
  const exists = (ref, file) => {
    try {
      execFileSync('git', ['cat-file', '-e', `${ref}:${file}`], { stdio: 'ignore' })
      return true
    } catch {
      return false
    }
  }
  // Files the base gained after this branch was cut and this branch does not have. That is
  // staleness, not a revert: a squash applies the branch's own diff, so a file the branch never
  // touched survives the merge. Failing a branch for being behind the base fails every branch
  // until it is merged - a gate that fails for no one, and one that hid #3442's real finding among
  // seven it had nothing to do with. Counted and printed as a note instead.
  const stale = []
  for (const file of lines(git('diff', '--diff-filter=A', '--name-only', mb, BASE))) {
    if (exists('HEAD', file)) continue
    // Unless the branch had it and threw it away: that is the loss, and it takes a merge of the
    // base into the branch followed by a resolution that drops the file.
    const deleted = git('log', '--format=%H', '--diff-filter=D', `${mb}..HEAD`, '--', file).trim()
    if (!deleted) {
      stale.push(file)
      continue
    }
    const add = git(
      'log',
      '-1',
      '--diff-filter=A',
      '--format=%H',
      `${mb}..${BASE}`,
      '--',
      file,
    ).trim()
    report({
      kind: 'deleted',
      squash: `this branch (${short(deleted.split('\n')[0])})`,
      file,
      add,
      lostLines: 0,
    })
  }
  // A whole file this branch deletes that the base added recently: the same loss, found one step
  // earlier, before the file is gone from the base as well. "Recently" is the same window the
  // history mode audits, so the two modes agree about what counts as fresh work.
  const root = git('rev-list', '--max-parents=0', 'HEAD').trim().split('\n').pop()
  const windowStart = git('rev-parse', '--verify', '--quiet', `${mb}~${LIMIT}`).trim() || root
  for (const file of lines(git('diff', '--diff-filter=D', '--name-only', mb, 'HEAD'))) {
    if (!windowStart) continue
    const add = git(
      'log',
      '-1',
      '--diff-filter=A',
      '--format=%H',
      `${windowStart}..${mb}`,
      '--',
      file,
    ).trim()
    if (!add) continue
    report({ kind: 'deleted', squash: 'this branch', file, add, lostLines: 0 })
  }
  if (stale.length) {
    console.log(
      `merge-reverts: ${stale.length} file(s) ${BASE} gained after the branch point are not in this branch. That is staleness, not a revert: a squash carries this branch's own diff, so they survive the merge. Merge ${BASE} to pick them up. ${stale
        .slice(0, 5)
        .join(', ')}${stale.length > 5 ? ', ...' : ''}`,
    )
  }
  // Lines the branch drops that the base still has, in the shape of a stale snapshot rather than an
  // edit. The test here used to compare the branch's removals against lines the base ADDED after the
  // merge base, and that condition cannot be met: a line the base added after the merge base is not
  // in the merge base, so the branch never had it and its own diff cannot show it as removed. The
  // line-level half was dead, and a whole-file deletion was the only thing that ever fired (#6504).
  //
  // What a squash actually loses is a line the base still has and the branch takes away. That alone
  // fires on ordinary edits - a rename, a dropped binding, a block rewritten - so it is asked for
  // the stale-snapshot signature queue mode measured: the file has to lose more lines than it gains,
  // and at least MIN_LINES of what it removes has to be text the base still carries that the branch
  // does not put back. On 2026-12-07 the signature flagged 0 of 83 ready branches where the coarse
  // form flagged 22, every one of them a false hit.
  const deletedFiles = lines(git('diff', '--diff-filter=D', '--name-only', mb, 'HEAD'))
  const baseTouched = new Set(lines(git('diff', '--name-only', mb, BASE)))
  const numstat = new Map(
    git('diff', '--numstat', mb, 'HEAD')
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [adds, dels, file] = line.split('\t')
        return [file, { adds: Number(adds), dels: Number(dels) }]
      }),
  )
  for (const file of lines(git('diff', '--name-only', mb, 'HEAD'))) {
    if (deletedFiles.includes(file)) continue
    // The base has to have moved on this file since the branch point, or there is nothing for a
    // stale copy to undo.
    if (!baseTouched.has(file)) continue
    const counts = numstat.get(file)
    if (!counts || !(counts.dels > counts.adds)) continue
    const baseLines = new Set(
      git('show', `${BASE}:${file}`)
        .split('\n')
        .map((line) => line.trim()),
    )
    if (!baseLines.size) continue
    const branchAdded = addedLines(mb, 'HEAD', file)
    const lost = [...removedLines(mb, 'HEAD', file)].filter(
      (line) => line.length > MIN_LINE && baseLines.has(line) && !branchAdded.has(line),
    )
    if (lost.length < MIN_LINES) continue
    const add = git('log', '-1', '--format=%H', `${mb}..${BASE}`, '--', file).trim().split('\n')[0]
    report({ kind: 'lines', squash: 'this branch, at merge', file, add, lostLines: lost.length })
  }
  return `${BASE} (merge base ${short(mb)})`
}

/** History mode: audit squashes that already landed. */
function rangeMode() {
  const range = RANGE.includes('..') ? RANGE : `${RANGE}~${LIMIT}..${RANGE}`
  const squashes = lines(git('log', '--first-parent', '--format=%H', range))
  const recent = new Set(squashes)
  for (const S of squashes) {
    const P = git('rev-parse', `${S}^`).trim()
    if (!P) continue
    const files = lines(git('diff', '--name-status', P, S))
    for (const entry of files) {
      const [status, file] = entry.split('\t')
      if (status.startsWith('D')) {
        const add = git('log', '-1', '--diff-filter=A', '--format=%H', P, '--', file).trim()
        if (add && recent.has(add) && isFullRevert(add, S, file)) {
          report({ kind: 'deleted', squash: S, file, add, lostLines: 0 })
        }
      } else if (status.startsWith('M') || status.startsWith('A')) {
        const removed = removedLines(P, S, file)
        if (!removed.size) continue
        const windowStart =
          git('rev-parse', `${P}~12`).trim() ||
          git('rev-list', '--max-parents=0', 'HEAD').trim().split('\n').pop() ||
          P
        const recentAdded = addedLines(windowStart, P, file)
        const lost = [...removed].filter((l) => l.length > MIN_LINE && recentAdded.has(l))
        if (lost.length < MIN_LINES) continue
        const add = git('log', '-1', '--format=%H', `${windowStart}..${P}`, '--', file)
          .trim()
          .split('\n')[0]
        report({ kind: 'lines', squash: S, file, add, lostLines: lost.length })
      }
    }
  }
  return range
}

/**
 * Queue mode: the same test over every branch that is about to land.
 *
 *   node scripts/check-merge-reverts.mjs --base origin/main --refs ready-refs.txt
 *
 * A queue run cannot fail a merge that has not happened, so it reports two numbers instead: how many
 * branches the coarse test flags, and how many of those carry a file with the stale-snapshot
 * signature. On 2026-12-07 the coarse test flagged 22 of 83 ready branches and none carried the
 * signature. All 22 were false: twenty were package.json, gate-map.json and baseline JSON where both
 * sides had edited the same file, and two were import lines that moved inside a rewritten block,
 * which the branch's own diff shows as both a removal and an addition. A first version of this mode
 * counted any line the base still had that the branch removed, and reported five: four renames and a
 * dropped binding, every one an ordinary edit. The signature is what separates a stale tree from an
 * edit, and the number it produces is the one worth reading.
 *
 * A file is reported only when the branch removes at least 3 lines the base still has, does not add
 * them back (a reorder is not a loss), and removes more lines in that file than it adds: the shape of
 * a stale snapshot, not of an edit. It is printed as a note and never refuses anything.
 *
 * Why not "the base added it after the merge-base": that condition cannot be met. A line the base
 * added after the merge-base is not in the merge base, so the branch cannot remove it; the only
 * lines matching both sides are ones the base's own diff re-marked as added when it rewrote a hunk.
 * Both of the 2026-12-07 hits were exactly that - import lines the branch kept and moved. What can
 * be met, and is the loss a squash actually causes, is a line the base still has that the branch
 * removes: merging would delete it from the base. The coarse filter already requires the base to
 * have changed that file after the branch point, so "recent" is carried there.
 *
 * Blind spot: a branch that has already merged the base has merge-base == base, so nothing counts
 * as changed after it and this mode reports 0 for that branch. Branch mode and the landing gate's
 * recent-work refusal cover that case.
 */
function queueMode() {
  const refs = lines(readFileSync(REFS, 'utf8'))
  const SOURCE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/
  const coarse = []
  const real = []
  const skipped = []
  for (const ref of refs) {
    const head = git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`).trim()
    if (!head) {
      skipped.push(ref)
      continue
    }
    const mb = git('merge-base', BASE, head).trim()
    if (!mb) {
      skipped.push(ref)
      continue
    }
    const touched = new Set(lines(git('diff', '--name-only', mb, BASE)))
    if (!touched.size) continue
    const stat = git('diff', '--numstat', mb, head)
      .split('\n')
      .filter(Boolean)
      .map((l) => l.split('\t'))
    const hit = stat.filter(([, del, file]) => Number(del) > 0 && touched.has(file))
    if (!hit.length) continue
    coarse.push(ref)
    const lost = []
    for (const [adds, dels, file] of hit) {
      if (!SOURCE.test(file)) continue
      // The stale-snapshot signature: a tree that was cut before the base's work and carried forward
      // loses several of the base's lines at once and takes away more than it puts back. An ordinary
      // edit - a rename, a dropped binding, a rewritten test - removes a line or two and usually
      // adds at least as much. Five of tonight's six line-level hits were the second kind.
      if (Number(dels) <= Number(adds)) continue
      const baseLines = new Set(
        git('show', `${BASE}:${file}`)
          .split('\n')
          .map((l) => l.trim()),
      )
      if (!baseLines.size) continue
      const branchAdded = addedLines(mb, head, file)
      const gone = [...removedLines(mb, head, file)].filter(
        (l) => l.length > MIN_LINE && baseLines.has(l) && !branchAdded.has(l),
      )
      if (gone.length >= 3) lost.push({ file, gone, adds: Number(adds), dels: Number(dels) })
    }
    if (lost.length) real.push({ ref, mb, lost })
  }
  const note = skipped.length
    ? ` (${skipped.length} not fetched: ${skipped.slice(0, 3).join(', ')})`
    : ''
  console.log(`merge-reverts: queue of ${refs.length} ref(s) against ${BASE}${note}`)
  console.log(
    `merge-reverts: ${coarse.length} flagged by the coarse scan (any file), of which ${real.length} carry a file with the stale-snapshot signature (3+ lines ${BASE} still has, more removed than added) - a heuristic note, not a verdict`,
  )
  for (const { ref, mb, lost } of real) {
    for (const { file, gone } of lost) {
      const add = git(
        'log',
        '-1',
        '--format=%H',
        `-G${gone[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
        `${mb}..${BASE}`,
        '--',
        file,
      )
        .trim()
        .split('\n')[0]
      const from = add ? `${short(add)} ${subject(add)}` : 'a commit git could not name'
      console.log(`  ${ref} ${file}: ${gone.length} line(s) from ${from}`)
      console.log(`    - ${gone[0].trim().slice(0, 100)}`)
    }
  }
  // A note, never a refusal: the signature is a heuristic and this mode is a report over a queue,
  // not a gate on one tree.
  process.exit(0)
}

const scope = REFS ? queueMode() : RANGE ? rangeMode() : branchMode()

if (findings.length === 0) {
  console.log(`merge-reverts: clean across ${scope}`)
  process.exit(0)
}

const deleted = findings.filter((f) => f.kind === 'deleted')
const lineReverts = findings.filter((f) => f.kind === 'lines')

console.error(`merge-reverts: ${findings.length} finding(s) across ${scope}`)
if (deleted.length) {
  console.error(`\nFiles deleted that another merge added (${deleted.length}):`)
  for (const f of deleted) {
    console.error(`  ${f.file}`)
    console.error(`    added by ${short(f.add)} ${subject(f.add)}, removed by ${f.squash}`)
  }
}
if (lineReverts.length) {
  console.error(`\nRecently-added lines removed (${lineReverts.length}):`)
  for (const f of lineReverts) {
    console.error(`  ${f.file}: ${f.lostLines} line(s) from ${short(f.add)} ${subject(f.add)}`)
  }
}
console.error(`
What to do: the branch is carrying an old version of files main has moved on.
Merge ${BASE} into the branch, resolve by keeping main's version plus the
branch's change, then re-run the gates on the merged tree and push. Do not
squash a branch that is behind ${BASE}: that is how the work above was lost.`)
process.exit(1)
