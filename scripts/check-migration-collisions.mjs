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
 * GITHUB_TOKEN (read access to pull requests) is required, and without it this exits 2 everywhere.
 * It used to exit 0 off CI, where nobody has a token by default, and print a line saying what to
 * set - so the local run's exit code said "no collisions" about a queue nothing had read (#5213).
 * Exit 2 is the repo's own code for could not run, and `run-checks` reports it as COULD-NOT-RUN and
 * still exits 1, so a local run says the queue was not compared rather than that it was clean.
 *
 * Exit 1 when a number is claimed twice by something that can merge, 2 when the check could not run.
 */
import { collisionVerdict } from './lib/migration-collisions.mjs'

const repo =
  process.argv.slice(2).find((a) => /^[\w.-]+\/[\w.-]+$/.test(a)) ?? 'Agono0/learning-hub'
const only = process.argv.includes('--pr') ? process.argv[process.argv.indexOf('--pr') + 1] : null
const token = process.env.GITHUB_TOKEN
if (!token) {
  // Not a pass anywhere. The old local path printed "skipped" and exited 0, which is the exit code
  // this gate uses to mean it compared every open PR and found no collision - the one claim it
  // exists to be trusted about. It also ran no API call at all, so there was nothing to be wrong
  // about and nothing to be right about either.
  console.error(
    'could not check: GITHUB_TOKEN (read access to pull requests) is not set, so the migration numbers added by open PRs were not compared',
  )
  process.exit(2)
}
const MIGRATION = /^packages\/db\/src\/migrations\/(\d+)-[^/]+\.ts$/
const MAX_PAGES = 10 // 1000 files per PR; beyond that the list is reported as incomplete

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
  }
  return { found, complete: false }
}

const MIGRATION_FILE = /^(\d{3})-(.+)\.ts$/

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
let next = 0
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < pulls.length) {
      const pr = pulls[next++]
      let { found, complete } = await addedMigrations(pr.number)
      if (!complete) {
        // Too many files to list page by page. Read the head tree instead: a number it carries that
        // main does not is the same claim the file list would have reported, and the listing is one
        // call with a hard limit of 1000 entries against 430 migrations.
        incomplete.push(pr.number)
        const atHead = await migrationsAt(pr.head)
        found = [...atHead]
          .filter(([id]) => !mainNumbers.has(id))
          .map(([id, file]) => ({ id, file }))
      }
      for (const f of found) {
        if (!claims.has(f.id)) claims.set(f.id, [])
        claims.get(f.id).push({ pr: pr.number, file: f.file.split('/').pop(), draft: pr.draft })
      }
    }
  }),
)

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
