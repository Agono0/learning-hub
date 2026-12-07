/**
 * Server-side AI accessor for the web app.
 *
 * THE REGISTRATION STEP, ON FIRST USE: '@learning-hub/ai-adapters' registers the built-in providers
 * (anthropic, openai, google, openai-compatible, ollama, custom-endpoint) into @learning-hub/core's
 * provider registry as a side effect of being imported. This module imports it dynamically, from
 * {@link ensureAIAdapters}, because a static import put five provider SDKs into the type-check
 * closure and the bundle of every route that touches `@/lib/ai` - including the routes that only
 * need to know whether AI is configured. The registration is still guaranteed to happen before a
 * client is built: {@link getActiveAIClientFromDb} awaits it, and {@link requireAI} goes through
 * that. `apps/web/tests/ai-adapters-lazy-registration.test.ts` fails if the import becomes static
 * again, or if a read of the registry can happen first.
 *
 * core itself never imports the adapters - with no provider configured ('none', the default) every
 * surface shows its manual mode instead (see docs/ai-providers.md).
 */
import {
  getActiveAIClientFromDb as readActiveAIClientFromDb,
  getAISettingsFromDb,
  setAISettingsStore,
  type AIClient,
} from '@learning-hub/core/ai'
import { createDbAISettingsStore } from '@learning-hub/core/node/ai-settings'
import { meteredAIClient } from '@/server/ai-metering'

/**
 * THE SETTINGS REGISTRATION STEP: core's ai/settings.ts holds no db import of its own — it takes the
 * reader from a registration (the same shape as setPinnedFetch). The db-backed reader lives in the
 * Node entry, and this server-only module registers it, so the browser graph never reaches
 * @learning-hub/db through the core barrel.
 */
setAISettingsStore(createDbAISettingsStore())

/**
 * Load the adapters once, and hand every caller the same import.
 *
 * One promise, not a boolean: two routes that reach the model at the same moment share the single
 * import instead of racing two of them. A failed import clears the promise so the next call tries
 * again rather than caching a rejection forever.
 */
let adapters: Promise<unknown> | null = null
export function ensureAIAdapters(): Promise<unknown> {
  adapters ??= import('@learning-hub/ai-adapters').catch((error: unknown) => {
    adapters = null
    throw error
  })
  return adapters
}

/**
 * The stored settings, and the client they name, with the providers registered first.
 *
 * Exported instead of re-exported from core: the registry has to be populated before the settings
 * name a provider, and a re-export would let a caller read it while the registry still held only
 * 'none' - which throws "is not registered" for a provider the person did configure.
 */
export async function getActiveAIClientFromDb(): Promise<AIClient | null> {
  await ensureAIAdapters()
  return readActiveAIClientFromDb()
}

export { getAISettingsFromDb }
/** Re-export of the pinned AI client interface from @learning-hub/core/ai. */
export type { AIClient }

/** Thrown by requireAI when no AI provider is configured in Settings. */
export class AIUnavailableError extends Error {
  constructor() {
    super('AI is not configured — pick a provider and model in Settings.')
    this.name = 'AIUnavailableError'
  }
}

/**
 * Throws AIUnavailableError when no provider is configured. Route handlers
 * should catch it and return 400 with the message so the UI can show the
 * manual alternative / "Configure AI in Settings" hint.
 */
export async function requireAI(): Promise<AIClient> {
  const client = await getActiveAIClientFromDb()
  if (!client) throw new AIUnavailableError()
  // Every route reaches the model through here, so this is where the month's request is checked
  // before the call and counted after it (USE-001 rule 7, ENT-003).
  return meteredAIClient(client)
}
