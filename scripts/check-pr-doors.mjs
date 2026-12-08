#!/usr/bin/env node
/**
 * check-pr-doors.mjs — rank open PRs by whether they make the zod door floor worse.
 *
 * Why this exists. `check-zod-doors.mjs` says how many zod doors each route has. The
 * question for a review queue is different: given a PR, does it add a door to a route that
 * has none, or a fifth door to one of the routes already sitting on the five-door floor?
 * That is the PR that should be read first, and it is invisible in a files-changed count.
 *
 * How it answers. Doors on HEAD come from `check-zod-doors.mjs --json` (the same static
 * esbuild graph check-route-bytes measures). A PR's changed files come from the GitHub API.
 * A PR "touches a door" when one of its changed files is a core/db module that imports zod
 * on HEAD; it "risks the floor" when it touches a route entry AND a door, and that route is
 * at or below the floor.
 *
 * Limits, stated so nobody over-reads it. The door list is HEAD's, not the PR head's, so a
 * PR that removes a zod import still counts as touching that module - the flag means "read
 * this first", not "this regresses". Nothing here measures bytes; that stays
 * check-route-bytes.
 *
 *   GITHUB_TOKEN=... node scripts/check-pr-doors.mjs                # table, worst first
 *   GITHUB_TOKEN=... node scripts/check-pr-doors.mjs --json
 *   GITHUB_TOKEN=... node scripts/check-pr-doors.mjs --floor 5 --limit 40
 *
 * No token is read from disk; pass it in the environment. Exit 0 on a completed run: this
 * is a diagnostic for triage, not a gate. Exit 2 when it could not run at all, which today
 * means no token - a skip that exited 0 read as a clean triage of zero PRs, and the two are
 * not the same answer.
 */
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const json = args.includes('--json')
const floorIdx = args.indexOf('--floor')
const FLOOR = floorIdx >= 0 ? Number(args[floorIdx + 1]) : 5
const limitIdx = args.indexOf('--limit')
const LIMIT = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 0

const token = process.env.GITHUB_TOKEN
if (!token) {
  console.error(
    'check-pr-doors: could not run - GITHUB_TOKEN is not set; pass the token in the environment, never on disk.',
  )
  process.exit(2)
}

const OWNER = process.env.GH_OWNER ?? 'Agono0'
const NAME = process.env.GH_REPO ?? 'learning-hub'

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  const body = await res.json()
  if (body.errors) throw new Error(JSON.stringify(body.errors))
  return body.data
}

// Doors on HEAD, straight from the other instrument so the two cannot disagree.
const head = JSON.parse(
  execFileSync(process.execPath, [join(here, 'check-zod-doors.mjs'), '--json'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }),
)
const doorOfRoute = new Map(head.rows.map((r) => [r.route, r.doors]))
const doorModules = new Set()
for (const r of head.rows) for (const m of r.modules) doorModules.add(m)

// Open PRs.
const prs = []
let cursor = null
for (;;) {
  const data = await gql(
    `query($cursor:String){repository(owner:"${OWNER}",name:"${NAME}"){
       pullRequests(states:OPEN, first:100, after:$cursor){
         pageInfo{hasNextPage endCursor}
         nodes{number title isDraft headRefName additions deletions changedFiles}}}}`,
    { cursor },
  )
  const page = data.repository.pullRequests
  prs.push(...page.nodes)
  if (!page.pageInfo.hasNextPage) break
  cursor = page.pageInfo.endCursor
}

// Changed files, 15 PRs per request.
const filesOf = new Map()
for (let i = 0; i < prs.length; i += 15) {
  const batch = prs.slice(i, i + 15)
  const parts = batch.map(
    (p) => `p${p.number}: pullRequest(number:${p.number}){files(first:100){nodes{path}}}`,
  )
  const data = await gql(
    `query{repository(owner:"${OWNER}",name:"${NAME}"){${parts.join(' ')}}}`,
    {},
  )
  for (const p of batch) {
    const node = data.repository[`p${p.number}`] ?? {}
    filesOf.set(
      p.number,
      ((node.files ?? {}).nodes ?? []).map((f) => f.path),
    )
  }
}

const rows = prs.map((p) => {
  const files = filesOf.get(p.number) ?? []
  const doors = files.filter((f) => doorModules.has(f))
  const routes = files
    .filter((f) => /^apps\/web\/app\/.*page\.tsx$/.test(f))
    .map((f) => f.replace(/^apps\/web\//, '').replace(/\/page\.tsx$/, '') || '/')
  const routeDoors = routes.map((r) => ({ route: r, doors: doorOfRoute.get(r) ?? null }))
  const known = routeDoors.filter((r) => r.doors !== null)
  const worstRoute = known.length ? known.reduce((a, b) => (a.doors <= b.doors ? a : b)) : null
  const risky = doors.length > 0 && worstRoute !== null && worstRoute.doors <= FLOOR
  return {
    number: p.number,
    title: p.title,
    draft: p.isDraft,
    branch: p.headRefName,
    files: p.changedFiles,
    doors: doors.length,
    doorFiles: doors.slice(0, 5),
    routes: routes.length,
    worstRoute,
    risky,
  }
})

rows.sort((a, b) => Number(b.risky) - Number(a.risky) || b.doors - a.doors || b.routes - a.routes)
const shown = LIMIT ? rows.slice(0, LIMIT) : rows

if (json) {
  console.log(
    JSON.stringify({ routes: head.routes, doorModules: doorModules.size, prs: shown }, null, 2),
  )
} else {
  const risky = rows.filter((r) => r.risky)
  console.log(
    `${rows.length} open PRs · ${doorModules.size} zod-importing core modules · floor = ${FLOOR} doors`,
  )
  console.log(
    `${risky.length} touch a door and a route at or below the floor · ${rows.filter((r) => r.doors).length} touch any door · ${rows.filter((r) => r.routes).length} touch a route\n`,
  )
  for (const r of shown) {
    if (!r.doors && !r.routes) continue
    const flag = r.risky ? 'FLOOR' : r.doors ? 'door ' : 'route'
    const worst = r.worstRoute ? `${r.worstRoute.route} (${r.worstRoute.doors} doors)` : '-'
    console.log(
      `${flag} #${r.number} doors=${r.doors} routes=${r.routes} worst=${worst}${r.draft ? ' draft' : ''}`,
    )
    console.log(`      ${r.title.slice(0, 88)}`)
    for (const d of r.doorFiles) console.log(`      door: ${d}`)
  }
}
