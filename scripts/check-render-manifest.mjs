/**
 * Render-manifest gate (RV-9). Run via `npm run check:render-manifest`.
 *
 * The mechanical half of docs/render-verification.md's rule: "a page handed to
 * a merger without that line has not been rendered." The sweep
 * (scripts/ux-shots.mjs) records one row per route in docs/render-shots.json
 * with a verdict; a person or the sweep marks a route seen. This script fails
 * when a page file changed since the last commit that touched the manifest
 * and the route's verdict still says the current page was never seen.
 *
 * Verdicts that count as seen: "rendered" (a person read the pixels) and
 * "captured" (the sweep has a shot at the recorded sha). Everything else -
 * "unrun", "failed", "not rendered", or no row at all - counts as not seen.
 *
 * A changed page whose route no spec visits fails too. No run can produce the
 * picture its verdict is waiting for, so the rule above is unenforced for that
 * page, and the branch that changed it is the last place anyone can notice. The
 * one stale row that stays a count is a changed page file no live route maps
 * to: there is no route for a shot to describe, and the run says why.
 *
 * Primary signal is git: the page files in `<base>..HEAD`, where `<base>` is the later of the last
 * commit that touched `docs/render-shots.json` and this branch's point against `origin/main`. The
 * branch point is what keeps the gate about the change under review: counting from the manifest
 * commit alone made `main` red for every page changed since the manifest was last written, so a
 * branch could not tell its own unrendered page from that standing backlog. When no such commit
 * exists (shallow clone, manifest not committed yet) it falls back to comparing each row's recorded
 * page-file blob sha with the file on disk, which carries the same meaning: the verdict does not
 * describe this page.
 *
 * Usage:
 *   node scripts/check-render-manifest.mjs [--manifest PATH] [--base SHA] [--json]
 *
 * Exit codes: 0 every changed page has a seen verdict, 1 stale routes found,
 * 2 the check itself could not run (manifest unreadable, or a row carries a verdict this gate
 *   does not know - an unknown word is a data error, never a route nobody has seen).
 *
 * Companion tests: scripts/check-render-manifest.test.mjs
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { discoverRoutes } from './ux-shots.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const DEFAULT_MANIFEST = 'docs/render-shots.json'

/** Verdicts that mean someone holds a picture of the page the row describes. */
export const SEEN_VERDICTS = new Set(['rendered', 'captured'])

/**
 * Every verdict the manifest is allowed to carry. A verdict outside this set is not a route nobody
 * has seen: it is a word this gate does not understand, and silently treating it as "not seen" is
 * how a third vocabulary gets in. "seen" was in the file 37 times and meant nothing to the gate,
 * while reading to a person as though someone had looked.
 */
export const KNOWN_VERDICTS = new Set([
  ...SEEN_VERDICTS,
  'unrun',
  'failed',
  'not rendered',
  'no route',
])

/**
 * The rows whose verdict this gate does not know. Exported so the refusal can be tested without a
 * git tree: an unknown word is a data error, not a route nobody has seen.
 *
 * @param {Array<{route?: string, verdict?: string}>} rows
 */
/**
 * Reasons a row may give for having no picture. Closed on purpose: a reason outside this set is not
 * an honest absence, it is a word, and a gate that accepts any word is satisfied by writing one.
 * Each one is checkable from outside the row: `blocked` means a box could not hold a server (see
 * docs/BUILD-MEMORY-CEILING.md), `did-not-fit` means the work did not fit the run.
 */
export const EXEMPT_REASONS = new Set(['blocked', 'did-not-fit'])

/**
 * Whether a row says, in a word this gate knows, that nobody could render it. This is not a seen
 * verdict: the gate still refuses to call the page rendered, it stops demanding a picture no run
 * can produce. The count is printed on every run so an exemption is never silent.
 */
export function isExempt(row) {
  return row?.verdict === 'unrun' && EXEMPT_REASONS.has(row?.reason ?? '')
}

/** Every unrun row in the manifest and how many carry each reason, for the pass line. */
export function unrunCounts(rows) {
  const byReason = new Map()
  let unrun = 0
  for (const row of rows) {
    if (row?.verdict !== 'unrun') continue
    unrun++
    const reason = row?.reason ?? 'no reason'
    byReason.set(reason, (byReason.get(reason) ?? 0) + 1)
  }
  return { unrun, byReason }
}

export function unknownVerdicts(rows) {
  return rows.filter((row) => !KNOWN_VERDICTS.has(row?.verdict ?? 'missing'))
}

/** A page file the sweep would shoot: a page.(tsx|jsx|js) anywhere under apps/web/app. */
export function isPageFile(file) {
  return /^apps\/web\/app\/(.+\/)?page\.(tsx|jsx|js)$/.test(file)
}

/** A path with its query, hash and trailing slashes removed, so `/notes/` and `/notes?x=1` match. */
export function normalizePath(path) {
  const bare = path.split('?')[0].split('#')[0]
  return bare.length > 1 ? bare.replace(/\/+$/, '') : bare
}

/**
 * The route paths the specs can visit: every quoted or template string in them that starts with
 * `/`. Taken from the specs themselves rather than from a list beside them, so a spec that starts
 * visiting a route makes that route shootable without a second edit that can go stale.
 *
 * @param {string[]} sources the text of every spec the shots workflow runs
 * @returns {Set<string>} normalized paths
 */
export function visitedPaths(sources) {
  const out = new Set()
  for (const text of sources) {
    for (const m of text.matchAll(/'([^'\n]+)'|"([^"\n]+)"|`([^`$\n]+)`/g)) {
      const raw = m[1] ?? m[2] ?? m[3]
      if (!raw || !raw.startsWith('/')) continue
      out.add(normalizePath(raw))
    }
  }
  return out
}

/**
 * Whether a spec can shoot this route. A concrete route is shootable when a spec visits exactly
 * that path; a dynamic route (`courses/[slug]`) is shootable when some visited path fits its shape.
 *
 * @param {string} route a route from the app tree, '' for the dashboard
 * @param {Set<string>} visited normalized paths from {@link visitedPaths}
 */
export function canShoot(route, visited) {
  // Route names from the app tree carry no leading slash (`notes`, and '' for the dashboard); the
  // paths a spec visits always do, so both sides are compared with one.
  const target = normalizePath(`/${route || ''}`)
  if (!target.includes('[')) return visited.has(target)
  const shape = target
    .split('/')
    .map((segment) =>
      segment.startsWith('[') ? '[^/]+' : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    )
    .join('/')
  const re = new RegExp(`^${shape}$`)
  for (const path of visited) if (re.test(path)) return true
  return false
}

/** The text of every Playwright spec under `apps/web/tests/ui`, the specs the shots run drives. */
export function specSources(root) {
  const dir = join(root, 'apps/web/tests/ui')
  if (!existsSync(dir)) return []
  return readdirSync(dir, { recursive: true })
    .filter((f) => typeof f === 'string' && f.endsWith('.spec.ts'))
    .map((f) => {
      try {
        return readFileSync(join(dir, f), 'utf8')
      } catch {
        return ''
      }
    })
}

/**
 * The routes a changed page file belongs to, joined against the manifest.
 * Pure: every input is data, so the ratchet logic is unit-tested without git.
 *
 * @param {Array<{route: string, name: string, verdict?: string}>} rows manifest rows
 * @param {Array<{route: string, name: string, file: string}>} routeFiles live routes, repo-relative files
 * @param {string[]} changedFiles repo-relative paths changed since the manifest commit
 * @param {(route: string) => boolean} [canShootRoute] whether a spec can shoot this route; the
 *   default says yes, which is the gate as it was before a route could be unshootable
 * @returns {Array<{file: string, route: string, name: string, verdict: string, shootable: boolean, mapped: boolean}>}
 *   one row per changed page whose verdict says the current page was never seen. `shootable` false
 *   means no spec the shots workflow runs can visit the route, so no run could produce the picture
 *   the verdict is waiting for. `mapped` false means no live route maps to the file at all, so there
 *   is no route for a picture to describe.
 */
export function staleRoutes(
  rows,
  routeFiles,
  changedFiles,
  canShootRoute = () => true,
  shaOf = () => undefined,
) {
  const byFile = new Map(routeFiles.map((r) => [r.file, r]))
  const byRoute = new Map(rows.map((r) => [r.route === '/' ? '' : r.route, r]))
  const out = []
  for (const file of changedFiles.filter(isPageFile)) {
    const live = byFile.get(file)
    if (!live) {
      // Added/Modified page no live route maps to: the sweep cannot see it either.
      out.push({
        file,
        route: '(unmapped)',
        name: '(unmapped)',
        verdict: 'no route',
        shootable: false,
        mapped: false,
      })
      continue
    }
    const row = byRoute.get(live.route)
    const verdict = row?.verdict ?? 'missing'
    if (isExempt(row)) continue
    if (SEEN_VERDICTS.has(verdict)) {
      // A seen verdict describes the page it was taken of. A row that still names an older page
      // blob is claiming a picture of a page that no longer exists, which is the false claim this
      // gate is for - so it is stale, whatever the verdict says.
      const current = shaOf(file)
      if (current && row?.sha && row.sha !== current) {
        out.push({
          file,
          route: live.route || '/',
          name: live.name,
          verdict: `${verdict} (older render)`,
          shootable: canShootRoute(live.route),
          mapped: true,
        })
      }
      continue
    }
    out.push({
      file,
      route: live.route || '/',
      name: live.name,
      verdict,
      reason: row?.reason ?? '',
      shootable: canShootRoute(live.route),
      mapped: true,
    })
  }
  return out.sort((a, b) => (a.route < b.route ? -1 : a.route > b.route ? 1 : 0))
}

/**
 * How each stale row is paid for. Pure, so the split is unit-tested without a tree.
 *
 * - `blocked`: a spec visits the route, so a run could shoot it and a person could read the pixels.
 *   The verdict is waiting on work someone can do now.
 * - `unshootable`: the page changed and no spec visits its route, so no run can move that verdict.
 *   The page was never seen and nothing in the pipeline can see it: the gap the rule names.
 * - `unmapped`: a changed page file no live route maps to. There is no route for a shot to describe,
 *   so there is no picture waiting to be taken - a count, not a red.
 *
 * A row without `mapped` is read as mapped, which is the stricter side: a page nobody can shoot is
 * a red until something in the row says it has no route.
 *
 * @param {ReturnType<typeof staleRoutes>} stale
 */
export function classifyStale(stale) {
  return {
    blocked: stale.filter((s) => s.shootable),
    unshootable: stale.filter((s) => !s.shootable && s.mapped !== false),
    unmapped: stale.filter((s) => s.mapped === false),
  }
}

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  }).trim()
}

/** The last commit that touched the manifest, or '' when history cannot say. */
export function manifestCommit(root, manifestPath = DEFAULT_MANIFEST) {
  try {
    return git(['log', '-1', '--format=%H', '--', manifestPath], root)
  } catch {
    return ''
  }
}

/** Where this branch left `origin/main`, or '' when there is no such point to compare against. */
export function branchPoint(root) {
  try {
    return git(['merge-base', 'HEAD', 'origin/main'], root)
  } catch {
    return ''
  }
}

/** True when `ancestor` is an ancestor of `descendant`. */
function isAncestor(root, ancestor, descendant) {
  try {
    git(['merge-base', '--is-ancestor', ancestor, descendant], root)
    return true
  } catch {
    return false
  }
}

/**
 * Which commit the changed pages are counted from: whichever of the manifest commit and the branch
 * point is later.
 *
 * Pure, with the ancestry question passed in, so the choice is unit-tested without a repository.
 * Counting from the manifest commit alone made the gate red on `main` for every page changed since
 * the manifest was last written - 52 standing rows - so a branch could not tell its own unrendered
 * page from that backlog. Counting from the branch point on `main` is counting from `HEAD`, which
 * leaves the gate green there and judging only the pages the branch itself changed.
 */
export function baseOf(manifestSha, point, ancestor) {
  if (!manifestSha) return point
  if (!point) return manifestSha
  if (manifestSha === point) return manifestSha
  return ancestor(manifestSha, point) ? point : manifestSha
}

/** Page files added/changed in base..HEAD (deletions excluded: nothing to render). */
export function changedSince(root, base) {
  const out = git(
    [
      'diff',
      '--name-only',
      '--no-renames',
      '--diff-filter=ACMR',
      base,
      'HEAD',
      '--',
      'apps/web/app',
    ],
    root,
  )
  return out ? out.split('\n').filter(Boolean) : []
}

/** git's blob sha of a file's current bytes, without needing a repository. */
export function blobSha(path) {
  const bytes = readFileSync(path)
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
}

/** Live routes with repo-relative page files, for joining against changed paths. */
export function liveRouteFiles(root) {
  return discoverRoutes(join(root, 'apps/web/app'))
    .filter(([, , file]) => file)
    .map(([route, name, file]) => ({ route, name, file: relative(root, file) }))
}

/**
 * @returns {{stale: ReturnType<typeof staleRoutes>, base: string, mode: string}}
 */
export function run({ root = ROOT, manifestPath = DEFAULT_MANIFEST, base } = {}) {
  const manifestFile = join(root, manifestPath)
  if (!existsSync(manifestFile)) {
    throw new Error(`render manifest not found: ${manifestPath} (the sweep writes it; see RV-1)`)
  }
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
  const rows = manifest.routes ?? []
  const unknown = unknownVerdicts(rows)
  if (unknown.length > 0) {
    const named = unknown
      .slice(0, 10)
      .map((row) => `${row?.route ?? '<no route>'}="${row?.verdict ?? '<missing>'}"`)
      .join(', ')
    throw new Error(
      `${unknown.length} row(s) carry a verdict this gate does not know (${named}${unknown.length > 10 ? ', ...' : ''}). ` +
        `Known verdicts: ${[...KNOWN_VERDICTS].join(', ')}. Fix the row; do not teach the gate a new word here.`,
    )
  }
  const routeFiles = liveRouteFiles(root)
  const visited = visitedPaths(specSources(root))
  const shootable = (route) => canShoot(route, visited)

  const commit =
    base ??
    baseOf(manifestCommit(root, manifestPath), branchPoint(root), (a, b) => isAncestor(root, a, b))
  const shaOf = (file) => {
    try {
      return blobSha(join(root, file))
    } catch {
      return undefined
    }
  }
  if (commit) {
    return {
      stale: staleRoutes(rows, routeFiles, changedSince(root, commit), shootable, shaOf),
      base: commit,
      mode: 'git',
      counts: unrunCounts(rows),
    }
  }
  // No commit to diff against (shallow clone): fall back to the blob sha each
  // row recorded for its page file. A row whose page still matches its sha is
  // unchanged; a mismatch means the verdict no longer describes the page.
  const rowByRoute = new Map(rows.map((r) => [r.route === '/' ? '' : r.route, r]))
  const changed = routeFiles
    .filter(({ route, file }) => {
      const row = rowByRoute.get(route)
      if (!row) return true // no manifest row at all: never recorded
      try {
        return blobSha(join(root, file)) !== row.sha
      } catch {
        return false // file unreadable here; the git path is the precise one
      }
    })
    .map(({ file }) => file)
  return {
    stale: staleRoutes(rows, routeFiles, changed, shootable, shaOf),
    base: '',
    mode: 'blob-sha (no git history)',
    counts: unrunCounts(rows),
  }
}

function parseArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--manifest') args.manifest = argv[++i]
    else if (a === '--base') args.base = argv[++i]
    else if (a === '--json') args.json = true
    else throw new Error(`unknown argument: ${a}`)
  }
  return args
}

/**
 * How many rows say `unrun`, and under which reason. Printed on every run, pass or fail: an
 * exemption that only exists in a JSON file is an exemption nobody is watching, and a proof gate
 * that can be satisfied by writing a word will be satisfied by writing that word. The defence is
 * that the word is always on screen and always counted.
 */
export function countsLine(counts) {
  const pairs = [...counts.byReason.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([reason, n]) => `${reason}: ${n}`)
    .join(', ')
  return `${counts.unrun} unrun${pairs ? ` (${pairs})` : ''}`
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  let result
  try {
    result = run({ manifestPath: args.manifest ?? DEFAULT_MANIFEST, base: args.base })
  } catch (error) {
    console.error(`check-render-manifest: ${error.message}`)
    return 2
  }
  const { stale, base, mode, counts } = result
  const { blocked, unshootable, unmapped } = classifyStale(stale)
  if (args.json) {
    console.log(
      JSON.stringify(
        {
          mode,
          base,
          unrun: counts.unrun,
          unrunReasons: Object.fromEntries(counts.byReason),
          stale,
          blocked,
          unshootable,
          unmapped,
          uncovered: [...unshootable, ...unmapped],
        },
        null,
        2,
      ),
    )
  } else if (stale.length === 0) {
    console.log(
      `check-render-manifest: OK - every page changed since ${base ? base.slice(0, 9) : 'the manifest was written'} has a rendered verdict (${mode}); ${countsLine(counts)}`,
    )
  } else {
    console.log(`check-render-manifest: ${countsLine(counts)} (${mode})`)
  }
  // A changed page whose route no spec visits: no run can shoot it, so its verdict cannot move, and
  // the branch that changed the page is the last place anyone can see it was never looked at. That
  // is the gap the rule names, so it is a red. The fix is a spec, not a refreshed row: marking the
  // verdict without a picture is what a red here is meant to stop.
  if (!args.json && unshootable.length > 0) {
    console.error(
      `check-render-manifest: ${unshootable.length} changed page(s) have no spec that visits their route, so no run can produce the picture their verdict is waiting for (${mode}):`,
    )
    for (const s of unshootable) {
      console.error(`  ${s.route}  verdict "${s.verdict}"  ${s.file}`)
    }
    console.error(
      'Add a spec under apps/web/tests/ui that visits the route - this gate reads the visited paths from the specs themselves - then shoot it: node scripts/ux-shots.mjs --only <name> (a person reads the pixels, per docs/render-verification.md).',
    )
  }
  // A changed page file no live route maps to stays a count, and the reason is in the row: there is
  // no route. Either the router never serves the file (a `_`-prefixed folder, which the sweep skips
  // for the same reason) or another page file already owns its route, and that route's row carries
  // the verdict. A red here would demand a picture of a page that does not exist.
  if (!args.json && unmapped.length > 0) {
    console.log(
      `check-render-manifest: ${unmapped.length} changed page file(s) map to no live route, so there is no route for a shot to describe (${mode}):`,
    )
    for (const s of unmapped) console.log(`  ${s.file}`)
    console.log(
      'Not a red: a page file the route walk does not reach is one the router does not serve, or one whose route another page file already owns. Nothing is waiting to be shot.',
    )
  }
  const summary = process.env.GITHUB_STEP_SUMMARY
  if (summary && (unshootable.length > 0 || unmapped.length > 0)) {
    const lines = [
      '',
      `### Render manifest: ${unshootable.length} changed page(s) with no spec, ${unmapped.length} with no route`,
      '',
      ...unshootable.map((s) => `- \`${s.route}\` (no spec visits it) - ${s.file}`),
      ...unmapped.map((s) => `- no route - ${s.file}`),
      '',
    ]
    appendFileSync(summary, lines.join('\n'))
  }
  if (blocked.length === 0 && unshootable.length === 0) return 0
  if (!args.json && blocked.length > 0) {
    console.error(
      `check-render-manifest: ${blocked.length} page(s) changed since ${base || 'the manifest was written'} with no render of the current page (${mode}):`,
    )
    for (const s of blocked) {
      console.error(`  ${s.route}  verdict "${s.verdict}"  ${s.file}`)
    }
    console.error(
      'Shoot the route and refresh its row: node scripts/ux-shots.mjs --only <name> (a person reads the pixels, per docs/render-verification.md).',
    )
  }
  return 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main())
