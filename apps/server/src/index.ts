/**
 * Learning HUB — headless REST server (Node 22+ native http, no web framework).
 *
 * Exposes the same brain as the web app and MCP server (packages/core +
 * packages/db) over plain JSON REST:
 *
 *   GET  /health          liveness (version from the build, no paths)
 *   GET  /ready           readiness (database required, plugins optional)
 *   GET  /readyz          readiness probe without a token, {"ok":true|false} only
 *   GET  /decks           decks with card/due/new counts
 *   GET  /cards           browse cards (?deckId=&due=1&limit=)
 *   POST /review          grade one card (executeReview)
 *   POST /review/batch    grade many cards atomically (executeBatchReview)
 *   GET  /today           due/new counts, today tallies, streak
 *   GET  /stats           retention, today tallies, 30-day forecast
 *   GET  /plugins         loaded plugin names + versions
 *
 * Config: LEARNING_HUB_PORT (default 3300), LEARNING_HUB_DB (packages/db
 * paths.ts), --host flag / LEARNING_HUB_HOST (default 127.0.0.1 — no auth, so
 * stay local), LEARNING_HUB_WEBHOOKS="event=url,…" (core event bus → HTTP POST).
 *
 * Run: npm run serve   (tsx apps/server/src/index.ts)
 */
import { createServer } from 'node:http'
import { loadPlugins, setPluginSourceStorage } from '@learning-hub/core/plugin-loader'
import { createNodeSourceStorage } from '@learning-hub/core/node/plugin-source'

// The filesystem plugin scan is a Node capability: register it here, where the host is Node.
setPluginSourceStorage(createNodeSourceStorage())
import { loadConfig } from './config'
import { exposedBindWarning } from '@learning-hub/core/platform-server/entry'
import { isLoopbackBind, readGuardConfig, withGuard } from './guard'
import { dispatch, routes } from './routes'
import { reportServerError } from './crash'
import { setupWebhooks } from './webhooks'
import { setupAutomations } from './automation-runtime'
import { fetchSender } from './delivery-sender'
import { setupDeletionRuns } from './deletion-runtime'
import { setupPagePurges } from './page-purge-runtime'

/** Boot the server: load plugins, wire webhooks, then listen. */
async function main(): Promise<void> {
  const config = loadConfig(process.argv.slice(2))

  // Importing @learning-hub/db creates the shared drizzle client and applies
  // the idempotent schema/views (LEARNING_HUB_DB is honored by paths.ts).
  const { resolveDbPath } = await import('@learning-hub/db/paths')
  console.log(`[server] db: ${resolveDbPath()}`)

  // Load plugins exactly like the other hosts do — core's loader scans the
  // repo-root plugins/ dir, isolates failures, never rejects.
  await loadPlugins(['plugins'])

  const webhooks = setupWebhooks(process.env.LEARNING_HUB_WEBHOOKS)
  // Stored webhooks, automation rules and their sweeps (lane L7). The runtime lives in packages/db
  // so the web host can run it too, and it takes the sender from the host instead of defaulting to
  // one: this host's is the address-pinned POST transport.
  const automations = setupAutomations({ send: fetchSender })
  // Scheduled account deletions (spec 22.17): hourly, and a no-op when nothing is due.
  setupDeletionRuns()
  // The page trash purge (PGS-004 rule 5): hourly, and a no-op when nothing is past its window.
  setupPagePurges()

  const guard = { ...readGuardConfig(process.env), exposed: !isLoopbackBind(config.host) }

  // The token is not optional (#7810). This host resolves no principal - every route in `routes/`
  // reads and writes without a workspace or an actor - so the shared bearer token is the only thing
  // that can say a caller is allowed here at all. `requiresToken` is `Boolean(config.token)`, so a
  // token at boot is exactly what makes every request carry one; without it the server would listen
  // and answer every request with a 401 that reads like a client bug rather than a missing setting.
  const refusal = exposedBindWarning({
    allowUnauthenticated: guard.allowUnauthenticated === true,
    hasToken: Boolean(guard.token),
  })
  if (refusal !== null) {
    console.error(refusal)
    process.exit(1)
  }

  // And it refuses a multi-seat install rather than guessing which seat it means (#7810). Nothing in
  // this host names a workspace, so on an install that holds more than one "the" workspace is not a
  // thing this surface can name, and picking one would read and write another seat's rows.
  const { listWorkspacesForAdmin } = await import('@learning-hub/db/repos/workspace-admin')
  const workspaces = listWorkspacesForAdmin()
  if (workspaces.length > 1) {
    console.error(
      `[server] refusing to start: this install holds ${workspaces.length} workspaces and this server ` +
        'resolves no principal, so it cannot say which one a request means. Use the web host, where a ' +
        'seat signs in (see docs/api-server.md).',
    )
    process.exit(1)
  }

  const server = createServer(
    withGuard((req, res) => {
      dispatch(req, res).catch((err) => {
        console.error('[server] dispatch crashed:', err)
        // The 500 is the caller's answer; the stack is the operator's. No body, no header, no
        // principal goes with it, and a collector that is down changes nothing here.
        reportServerError({
          error: err,
          route: req.url ?? '',
          method: req.method,
          component: 'dispatch',
        })
        if (!res.writableEnded) {
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ error: 'Internal error' }))
        }
      })
    }, guard),
  )

  server.on('error', (err) => {
    console.error('[server] fatal:', err)
    process.exit(1)
  })

  server.listen(config.port, config.host, () => {
    console.log(
      `[server] learning-hub REST API on http://${config.host}:${config.port} (${routes.length} routes, ${webhooks.subscribed} webhook(s), ${automations.subscribed} automation event(s))`,
    )
  })

  const shutdown = (signal: string) => {
    console.log(`\n[server] ${signal} received — closing`)
    server.close(() => process.exit(0))
    // Force-exit if open keep-alives block a clean close.
    setTimeout(() => process.exit(0), 2000).unref()
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

main().catch((err) => {
  console.error('[server] fatal:', err)
  process.exit(1)
})
