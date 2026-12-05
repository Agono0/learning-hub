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
 * 2 the check itself could not run (manifest unreadable).
 *
 * Companion tests: scripts/check-render-manifest.test.mjs
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { discoverRoutes } from './ux-shots.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const DEFAULT_MANIFEST = 'docs/render-shots.json'

/** Verdicts that mean someone holds a picture of the page the row describes. */
export const SEEN_VERDICTS = new Set(['rendered', 'captured'])

/** A page file the sweep would shoot: a page.(tsx|jsx|js) anywhere under apps/web/app. */
export function isPageFile(file) {
  return /^apps\/web\/app\/(.+\/)?page\.(tsx|jsx|js)$/.test(file)
}

/**
 * The routes a changed page file belongs to, joined against the manifest.
 * Pure: every input is data, so the ratchet logic is unit-tested without git.
 *
 * @param {Array<{route: string, name: string, verdict?: string}>} rows manifest rows
 * @param {Array<{route: string, name: string, file: string}>} routeFiles live routes, repo-relative files
 * @param {string[]} changedFiles repo-relative paths changed since the manifest commit
 * @returns {Array<{file: string, route: string, name: string, verdict: string}>}
 *   one row per changed page whose verdict says the current page was never seen
 */
export function staleRoutes(rows, routeFiles, changedFiles) {
  const byFile = new Map(routeFiles.map((r) => [r.file, r]))
  const byRoute = new Map(rows.map((r) => [r.route === '/' ? '' : r.route, r]))
  const out = []
  for (const file of changedFiles.filter(isPageFile)) {
    const live = byFile.get(file)
    if (!live) {
      // Added/Modified page no live route maps to: the sweep cannot see it either.
      out.push({ file, route: '(unmapped)', name: '(unmapped)', verdict: 'no route' })
      continue
    }
    const row = byRoute.get(live.route)
    const verdict = row?.verdict ?? 'missing'
    if (!SEEN_VERDICTS.has(verdict)) {
      out.push({ file, route: live.route || '/', name: live.name, verdict })
    }
  }
  return out.sort((a, b) => (a.route < b.route ? -1 : a.route > b.route ? 1 : 0))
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
  const routeFiles = liveRouteFiles(root)

  const commit =
    base ??
    baseOf(manifestCommit(root, manifestPath), branchPoint(root), (a, b) => isAncestor(root, a, b))
  if (commit) {
    return {
      stale: staleRoutes(rows, routeFiles, changedSince(root, commit)),
      base: commit,
      mode: 'git',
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
    stale: staleRoutes(rows, routeFiles, changed),
    base: '',
    mode: 'blob-sha (no git history)',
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

function main() {
  const args = parseArgs(process.argv.slice(2))
  let result
  try {
    result = run({ manifestPath: args.manifest ?? DEFAULT_MANIFEST, base: args.base })
  } catch (error) {
    console.error(`check-render-manifest: ${error.message}`)
    return 2
  }
  const { stale, base, mode } = result
  if (args.json) {
    console.log(JSON.stringify({ mode, base, stale }, null, 2))
  } else if (stale.length === 0) {
    console.log(
      `check-render-manifest: OK - every page changed since ${base ? base.slice(0, 9) : 'the manifest was written'} has a rendered verdict (${mode})`,
    )
  }
  if (stale.length === 0) return 0
  if (!args.json) {
    console.error(
      `check-render-manifest: ${stale.length} page(s) changed since ${base || 'the manifest was written'} with no render of the current page (${mode}):`,
    )
    for (const s of stale) {
      console.error(`  ${s.route}  verdict "${s.verdict}"  ${s.file}`)
    }
    console.error(
      'Shoot the route and refresh its row: node scripts/ux-shots.mjs --only <name> (a person reads the pixels, per docs/render-verification.md).',
    )
  }
  return 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main())
