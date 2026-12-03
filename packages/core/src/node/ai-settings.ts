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
 */
import type { AISettings } from '../types'

/** Reads the single user_settings row. The db package is loaded here, lazily, and only here. */
export function createDbAISettingsStore(): () => Promise<AISettings | null> {
  return async (): Promise<AISettings | null> => {
    const { db } = await import('@learning-hub/db')
    const { userSettings } = await import('@learning-hub/db')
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
