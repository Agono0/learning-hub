/**
 * Fail when two open pull requests add a migration with the same number.
 *
 * The collision is across branches, so no single PR's CI can see it (#3796). This reads every open
 * PR's changed files from the GitHub API and compares the migration numbers they add under
 * packages/db/src/migrations/ with each other and with main's. A PR whose file list is too long to
 * read completely is read the other way instead: its head tree's migrations directory, against
 * main's, which is one call and cannot be truncated.
 *
 * Two modes, because the whole queue and one pull request are different questions:
 *
 *   node scripts/check-migration-collisions.mjs            the whole queue. Fails when a number is
 *                                                          claimed twice and at least one claimant
 *                                                          could merge. A collision between drafts
 *                                                          only is printed and does not fail: a
 *                                                          draft cannot merge, and
 *                                                          `ready_for_review` re-runs CI, so the
 *                                                          warning becomes a failure at the moment
 *                                                          it could land. Run by check:members.
 *   node scripts/check-migration-collisions.mjs --pr 1234  this pull request against all the others,
 *                                                          printing only its collisions. Fails for
 *                                                          this PR whatever its draft state, so a
 *                                                          lane sees its number taken before it
 *                                                          asks for review. Run by ci.yml's static
 *                                                          job on every pull request.
 *
 * GITHUB_TOKEN (read access to pull requests) reads the queue. Without one this compares what a
 * checkout can still answer - this tree's numbers against origin/main's - and prints which half ran:
 *
 *   compared: origin/main only, open PRs not compared (no token)
 *
 * A green is only ever both halves compared and nothing collided, so this exits 2 with a CANNOT RUN
 * line rather than 0: it used to exit 0 there, where nobody has a token by default, saying only what
 * to set - the code this gate uses to mean it compared every open PR and found no collision (#5213).
 * Exit 2 is also the answer when even the local half cannot look: no git, or no origin/main.
 *
 * Exit 1 when a number is claimed twice by something that can merge, 2 when a half could not be
 * compared, 0 when both halves compared and nothing collided.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collisionVerdict, localCollisions } from './lib/migration-collisions.mjs'

const repo =
  process.argv.slice(2).find((a) => /^[\w.-]+\/[\w.-]+$/.test(a)) ?? 'Agono0/learning-hub'
const only = process.argv.includes('--pr') ? process.argv[process.argv.indexOf('--pr') + 1] : null
const MIGRATION = /^packages\/db\/src\/migrations\/(\d+)-[^/]+\.ts$/

const MIGRATION_FILE = /^(\d{3})-(.+)\.ts$/

/**
 * The half that runs without a token: this tree's migration numbers against origin/main's.
 *
 * Exit 0 when nothing in the tree collides with main, 1 when something does, and 2 when even this
 * cannot be read - no git, no origin/main - because a check that cannot look must not look clean.
 */
function localHalf() {
  // Read the tree the script lives in, not the one the caller happens to stand in.
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  const dir = join(root, 'packages/db/src/migrations')
  const listed = spawnSync(
    'git',
    ['-C', root, 'ls-tree', '-r', '--name-only', 'origin/main', '--', dir],
    {
      encoding: 'utf8',
    },
  )
  if (listed.status !== 0) {
    console.error(
      `could not check: origin/main could not be read (${(listed.stderr || '').trim() || 'no git'}), so this tree's numbers were not compared with it`,
    )
    process.exit(2)
  }
  const main = new Map()
  for (const path of listed.stdout.split('\n')) {
    const m = MIGRATION_FILE.exec(path.split('/').pop() ?? '')
    if (m) main.set(Number(m[1]), m[0])
  }
  const local = new Map()
  for (const name of readdirSync(dir)) {
    const m = MIGRATION_FILE.exec(name)
    if (!m) continue
    const id = Number(m[1])
    if (!local.has(id)) local.set(id, [])
    local.get(id).push(name)
  }
  console.log('compared: origin/main only, open PRs not compared (no token)')
  const collisions = localCollisions({ local, main })
  for (const c of collisions) {
    console.log(`\n${c.id} is claimed ${c.local.length + (c.main ? 1 : 0)} times:`)
    for (const name of c.local) console.log(`  tree      ${name}`)
    if (c.main) console.log(`  origin/main  ${c.main}`)
  }
  console.log(
    collisions.length
      ? `\n${collisions.length} number(s) collide with origin/main`
      : '\nno collision with origin/main',
  )
  if (collisions.length) process.exit(1)
  // A 0 here would mean "both halves compared and nothing collided". Only the tree was compared, so
  // the exit says so: the exit code is the one thing a door reads, and half a check is not a clean
  // one. The line above names the half that did not run, so the reason is legible before the code.
  console.error(
    'CANNOT RUN: the open pull requests were not compared (no GITHUB_TOKEN). 0 means both halves compared.',
  )
  process.exit(2)
}
const MAX_PAGES = 10 // 1000 files per PR; beyond that the list is reported as incomplete

/**
 * One request at a time, with a pause between them.
 *
 * This check is a few hundred calls - every open pull request's file list, page by page - and a
 * burst of them is what put the shared token into secondary rate limiting on 2026-12-08, where it
 * stopped every lane from commenting, closing or opening a pull request. Eight at a time through
 * `Promise.all` was enough to do it. The pause costs a gate that already spends its time waiting,
 * and it is the difference between a slow check and a blocked account.
 */
const PAUSE_MS = Number(process.env.CHECK_MIGRATION_PAUSE_MS ?? 300)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function api(path) {
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
  })
  if (res.status === 403 || res.status === 429) {
    throw new Error(`rate limited or refused (${res.status}); stop and retry later`)
  }
  if (!res.ok) throw new Error(`${path}: ${res.status}`)
  return res.json()
}

async function openPulls() {
  const out = []
  for (let page = 1; ; page++) {
    const batch = await api(`/pulls?state=open&per_page=100&page=${page}`)
    out.push(
      ...batch.map((p) => ({
        number: p.number,
        draft: p.draft,
        title: p.title,
        head: p.head.sha,
      })),
    )
    if (batch.length < 100) return out
  }
}

/** Migrations a PR adds (status 'added' only: an edit or rename is not a claim on a number). */
async function addedMigrations(number) {
  const found = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const files = await api(`/pulls/${number}/files?per_page=100&page=${page}`)
    for (const f of files) {
      const m = MIGRATION.exec(f.filename)
      if (m && f.status === 'added') found.push({ id: Number(m[1]), file: f.filename })
    }
    if (files.length < 100) return { found, complete: true }
    await sleep(PAUSE_MS)
  }
  return { found, complete: false }
}

const token = process.env.GITHUB_TOKEN
if (!token) {
  // Without a token the queue cannot be read, and the old local path printed "skipped" and exited 0
  // - the exit code this gate uses to mean it compared every open PR and found no collision (#5213).
  // So it compares the one thing a checkout can still answer, this tree against origin/main, and it
  // says which half ran so a green is never read as "the queue was compared".
  localHalf()
}

/**
 * The migrations directory of one ref, as Map<number, file name>.
 *
 * The fallback for a pull request whose file list is longer than the pages read above: the tree it
 * would merge from is the claim, and one listing cannot be truncated the way a file list can. Main's
 * numbers are subtracted afterwards, so what is left is what the PR adds.
 */
async function migrationsAt(ref) {
  const entries = await api(`/contents/packages/db/src/migrations?ref=${encodeURIComponent(ref)}`)
  const out = new Map()
  for (const entry of entries) {
    const m = MIGRATION_FILE.exec(entry.name)
    if (m) out.set(Number(m[1]), entry.name)
  }
  return out
}

const mainNumbers = await migrationsAt('main')

const pulls = await openPulls()
const claims = new Map() // id -> [{ pr, file }]
const incomplete = []
for (const pr of pulls) {
  let { found, complete } = await addedMigrations(pr.number)
  if (!complete) {
    // Too many files to list page by page. Read the head tree instead: a number it carries that
    // main does not is the same claim the file list would have reported, and the listing is one
    // call with a hard limit of 1000 entries against 430 migrations.
    incomplete.push(pr.number)
    const atHead = await migrationsAt(pr.head)
    found = [...atHead].filter(([id]) => !mainNumbers.has(id)).map(([id, file]) => ({ id, file }))
  }
  for (const f of found) {
    if (!claims.has(f.id)) claims.set(f.id, [])
    claims.get(f.id).push({ pr: pr.number, file: f.file.split('/').pop(), draft: pr.draft })
  }
  await sleep(PAUSE_MS)
}

const total = [...claims.values()].reduce((n, c) => n + c.length, 0)
const collisions = [...claims].filter(([, c]) => c.length > 1).sort((a, b) => a[0] - b[0])
console.log(`${pulls.length} open PRs, ${total} migrations added across ${claims.size} numbers`)
// --pr asks one question - is this pull request's number taken - and the whole queue asks whether
// a collision could land. The policy lives in scripts/lib/migration-collisions.mjs, where its test
// can reach it without the API.
const verdict = collisionVerdict(claims, only)
const failing = verdict.failing.length
const draftOnly = verdict.draftOnly.length
for (const [id, list] of collisions) {
  if (!verdict.failing.includes(id) && !verdict.draftOnly.includes(id)) continue
  console.log(`\n${id} is claimed ${list.length} times:`)
  for (const c of list) console.log(`  #${c.pr}${c.draft ? ' (draft)' : ''}  ${c.file}`)
}
if (incomplete.length) {
  console.log(
    `\nfile list too long to read completely (over ${MAX_PAGES * 100} files), so these were read from their head tree instead: #${incomplete.join(', #')}`,
  )
}
if (draftOnly) {
  console.log(
    `\n${draftOnly} number(s) collide between drafts only; each fails the moment one is marked ready`,
  )
}
console.log(failing ? `\n${failing} number(s) collide` : '\nno collision that can land')
process.exit(failing ? 1 : 0)
