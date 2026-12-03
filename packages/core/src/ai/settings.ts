/**
 * Learning HUB — DB-backed AI settings (server contexts only).
 *
 * The reader is registered, not imported: this module used to reach `@learning-hub/db` with two
 * dynamic imports, and a dynamic import is not a boundary (both bundlers resolve `import()` at
 * bundle time), so a client component importing two formatters from the barrel dragged this file,
 * the db barrel and `node:fs` into the browser bundle. The db-backed reader now lives in the Node
 * entry (`@learning-hub/core/node/ai-settings`) and registers itself here, the way the pinned fetch
 * registers through `setPinnedFetch`.
 *
 * Fails closed: with no store registered, `getAISettingsFromDb` throws instead of silently reporting
 * "unconfigured", because a silent 'none' would turn a missing registration into AI calls that look
 * like an empty settings row.
 */
import type { AISettings } from '../types'
import type { AIClient } from './port'
import { getAIClient } from './registry'

/** Reads the single user_settings row. Registered by a Node host; never imported here. */
export type AISettingsStore = () => Promise<AISettings | null>

let store: AISettingsStore | null = null

/** Register the db-backed reader. The Node entry calls this; a browser graph never does. */
export function setAISettingsStore(next: AISettingsStore | null): void {
  store = next
}

/** Whether a host registered a store. Lets a caller refuse before it does work. */
export function hasAISettingsStore(): boolean {
  return store !== null
}

const UNREGISTERED =
  'AI settings: no db-backed store is registered. A Node host must call setAISettingsStore() ' +
  'from @learning-hub/core/node/ai-settings before AI settings are read.'

/** Load AI settings from the single user_settings row (server contexts only). */
export async function getAISettingsFromDb(): Promise<AISettings> {
  if (!store) throw new Error(UNREGISTERED)
  const stored = await store()
  return stored ?? { provider: 'none', model: '' }
}

/** AIClient built from the stored user_settings row; null when unconfigured ('none'). */
export async function getActiveAIClientFromDb(): Promise<AIClient | null> {
  const settings = await getAISettingsFromDb()
  return getAIClient(settings)
}
