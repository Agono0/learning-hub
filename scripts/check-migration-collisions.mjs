/**
 * Fail when two open pull requests add a migration with the same number.
 *
 * The collision is across branches, so no single PR's CI can see it (#3796). This reads every open
 * PR's changed files from the GitHub API and compares the migration numbers they add under
 * packages/db/src/migrations/ with each other and with main's.
 *
 * Manual run (about one API call per open PR; 300 PRs is about 300 calls of a 5000/hour budget):
 *   GITHUB_TOKEN=... node scripts/check-migration-collisions.mjs [owner/repo]
 * Optional: --pr 1234 checks one PR against all the others and prints only its collisions.
 * Exit 1 when a number is claimed twice, or when a PR's file list was too long to read completely.
 */
const repo =
  process.argv.slice(2).find((a) => /^[\w.-]+\/[\w.-]+$/.test(a)) ?? 'Agono0/learning-hub'
const only = process.argv.includes('--pr') ? process.argv[process.argv.indexOf('--pr') + 1] : null
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.error('set GITHUB_TOKEN (read access to pull requests)')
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
    out.push(...batch.map((p) => ({ number: p.number, draft: p.draft, title: p.title })))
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

const pulls = await openPulls()
const claims = new Map() // id -> [{ pr, file }]
const incomplete = []
let next = 0
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < pulls.length) {
      const pr = pulls[next++]
      const { found, complete } = await addedMigrations(pr.number)
      if (!complete) incomplete.push(pr.number)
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
let failing = 0
for (const [id, list] of collisions) {
  if (only && !list.some((c) => String(c.pr) === only)) continue
  failing++
  console.log(`\n${id} is claimed ${list.length} times:`)
  for (const c of list) console.log(`  #${c.pr}${c.draft ? ' (draft)' : ''}  ${c.file}`)
}
if (incomplete.length) {
  console.log(
    `\nfile list too long to read completely (over ${MAX_PAGES * 100} files): #${incomplete.join(', #')}`,
  )
}
console.log(failing ? `\n${failing} number(s) collide` : '\nno collisions')
process.exit(failing || incomplete.length ? 1 : 0)
