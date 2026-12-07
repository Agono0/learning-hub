/**
 * The AI adapters register on first use, not on import (#6455).
 *
 * The registration is a side effect of importing '@learning-hub/ai-adapters'. It used to sit at the
 * top of `lib/ai.ts`, which put five provider SDKs (241 files, 3.7 MB) into the static closure of
 * every route that touches the module, including the ones that only ask whether AI is configured. It
 * is a dynamic import inside `ensureAIAdapters` now, and the whole risk of that change is ordering:
 * a settings read that names a provider before the registry has it throws "is not registered" for a
 * provider the person did configure.
 *
 * So these tests pin both halves. The first fails if someone puts the static import back. The third
 * fails if a client is ever built before the registration - the configured provider in it is one the
 * registry only learns about from the adapters, so a read that came first would throw.
 *
 * Every test reads the registry through a freshly imported core module: `vi.resetModules()` gives
 * `@/lib/ai` its own instance of `@learning-hub/core/ai`, and a statically imported `listAIProviders`
 * would be looking at the previous instance's Map.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

async function freshModules() {
  vi.resetModules()
  const core = await import('@learning-hub/core/ai')
  const lib = await import('@/lib/ai')
  return { core, lib }
}

afterEach(() => {
  vi.resetModules()
})

describe('the AI adapters are imported on first use', () => {
  it('does not register a provider just because the module was imported', async () => {
    const { core } = await freshModules()
    // 'none' is core's own provider and always available. Anything else here means the adapters were
    // imported at module load again, and every route that touches '@/lib/ai' is paying for five SDKs.
    expect(core.listAIProviders()).toEqual(['none'])
  })

  it('registers the built-in providers when the adapters are asked for', async () => {
    const { core, lib } = await freshModules()
    expect(core.listAIProviders()).toEqual(['none'])
    await lib.ensureAIAdapters()
    const names = core.listAIProviders()
    for (const provider of ['anthropic', 'openai', 'google', 'openai-compatible', 'ollama']) {
      expect(names).toContain(provider)
    }
  })

  it('registers them before it builds a client from the stored settings', async () => {
    const { core, lib } = await freshModules()
    // A provider the registry does not have yet: reading the client first would throw
    // 'AI provider "anthropic" is not registered' instead of returning a client.
    core.setAISettingsStore(async () => ({
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      apiKey: 'test-key-not-used',
    }))
    const client = await lib.getActiveAIClientFromDb()
    expect(client).not.toBeNull()
    expect(core.listAIProviders()).toContain('anthropic')
  })

  it('shares one import between callers instead of racing two', async () => {
    const { lib } = await freshModules()
    const [first, second] = await Promise.all([lib.ensureAIAdapters(), lib.ensureAIAdapters()])
    expect(second).toBe(first)
  })
})
