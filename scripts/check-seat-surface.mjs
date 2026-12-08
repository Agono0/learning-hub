#!/usr/bin/env node
/**
 * check-seat-surface.mjs — the seat surface, checked rather than remembered.
 *
 * Why. The nav offered 136 destinations whose own reads answer `403 not_owner` to a member, and
 * nothing failed (#6794). Separately, `src/lib/auth.ts` refuses every non-owner session unless a
 * route opts in with `allowMember: true`, so converting a route for members is a one-line change
 * that no test in the suite notices — and because the study spine records no author
 * (`cards`, `revlog`, `streaks`, `xp_events`, `mastery`, `elo_events` have no `actor_id`), a
 * converted study route hands one member another member's cards. See docs/design/member-seats.md.
 *
 * Two rules, both static, both offline. Nothing here starts a server, opens a database or makes a
 * network call: it reads the tree and compares it with a committed baseline.
 *
 *   1. Route guards. Every `apps/web/src/server/handlers/**\/route.ts` is classified by the guard it
 *      asks for: `allowMember: true` or `requireLearner(` means a member may call it, anything else
 *      means owner-only. The member-serving set must equal the baseline's, in both directions: a
 *      route that becomes member-serving fails until someone writes its entry, and an entry whose
 *      route no longer serves members fails as stale.
 *      Each entry has a row in `routeRows` saying HOW it serves a member - `builtinMember` (every
 *      capability its guard names is held by a built-in member role), `customRoleOnly` (its guard
 *      names a capability no built-in member role holds, so only a custom role reaches it) or
 *      `handlerChecked` (its guard names no capability and the handler checks a seat itself, or
 *      reaches only the caller's own rows). A row is not paperwork: a route whose member arm no
 *      built-in role can pass, and which nobody has said so about, reads as member-serving and
 *      serves nobody. `--write` marks a new route `unreviewed`, which fails until a person reads
 *      it, and a two-member case is required for `builtinMember` only - see
 *      docs/design/member-seats.md.
 *   2. Nav agreement. For each destination in `apps/web/src/components/nav.ts`, the `/api/...`
 *      literals reachable from its page module are collected. A destination whose endpoints are all
 *      owner-only must be `ownerOnly: true`, or be listed in the baseline as a known mismatch with
 *      a reason. Also both ways, so the list has to shrink as the work lands.
 *
 * What this does not cover, stated so it is not mistaken for coverage:
 *
 *   - Destinations with no `/api/` literal anywhere in reach: they are counted, printed and listed
 *     in the baseline, not judged. 44 of 190 at the time of writing.
 *   - Request shape. The sweep behind #6794 sent one body shape per method; 11 endpoints answered
 *     `did not refuse` because the body was wrong, not because the route was open. They are listed
 *     as `unknownRequestShape` and are not evidence in either direction.
 *   - What a member actually gets. A guard that opts in is not a 2xx: the sweep behind #6794 saw 8
 *     of 359 endpoints answer a member, while 130 files opt in here, because the rest still fail a
 *     capability check or a workspace-membership check that this script does not evaluate. The
 *     number this script reports is "may be called", not "was served".
 *   - Scoping inside a repository. A handler that delegates to a repo which filters by seat is
 *     classified member-serving by its guard alone. This check says who may call a route; it does
 *     not say what the route returns to two members in one workspace. That is the test in the design
 *     record, not this script.
 *   - The page module graph is followed two levels deep (`page.tsx` and its direct imports). A
 *     `fetch('/api/...')` inside a transitively imported component is not seen.
 *
 * Usage:
 *   node scripts/check-seat-surface.mjs            # check, exit 1 on a new mismatch
 *   node scripts/check-seat-surface.mjs --strict   # also fail on a builtinMember row whose two-member
 *                                                  # case is still `pending`. The switch is off in the
 *                                                  # runner until the cases land; turning it on is one
 *                                                  # flag in package.json and is the point of the field.
 *   node scripts/check-seat-surface.mjs --write    # rewrite the baseline from the tree (never in CI)
 */
import { readFileSync, existsSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, dirname, resolve, sep } from 'node:path'

const HANDLERS = 'apps/web/src/server/handlers'
const NAV = 'apps/web/src/components/nav.ts'
const APP = 'apps/web/app'
const BASELINE = 'scripts/seat-surface-baseline.json'

/** Comments are not code: `/api/review` mentions `allowMember: true` in a comment explaining why
 * it does not use it, and a check that reads comments would have called that route converted. */
export function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

/**
 * The guard a route asks for. `member` only when every HTTP method in the file opts in: a file whose
 * GET asks `requirePrincipal` and whose DELETE asks `allowMember` serves a member one method, and
 * counting that as a converted route is how a check would bless the exact bug it exists to catch.
 * `partial` is reported, never treated as serving.
 */
export function classifyRoute(src) {
  const code = stripComments(src)
  const marks = [...code.matchAll(/export const (GET|POST|PUT|PATCH|DELETE)\s*=/g)]
  const segments = marks.length
    ? marks.map((m, i) =>
        code.slice(m.index, i + 1 < marks.length ? marks[i + 1].index : code.length),
      )
    : [code]
  const kinds = segments.map((seg) =>
    /allowMember:\s*true/.test(seg) || /\brequireLearner\s*\(/.test(seg) ? 'member' : 'owner',
  )
  if (kinds.every((k) => k === 'member')) return 'member'
  if (kinds.every((k) => k === 'owner')) return 'owner'
  return 'partial'
}

export function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

/** Every route handler in the tree, keyed by the API path it serves. */
export function scanRoutes(root) {
  const base = join(root, HANDLERS)
  const routes = {}
  for (const file of walk(base)) {
    if (!file.endsWith(`${sep}route.ts`)) continue
    const api = '/api/' + relative(base, dirname(file)).split(sep).join('/')
    routes[api] = classifyRoute(readFileSync(file, 'utf8'))
  }
  return routes
}

/** The `{ ... }` block around a `href:` literal, with its ownerOnly and capability. */
export function navItems(src) {
  const items = []
  const re = /href:\s*(?:'([^']+)'|"([^"]+)")/g
  let m
  while ((m = re.exec(src))) {
    let start = src.lastIndexOf('{', m.index)
    if (start < 0) continue
    let depth = 0
    let end = start
    for (let i = start; i < src.length; i++) {
      if (src[i] === '{') depth++
      else if (src[i] === '}') {
        depth--
        if (depth === 0) {
          end = i
          break
        }
      }
    }
    const block = src.slice(start, end + 1)
    items.push({
      href: m[1] ?? m[2],
      ownerOnly: /ownerOnly:\s*true/.test(block),
      capability: (block.match(/capability:\s*'([^']+)'/) ?? [])[1] ?? null,
    })
  }
  return items
}

/**
 * `/api/...` literals in a source file, query strings included. Template literals are dropped: a
 * path with a `${...}` hole cannot be matched to a route, and guessing at it would put a
 * half-resolved endpoint in front of a reader as if it were evidence.
 */
export function apiLiterals(src) {
  return [...src.matchAll(/['"`](\/api\/[A-Za-z0-9/_\-?=&.[\]]*)['"`]/g)]
    .map((m) => m[1])
    .filter((p) => !p.includes('${'))
}

/** Imports of a source file, as repo-relative-ish module ids (only relative ones are followed). */
export function relativeImports(src) {
  return [...src.matchAll(/from\s+'(\.[^']+)'/g)].map((m) => m[1])
}

function resolveModule(fromFile, spec) {
  const base = resolve(dirname(fromFile), spec)
  for (const cand of [
    base,
    base + '.ts',
    base + '.tsx',
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]) {
    if (existsSync(cand) && statSync(cand).isFile()) return cand
  }
  return null
}

/** The endpoints reachable from a destination's page module, two levels deep. */
export function endpointsForHref(root, href) {
  const page =
    href === '/'
      ? join(root, APP, 'page.tsx')
      : join(root, APP, href.replace(/^\//, ''), 'page.tsx')
  if (!existsSync(page)) return null
  const seen = new Set()
  const endpoints = new Set()
  const visit = (file, depth) => {
    if (seen.has(file) || depth > 2) return
    seen.add(file)
    const src = readFileSync(file, 'utf8')
    for (const e of apiLiterals(src)) endpoints.add(e.split('?')[0])
    for (const spec of relativeImports(src)) {
      const next = resolveModule(file, spec)
      if (next) visit(next, depth + 1)
    }
  }
  visit(page, 0)
  return [...endpoints].sort()
}

export const SERVES = ['builtinMember', 'customRoleOnly', 'handlerChecked']

export function evaluate({ routes, items, endpointsOf, baseline, strict = false }) {
  const failures = []
  const memberRoutes = Object.entries(routes)
    .filter(([, k]) => k === 'member')
    .map(([api]) => api)
    .sort()
  const baselineMembers = [...(baseline.memberServingRoutes ?? [])].sort()
  const rows = baseline.routeRows ?? {}
  for (const api of memberRoutes) {
    if (!baselineMembers.includes(api)) {
      failures.push(
        `${api} now serves members but is not in the baseline. A converted route needs a row saying how it serves a member (${SERVES.join(', ')}), and a two-member case if a built-in member role reaches it: see docs/design/member-seats.md.`,
      )
    }
  }
  for (const api of baselineMembers) {
    if (!memberRoutes.includes(api)) {
      failures.push(
        `${api} is in the baseline as member-serving but its guard no longer says so. Update the baseline.`,
      )
      continue
    }
    const row = rows[api]
    if (!row) {
      failures.push(
        `${api} is member-serving with no row in routeRows. The row says how it serves a member: ${SERVES.join(', ')}.`,
      )
      continue
    }
    if (!SERVES.includes(row.serves)) {
      failures.push(
        `${api} has a row whose serves is ${JSON.stringify(row.serves)}. It must be one of ${SERVES.join(', ')}; --write writes unreviewed for a route nobody has read yet, and that is not one of them.`,
      )
    } else if (row.serves === 'customRoleOnly' && (row.capability ?? []).length === 0) {
      failures.push(
        `${api} says customRoleOnly and names no capability. The capability is the whole content of that row: it is what a custom role would have to hold.`,
      )
    } else if (row.serves === 'handlerChecked' && !row.check) {
      failures.push(
        `${api} says handlerChecked and names no check. Name the mechanism (pageScope, databaseScope, courseActor, seatActor, requireRaidSeat, requireWorkspaceMember, memberActions, hasCapability, seatRead) or self for a route keyed on principal.actorId.`,
      )
    } else if (row.serves === 'builtinMember') {
      // A builtinMember row is a claim that a member reaches the route, and the two-member case is the
      // proof. The row carries the case's id, or `pending` while it is owed, so the debt is in the
      // artefact instead of in a paragraph: a rule that lives in a note survives only until the next
      // --write. `pending` passes the default run and fails under --strict.
      if (typeof row.case !== 'string' || row.case.length === 0) {
        failures.push(
          `${api} is builtinMember with no case. The row carries the id of the two-member case that proves it, or "pending" while it is owed.`,
        )
      } else if (row.case === 'pending' && strict) {
        failures.push(
          `${api} is builtinMember and its two-member case is still pending. --strict is the run that refuses to let a claim stand without its test.`,
        )
      }
    }
  }
  for (const api of Object.keys(rows)) {
    if (!memberRoutes.includes(api) && !baselineMembers.includes(api)) {
      failures.push(
        `${api} has a row in routeRows but does not serve members. Remove the row.`,
      )
    }
  }

  const known = baseline.navMismatches ?? {}
  const uncovered = {}
  for (const item of items) {
    const endpoints = endpointsOf(item.href)
    if (endpoints === null) {
      uncovered[item.href] = 'no page module at this href'
      continue
    }
    if (endpoints.length === 0) {
      uncovered[item.href] = 'no /api/ literal in the page module or its direct imports'
      continue
    }
    const allOwner = endpoints.every((e) => routes[e] !== 'member')
    const listed = Object.hasOwn(known, item.href)
    if (allOwner && !item.ownerOnly && !listed) {
      failures.push(
        `${item.href} is offered to members but every endpoint behind it is owner-only (${endpoints.join(', ')}). Mark it ownerOnly, or list it in the baseline with a reason.`,
      )
    }
    if ((!allOwner || item.ownerOnly) && listed) {
      failures.push(
        `${item.href} is listed as a known nav mismatch but no longer is one. Remove it from the baseline.`,
      )
    }
  }
  for (const href of Object.keys(known)) {
    if (!items.some((i) => i.href === href))
      failures.push(`${href} is in navMismatches but is not a nav destination.`)
  }
  return { failures, memberRoutes, uncovered }
}

function main() {
  const root = process.cwd()
  const routes = scanRoutes(root)
  const items = navItems(readFileSync(join(root, NAV), 'utf8'))
  const baseline = existsSync(join(root, BASELINE))
    ? JSON.parse(readFileSync(join(root, BASELINE), 'utf8'))
    : { memberServingRoutes: [], navMismatches: {} }
  const partialCount = Object.values(routes).filter((k) => k === 'partial').length
  const { failures, memberRoutes, uncovered } = evaluate({
    routes,
    items,
    endpointsOf: (href) => endpointsForHref(root, href),
    baseline,
    strict: process.argv.includes('--strict'),
  })

  if (process.argv.includes('--write')) {
    const known = { ...(baseline.navMismatches ?? {}) }
    const unresolved = []
    for (const item of items) {
      let endpoints
      try {
        endpoints = endpointsForHref(root, item.href)
      } catch (err) {
        unresolved.push(`${item.href} (${err.message})`)
        continue
      }
      if (!endpoints || endpoints.length === 0) continue
      if (endpoints.every((e) => routes[e] !== 'member') && !item.ownerOnly)
        known[item.href] = 'not every endpoint behind it serves a member by guard; see #6794'
      else delete known[item.href]
    }
    if (unresolved.length) {
      console.error(
        `\nseat surface: refusing to write the baseline - ${unresolved.length} nav destination(s) threw while being resolved`,
      )
      for (const href of unresolved) console.error(`  - ${href}`)
      console.error(
        '  A baseline written without them is missing rows and looks complete. Fix the resolution, then re-run --write.',
      )
      return 2
    }
    // A row survives only while its route is still member-serving, and a route nobody has read
    // gets `unreviewed`: the writer can see the guard, it cannot see how the route serves a member,
    // and guessing that is how a baseline certifies the opposite of the truth.
    const rows = {}
    for (const api of memberRoutes) rows[api] = (baseline.routeRows ?? {})[api] ?? { serves: 'unreviewed' }
    const unreviewed = memberRoutes.filter((api) => rows[api].serves === 'unreviewed')
    writeFileSync(
      join(root, BASELINE),
      JSON.stringify(
        { ...baseline, memberServingRoutes: memberRoutes, routeRows: rows, navMismatches: known },
        null,
        2,
      ) + '\n',
    )
    console.log(
      `seat surface: baseline written (${memberRoutes.length} member-serving routes, ${memberRoutes.length - unreviewed.length} with a reviewed row, ${unreviewed.length} unreviewed, ${Object.keys(known).length} known nav mismatches)`,
    )
    if (unreviewed.length)
      console.log(
        `seat surface: ${unreviewed.length} route(s) need a row before the check passes: ${unreviewed.join(', ')}`,
      )
    return 0
  }

  const withApi = items.length - Object.keys(uncovered).length
  const uncoveredEndpoints = baseline.unverifiedEndpoints ?? []
  for (const entry of uncoveredEndpoints) {
    const api = entry.split(' ')[1]
    if (api && !routes[api])
      failures.push(
        `${entry} is listed as unverified but no such route exists. Update the baseline.`,
      )
  }
  console.log(
    `seat surface: ${items.length} destinations (${withApi} with endpoints, ${Object.keys(uncovered).length} without), ` +
      `${Object.keys(routes).length} routes (${memberRoutes.length} member-serving, ${partialCount} partial, ${Object.keys(routes).length - memberRoutes.length - partialCount} owner-only)`,
  )
  const rows = baseline.routeRows ?? {}
  const byServes = SERVES.map((s) => `${Object.values(rows).filter((r) => r.serves === s).length} ${s}`).join(', ')
  console.log(`seat surface: member routes by how they serve a member - ${byServes}`)
  const pending = Object.values(rows).filter(
    (r) => r.serves === 'builtinMember' && r.case === 'pending',
  ).length
  console.log(
    `seat surface: ${pending} builtinMember row(s) whose two-member case is still pending${process.argv.includes('--strict') ? ' (--strict: each one fails)' : ' (--strict fails on them; the runner does not pass it yet)'}`,
  )
  console.log(
    `seat surface: not covered — ${Object.keys(uncovered).length} destinations with no /api/ literal, ` +
      `${uncoveredEndpoints.length} endpoints whose request shape the sweep could not form, ${partialCount} routes that serve a member some methods and not others (treated as owner-only here), and any scoping that lives inside a repository`,
  )
  if (failures.length) {
    console.error(`\nseat surface: ${failures.length} problem(s)`)
    for (const f of failures) console.error(`  - ${f}`)
    return 1
  }
  console.log('seat surface: ok')
  return 0
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main())
