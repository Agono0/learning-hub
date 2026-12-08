/**
 * Every HTTP handler module under apps/web/src/server/handlers must be reachable from the Next app:
 * some apps/web/app/api route module has to import it. A handler with a green unit test and no app
 * route answers 404 in a plain browser, and no handler-level test can see that.
 *
 * "Reachable" is by import, not by path: a handler may be served under a different prefix (the
 * calendar handler is served at /api/calendar.ics), so the check looks for the importing route
 * instead of deriving a path. A handler that is only called internally or only through the hub worker
 * (src/hub/handlers-registry.ts) is not reachable from Next and needs an entry in
 * scripts/handler-reachability-exemptions.json whose reason says why that is right. A bare name with
 * no reason fails, and so does an exemption for a handler that no longer exists or is now reachable.
 *
 * Run via `npm run check:handler-reachability`. Companion test: check-handler-reachability.test.mjs.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const HTTP =
  /^export\s+(?:async\s+)?(?:const|function)\s+(?:GET|POST|PUT|PATCH|DELETE)\b|^export\s*\{[^}]*\b(?:GET|POST|PUT|PATCH|DELETE)\b[^}]*\}/m
const MIN_REASON = 20

export function exportsHttpMethod(source) {
  return HTTP.test(source)
}

/**
 * handlers: [{ rel, source }]  rel is the folder under handlers, e.g. "databases/[id]/merge"
 * apiSources: [string]          text of every apps/web/app/api route module
 * exemptions: { [rel]: reason }
 */
export function findProblems({ handlers, apiSources, exemptions }) {
  const problems = []
  const known = new Set(handlers.map((h) => h.rel))
  const imported = (rel) =>
    apiSources.some(
      (src) => src.includes(`handlers/${rel}/route'`) || src.includes(`handlers/${rel}/route"`),
    )
  for (const h of handlers) {
    if (!exportsHttpMethod(h.source)) continue
    const exempt = Object.prototype.hasOwnProperty.call(exemptions, h.rel)
    if (imported(h.rel)) {
      if (exempt)
        problems.push({
          rel: h.rel,
          kind: 'stale-exemption',
          note: 'now reachable, remove the exemption',
        })
      continue
    }
    if (!exempt)
      problems.push({
        rel: h.rel,
        kind: 'unreachable',
        note: 'no apps/web/app/api route imports this handler',
      })
  }
  for (const [rel, reason] of Object.entries(exemptions)) {
    if (!known.has(rel)) problems.push({ rel, kind: 'stale-exemption', note: 'no such handler' })
    else if (typeof reason !== 'string' || reason.trim().length < MIN_REASON)
      problems.push({
        rel,
        kind: 'bare-exemption',
        note: `an exemption needs a reason of at least ${MIN_REASON} characters`,
      })
  }
  return problems
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name)
    if (name.isDirectory()) walk(p, out)
    else if (name.name === 'route.ts') out.push(p)
  }
  return out
}

export function loadTree(root) {
  const handlerRoot = join(root, 'apps/web/src/server/handlers')
  const handlers = walk(handlerRoot).map((file) => ({
    rel: relative(handlerRoot, file).split(sep).slice(0, -1).join('/'),
    source: readFileSync(file, 'utf8'),
  }))
  const apiSources = walk(join(root, 'apps/web/app/api')).map((f) => readFileSync(f, 'utf8'))
  const exFile = join(root, 'scripts/handler-reachability-exemptions.json')
  const exemptions = requireBaseline(exFile, 'exemptions file')
  return { handlers, apiSources, exemptions }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = findProblems(loadTree(process.cwd()))
  if (problems.length > 0) {
    for (const p of problems) console.error(`${p.kind}: ${p.rel} (${p.note})`)
    console.error(`${problems.length} handler(s) fail the reachability check`)
    process.exit(1)
  }
  console.log('every handler is reachable from an app/api route or exempt with a reason')
}

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(
      `check-handler-reachability: no ${what} at ${file} - refusing to report "no findings" against nothing`,
    )
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
