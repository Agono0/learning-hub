/**
 * Server-side AI accessor for the web app.
 *
 * THE REGISTRATION STEP: importing '@learning-hub/ai-adapters' registers the
 * five built-in providers (anthropic, openai, openai-compatible, ollama,
 * custom-endpoint) into @learning-hub/core's provider registry as a side
 * effect. Every AI route goes through this module, so providers are always
 * registered before use. core itself never imports the adapters — with no
 * provider configured ('none', the default) every surface shows its manual
 * mode instead (see docs/ai-providers.md).
 */
import '@learning-hub/ai-adapters'
import {
  getActiveAIClientFromDb,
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

export { getActiveAIClientFromDb, getAISettingsFromDb }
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
