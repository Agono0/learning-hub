/**
 * The app's own route table, read from the files Next actually serves (unit C6).
 *
 * `/diagnostics/platform-server` answers "which route would answer this request?" and the only
 * honest table to answer it against is the one this build serves. The hub registry holds the same
 * routes as a static import map, but a handler that imported it would import every handler through
 * it, so this reads the `app/api` tree instead: one entry per exported method per `route.ts`, the
 * path as the file path spells it, and a matcher for the segments in brackets.
 *
 * Two rules keep the answer the dispatcher's answer. Literal routes come before dynamic ones, which
 * is the order both Next and the hub worker match in, and a dynamic segment accepts exactly one
 * path segment. The table is read once and kept, because a diagnostics screen is opened far more
 * often than the route tree changes, and a rebuild restarts the process.
 *
 * In a runtime with no filesystem - the native webview - there is no tree to read, and the answer is
 * null rather than an empty table that would claim every path is a miss.
 */
import type { RouteLike, RouteMethod } from '@learning-hub/core/platform-server/routing'
import { artifactPath } from '@/server/artifact-file'

/** The methods a `route.ts` can export, in the order the table lists them. */
const METHODS: readonly RouteMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

/**
 * A method exported in place: `export const GET = withRoute(…)`, `export async function GET()`.
 *
 * Both forms are matched because both are legal Next, but neither is what this tree uses: every
 * one of the 864 `route.ts` files under `app/api` is a re-export, so on its own this pattern
 * matched nothing and the table came out empty - a probe that answered "not found" for a path
 * that is routed. A false 404 and a true one look identical on screen, which is the one thing a
 * route probe must never do.
 */
const INLINE_METHOD =
  /export\s+(?:const|async\s+function|function)\s+(GET|POST|PUT|PATCH|DELETE)\b/g

/**
 * A method re-exported from its handler: `export { GET } from '@/server/handlers/…'`.
 *
 * The specifier is read on its right-hand side, so `export { handlerGet as GET }` counts as GET and
 * `export { GET as handlerGet }` does not: the name the file exports is the one after `as`.
 */
const RE_EXPORT = /export\s*\{([^}]*)\}\s*from\s*['"][^'"]+['"]/g

export interface AppRouteTable {
  /** Literal routes first, then the dynamic ones, which is the precedence order. */
  routes: RouteLike[]
  /** How many `route.ts` files the tree holds. */
  files: number
  /** How many entries match by pattern rather than by exact path. */
  dynamic: number
}

let cached: AppRouteTable | null = null

/** Every `route.ts` under a directory, as absolute paths. */
async function walk(
  dir: string,
  found: string[],
  readdir: (
    path: string,
    options: { withFileTypes: true },
  ) => Promise<Array<{ name: string; isDirectory(): boolean; isFile(): boolean }>>,
): Promise<void> {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const next = `${dir}/${entry.name}`
    if (entry.isDirectory()) await walk(next, found, readdir)
    else if (entry.isFile() && entry.name === 'route.ts') found.push(next)
  }
}

/** The path a route file serves: `app/api/cards/[id]/route.ts` is `/api/cards/[id]`. */
function routePath(root: string, file: string): string {
  const relative = file.slice(root.length).replace(/\/route\.ts$/, '')
  return `/api${relative}`
}

/** A matcher for a path with bracketed segments, each accepting exactly one segment. */
function segmentMatcher(path: string): (url: URL) => boolean {
  const source = path
    .split('/')
    .map((segment) =>
      segment.startsWith('[') && segment.endsWith(']')
        ? '[^/]+'
        : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    )
    .join('/')
  const pattern = new RegExp(`^${source}$`)
  return (url) => pattern.test(url.pathname)
}

/**
 * The methods a route file exports, in place or through a re-export.
 *
 * `export * from` is not handled: no route file in this tree uses it, and reading it would mean
 * following the target file, which is the resolver's job and not a parser's.
 */
function exportedMethods(source: string): RouteMethod[] {
  const found = new Set<RouteMethod>()
  for (const match of source.matchAll(INLINE_METHOD)) found.add(match[1] as RouteMethod)
  for (const match of source.matchAll(RE_EXPORT)) {
    for (const specifier of (match[1] ?? '').split(',')) {
      const exported = specifier
        .trim()
        .split(/\s+as\s+/)
        .pop()
        ?.trim()
      if (exported && (METHODS as readonly string[]).includes(exported)) {
        found.add(exported as RouteMethod)
      }
    }
  }
  return METHODS.filter((method) => found.has(method))
}

/**
 * The table this build serves, or null where there is no filesystem to read it from.
 *
 * A route file that exports no recognisable method is skipped rather than assumed to be a GET: an
 * entry that claims a method the file does not export would make the probe answer for a request the
 * server would 405.
 */
export async function appRouteTable(): Promise<AppRouteTable | null> {
  if (typeof process === 'undefined' || process.versions?.node === undefined) return null
  if (cached) return cached
  const { readdir, readFile } = await import('node:fs/promises')
  const root = artifactPath('app', 'api')
  const files: string[] = []
  await walk(root, files, readdir)

  const literal: RouteLike[] = []
  const dynamic: RouteLike[] = []
  for (const file of files) {
    const path = routePath(root, file)
    let source: string
    try {
      source = await readFile(file, 'utf8')
    } catch {
      continue
    }
    const isDynamic = path.includes('[')
    for (const method of exportedMethods(source)) {
      if (isDynamic) dynamic.push({ method, match: segmentMatcher(path) })
      else literal.push({ method, path })
    }
  }

  cached = { routes: [...literal, ...dynamic], files: files.length, dynamic: dynamic.length }
  return cached
}
