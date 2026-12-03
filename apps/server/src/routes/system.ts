/**
 * Learning HUB headless server — SYSTEM routes. Split from the former routes.ts
 * monolith (TD-11): same handlers, same zod validation, same Route[] table
 * pattern; composition lives in ./index.ts.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { getRawDb } from '@learning-hub/db'
import { listPlugins } from '@learning-hub/core'
import {
  livenessPayload,
  readinessHttpStatus,
  resolveBuildInfo,
  runReadiness,
} from '@learning-hub/core/health'
import { sendJson } from '../http'
import type { Route } from './shared'

/**
 * GET /health — liveness only. The version comes from the build (REL-2608) and
 * the body carries no path or environment value (REL-2612): a filesystem path
 * names a person's home directory.
 */
async function health(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  // `ok: true` stays: monitors and the guard suite read it, and the build identity rides beside it.
  sendJson(res, 200, {
    ok: true,
    ...livenessPayload(resolveBuildInfo(process.env), process.uptime()),
  })
}

/**
 * GET /ready — readiness, which is a different question from liveness
 * (REL-2610). The database check is required: a server that cannot read its
 * database is alive and cannot do its job. Plugins are optional, so a plugin
 * that failed to load degrades the answer instead of blocking traffic.
 */
async function ready(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const payload = await runReadiness(
    [
      {
        name: 'database',
        required: true,
        run: () => Boolean(getRawDb().prepare('SELECT 1 AS ok').get()),
      },
      { name: 'plugins', required: false, run: () => listPlugins().length > 0 },
    ],
    resolveBuildInfo(process.env),
  )
  sendJson(res, readinessHttpStatus(payload.status), payload)
}

/**
 * GET /readyz — the unauthenticated readiness probe (see guard.ts). The same checks as /ready, but the
 * body is only `{"ok":true|false}` and the status code is the answer, so it names no dependency and
 * carries no version.
 */
async function readyz(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const payload = await runReadiness(
    [
      {
        name: 'database',
        required: true,
        run: () => Boolean(getRawDb().prepare('SELECT 1 AS ok').get()),
      },
    ],
    resolveBuildInfo(process.env),
  )
  const code = readinessHttpStatus(payload.status)
  sendJson(res, code, { ok: code === 200 })
}

/** GET /healthz — unauthenticated liveness probe (see guard.ts). Exactly `{"ok":true}`, nothing else. */
async function healthz(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  sendJson(res, 200, { ok: true })
}

/** GET /decks — decks with card/due/new counts (same query as the web app). */
/** GET /plugins — names + versions of the plugins loaded at boot (core registry). */
async function plugins(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  sendJson(res, 200, {
    ok: true,
    plugins: listPlugins().map((entry) => ({
      name: entry.plugin.name,
      version: entry.plugin.version,
      description: entry.plugin.description ?? null,
      source: entry.source,
    })),
  })
}

/** POST /cognitive/generation/challenge — creates a 4-tier generation challenge. */

/** Route table for this area — concatenated in ./index.ts in the original routes.ts order. */
export const systemRoutes: Route[] = [
  {
    method: 'GET',
    path: '/health',
    summary: 'liveness: version, build, channel and uptime; no paths or environment values',
    handler: health,
  },
  {
    method: 'GET',
    path: '/ready',
    summary: 'readiness: database required, plugins optional; 503 when a required check fails',
    handler: ready,
  },
  {
    method: 'GET',
    path: '/readyz',
    summary: 'unauthenticated readiness probe, returns only {"ok":true|false}; 503 when not ready',
    handler: readyz,
  },
  {
    method: 'GET',
    path: '/healthz',
    summary: 'unauthenticated liveness probe, returns only {"ok":true}',
    handler: healthz,
  },
  {
    method: 'GET',
    path: '/plugins',
    summary: 'loaded plugin names + versions',
    handler: plugins,
  },
]
