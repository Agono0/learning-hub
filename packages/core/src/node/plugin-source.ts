/**
 * The Node filesystem {@link PluginSourceStorage}, Node only.
 *
 * Every `node:` import the plugin loader needs lives here, so the browser graph cannot reach it:
 * `plugin-loader.ts` holds the seam and takes its storage from a registration. A Node host registers
 * it once at startup, synchronously:
 *
 *   import { createNodeSourceStorage } from '@learning-hub/core/node/plugin-source'
 *   import { setPluginSourceStorage } from '@learning-hub/core'
 *   setPluginSourceStorage(createNodeSourceStorage())
 *
 * The `node:` imports are still lazy and still fail with a clear message off Node; what changed is
 * that they are no longer reachable from the core barrel, because a lazy `import()` is not a
 * boundary — both bundlers resolve it at bundle time.
 *
 * Node only. Imported from Node entries and server code, never from a client component.
 */
import type { PluginSource, PluginSourceStorage } from '../plugin-loader'

const PLUGIN_ENTRY_FILES = ['index.ts', 'index.js', 'index.mjs'] as const

type NodeModules = {
  fs: typeof import('node:fs')
  path: typeof import('node:path')
  url: typeof import('node:url')
}

/** One shared load; a failure is deterministic and reported with the plugins prefix. */
async function loadNodeModules(): Promise<NodeModules> {
  try {
    const [fs, path, url] = await Promise.all([
      import('node:fs'),
      import('node:path'),
      import('node:url'),
    ])
    return { fs, path, url }
  } catch (err) {
    throw new Error(
      '[plugins] directory scanning requires a Node runtime (node:fs is unavailable here) — ' +
        'use registerBundledPlugin() or pass { storage } to loadPlugins()',
      { cause: err },
    )
  }
}

/** The Node default {@link PluginSourceStorage}. Construct it anywhere; it touches Node on first scan. */
export function createNodeSourceStorage(): PluginSourceStorage {
  let modules: Promise<NodeModules> | null = null
  const nodeModules = (): Promise<NodeModules> => (modules ??= loadNodeModules())

  /** First existing entry file of a plugin directory, or null when none. */
  function findEntryFile(
    dir: string,
    path: NodeModules['path'],
    fs: NodeModules['fs'],
  ): string | null {
    for (const file of PLUGIN_ENTRY_FILES) {
      const candidate = path.resolve(dir, file)
      if (fs.existsSync(candidate)) return candidate
    }
    return null
  }

  return {
    async list(dirs: string[]): Promise<PluginSource[]> {
      const { fs, path } = await nodeModules()
      const sources: PluginSource[] = []
      for (const rawDir of dirs) {
        const dir = path.resolve(process.cwd(), rawDir)
        if (!fs.existsSync(dir)) {
          console.warn(
            `[plugins] directory "${rawDir}" (resolved ${dir}) does not exist — no plugins loaded from it`,
          )
          continue
        }

        // The directory itself may be a single plugin…
        const entry = findEntryFile(dir, path, fs)
        if (entry) sources.push({ id: entry })

        // …and/or a group directory of plugin subdirectories (one level deep).
        const children = fs.readdirSync(dir, { withFileTypes: true })
        for (const child of children) {
          if (!child.isDirectory()) continue
          const subEntry = findEntryFile(path.resolve(dir, child.name), path, fs)
          if (subEntry) sources.push({ id: subEntry })
        }
      }
      return sources
    },

    async read(source: PluginSource): Promise<unknown> {
      const { url } = await nodeModules()
      // Fully dynamic specifier (file URL) — never statically analyzable, so
      // no bundler can rewrite it; the host runtime (tsx/Node) executes it natively.
      return import(
        /* @vite-ignore */ /* turbopackIgnore: true */ /* webpackIgnore: true */ url.pathToFileURL(
          source.id,
        ).href
      )
    },
  }
}
