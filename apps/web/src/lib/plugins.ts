/**
 * Plugin bootstrap for the Next.js server (SERVER-only).
 *
 * API routes call {@link ensurePluginsLoaded} once before their first event
 * emission, so plugins under `plugins/` are registered before any event can
 * fire. The load promise is cached on globalThis to survive dev hot-reloads
 * (same pattern as `lib/db.ts`) — `loadPlugins` also dedupes by plugin name,
 * so re-running it is a no-op, not a double-setup.
 */
import { setPluginSourceStorage } from '@learning-hub/core/plugin-loader'
import { loadPlugins } from '@learning-hub/core/plugin-loader'
import { createNodeSourceStorage } from '@learning-hub/core/node/plugin-source'

// This module is SERVER-only: the filesystem plugin scan is registered here, once, and a client
// graph that reaches the core barrel no longer drags node:fs/node:path/node:url with it.
setPluginSourceStorage(createNodeSourceStorage())

const g = globalThis as unknown as { __learningHubPlugins?: Promise<unknown> }

/** Load plugins from `plugins/` (cwd-relative) exactly once per server process. */
export function ensurePluginsLoaded(): Promise<unknown> {
  if (!g.__learningHubPlugins) {
    g.__learningHubPlugins = loadPlugins(['plugins']).catch((err) => {
      // loadPlugins is already per-plugin graceful; this guards the loop itself.
      console.error('[plugins] unexpected failure while loading plugins:', err)
      g.__learningHubPlugins = undefined
    })
  }
  return g.__learningHubPlugins
}
