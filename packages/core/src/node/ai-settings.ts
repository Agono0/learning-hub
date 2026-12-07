/**
 * The db-backed AI settings reader, Node only.
 *
 * This is the module that may import `@learning-hub/db`, and it exists so the browser graph cannot
 * reach it: `ai/settings.ts` holds only the seam and takes its reader from a registration. A Node
 * host registers it once at startup:
 *
 *   import { createDbAISettingsStore } from '@learning-hub/core/node/ai-settings'
 *   import { setAISettingsStore } from '@learning-hub/core/ai/settings'
 *   setAISettingsStore(createDbAISettingsStore())
 *
 * Node only. Imported from Node entries and server code, never from a client component.
 *
 * The two imports below name subpaths, not the package root, and that is a memory decision measured
 * in this repo. `@learning-hub/db` resolves to `src/index.ts`, whose type graph is the whole
 * 970-file package plus drizzle-orm and back into core, so a typecheck of this one 46-line file
 * peaked at 1697 MB and was killed on the 1993 MiB box - and every partition that carried the file
 * died with it. `db/client` and `db/schema` are the two modules this reader uses: the same program
 * is 579 MB, 1733 files, and completes. The runtime module graph is identical, because the
 * package's own `exports` map serves both specifiers from `src/`.
 *
 * The two lazy imports below name subpaths for the same reason, and this paragraph is here because
 * the first version of them did not. A dynamic `import('@learning-hub/db')` is followed by TypeScript
 * and by every bundler exactly like a static one, so the package root put the whole db type graph
 * into the closure of this 60-line module: 3249 files and 20 MB of source, inherited by every AI
 * route, because `apps/web/src/lib/ai.ts` registers this store at module load. The feynman grade
 * handler's own typecheck was killed at 1756 MB because of it. With `db/client` and `db/schema` the
 * same module is 671 files / 2192 KB, `@/lib/ai` is 1127 / 7491, and that handler is 1145 / 7715.
 * A dynamic import defers loading at runtime; it does not keep a graph out of a typecheck.
 */
import type { AISettings } from '../types'

/** Reads the single user_settings row. The db package is loaded here, lazily, and only here. */
export function createDbAISettingsStore(): () => Promise<AISettings | null> {
  return async (): Promise<AISettings | null> => {
    const { db } = await import('@learning-hub/db/client')
    const { userSettings } = await import('@learning-hub/db/schema')
    const [row] = await db.select().from(userSettings).limit(1)
    if (!row) return null
    let headers: Record<string, string> | undefined
    if (row.aiHeaders) {
      try {
        const parsed: unknown = JSON.parse(row.aiHeaders)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          headers = Object.fromEntries(
            Object.entries(parsed as Record<string, unknown>).filter(
              (entry): entry is [string, string] => typeof entry[1] === 'string',
            ),
          )
        }
      } catch {
        // corrupt stored JSON → treat as unset rather than crashing every AI call
      }
    }
    return {
      provider: row.aiProvider,
      model: row.aiModel ?? '',
      baseUrl: row.aiBaseUrl ?? undefined,
      apiKey: row.aiApiKey ?? undefined,
      headers,
    }
  }
}
