/**
 * The headless server's system surface (spec PLAT-1779).
 *
 * The served table is `apps/server/src/routes/system.ts`: the routes that say whether the process is
 * alive, whether it can do its job and what it is running, plus `packages/db/src/paths.ts`, which
 * decides which database file the answer names. The handlers read a socket and the filesystem, so
 * what is here is the deciding part, and the table below is what the served one is built from: which
 * routes are the system surface, in what order, and which of them answer without a token.
 *
 * It said three routes for a while, while the server served five: `/ready` and `/readyz` arrived with
 * REL-2610 and this table did not move with them. That is the failure mode a copy has, and it is why
 * the server now maps this table to handlers instead of restating it.
 */

import { HEALTH_PATH } from './entry'
import { LIVENESS_PATH, READINESS_PATH } from './guard'

/** The unauthenticated liveness probe. Answers exactly `{"ok":true}`. */
export const HEALTHZ_PATH = LIVENESS_PATH

/** The guarded readiness report: each check, its timing and the build. */
export const READY_PATH = '/ready'

/** The unauthenticated readiness probe. Answers `{"ok":true|false}`, and the status is the answer. */
export const READYZ_PATH = READINESS_PATH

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
  /** One line for the served table: what the route answers. */
  summary: string
}

/**
 * The system surface, in the order the area module registers it.
 *
 * `/healthz` and `/readyz` are the only public ones on purpose: they carry no version, no path and no
 * uptime, so an unauthenticated caller learns whether the process is up and whether it can do its
 * job, and nothing else. `/health` reports the resolved database path and `/ready` reports the
 * checks, which is why both sit behind the token.
 *
 * `apps/server/src/routes/system.ts` maps each path here to its handler and throws at load when one
 * is missing, so a route added here cannot be served without an implementation, and a route served
 * cannot be missing from here.
 */
export const SYSTEM_ROUTES: readonly SystemRoute[] = [
  {
    method: 'GET',
    path: HEALTH_PATH,
    auth: 'guarded',
    summary: 'liveness: version, build, channel and uptime; no paths or environment values',
  },
  {
    method: 'GET',
    path: READY_PATH,
    auth: 'guarded',
    summary: 'readiness: database required, plugins optional; 503 when a required check fails',
  },
  {
    method: 'GET',
    path: READYZ_PATH,
    auth: 'public',
    summary: 'unauthenticated readiness probe, returns only {"ok":true|false}; 503 when not ready',
  },
  {
    method: 'GET',
    path: HEALTHZ_PATH,
    auth: 'public',
    summary: 'unauthenticated liveness probe, returns only {"ok":true}',
  },
  {
    method: 'GET',
    path: PLUGINS_PATH,
    auth: 'guarded',
    summary: 'loaded plugin names + versions',
  },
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
