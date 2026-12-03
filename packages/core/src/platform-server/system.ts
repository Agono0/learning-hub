/**
 * The headless server's system surface (spec PLAT-1779).
 *
 * The implementation of record is `apps/server/src/routes/system.ts`: three
 * routes that say whether the process is alive and what it is running, plus
 * `packages/db/src/paths.ts`, which decides which database file the answer
 * names. The handlers read a socket and the filesystem, so what is here is the
 * deciding part: which routes are the system surface, which of them answer
 * without a token, and how a database path is chosen when nobody said.
 */

import { HEALTH_PATH } from './entry'

/** The unauthenticated liveness probe. Answers exactly `{"ok":true}`. */
export const HEALTHZ_PATH = '/healthz'

/** Loaded plugin names and versions, from the core registry. */
export const PLUGINS_PATH = '/plugins'

/**
 * `public` routes answer before the guard runs, because a probe that needs a
 * token cannot tell a load balancer anything. `guarded` routes are behind the
 * bearer token like every other route.
 */
export type SystemAuthTier = 'public' | 'guarded'

export interface SystemRoute {
  method: 'GET'
  path: string
  auth: SystemAuthTier
}

/**
 * The system surface, in the order the area module registers it.
 *
 * `/healthz` is the only public one on purpose: it carries no version, no path
 * and no uptime, so an unauthenticated caller learns that the process is up and
 * nothing else. `/health` reports the resolved database path, which is why it
 * sits behind the token.
 */
export const SYSTEM_ROUTES: readonly SystemRoute[] = [
  { method: 'GET', path: HEALTH_PATH, auth: 'guarded' },
  { method: 'GET', path: HEALTHZ_PATH, auth: 'public' },
  { method: 'GET', path: PLUGINS_PATH, auth: 'guarded' },
]

/** Whether a method and path are part of the system surface. */
export function isSystemRoute(method: string, path: string): boolean {
  return SYSTEM_ROUTES.some((route) => route.method === method && route.path === path)
}

/** The routes the guard must let through without a token. */
export function publicSystemRoutes(): SystemRoute[] {
  return SYSTEM_ROUTES.filter((route) => route.auth === 'public')
}

/** Environment variable that names the database file outright. */
export const DB_PATH_ENV = 'LEARNING_HUB_DB'

/**
 * How many directories up from the working directory the search for the
 * workspace root may walk. Ten is the implementation's own bound: a deep
 * checkout still finds the root, and a runaway walk cannot leave the machine's
 * filesystem.
 */
export const DB_SEARCH_DEPTH = 10

/** The file a workspace root's data directory holds. */
export function workspaceDbPath(root: string): string {
  return `${root.replace(/\/+$/, '')}/data/learning-hub.db`
}

/**
 * Whether a `package.json` marks a workspace root.
 *
 * The implementation is a substring test for `"workspaces"`, not a parse, so a
 * file that merely mentions the key in a description would match. That is
 * recorded here rather than improved on: this module describes what the code
 * decides, and a stricter rule here would make the model disagree with the
 * shipped behaviour on exactly the input that matters.
 */
export function declaresWorkspaces(packageJson: string): boolean {
  return packageJson.includes('"workspaces"')
}

export interface DbPathInput {
  /** An explicit path, passed by a caller that already knows. */
  explicit?: string
  env: Record<string, string | undefined>
  /** The process's working directory. */
  cwd: string
  /** The nearest ancestor that declares workspaces, or null when none does. */
  workspaceRoot: string | null
}

/**
 * Which database file the process opens, in precedence order: the explicit
 * argument, then the environment, then the workspace root's `data` directory,
 * then the working directory's. The last two are the same file in a normal
 * checkout; they differ when the process runs from a subdirectory with no
 * workspace root above it.
 */
export function resolveDbPathDecision(input: DbPathInput): string {
  if (input.explicit) return input.explicit
  const fromEnv = input.env[DB_PATH_ENV]
  if (fromEnv) return fromEnv
  if (input.workspaceRoot) return workspaceDbPath(input.workspaceRoot)
  return workspaceDbPath(input.cwd)
}
