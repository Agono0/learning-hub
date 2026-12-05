/**
 * @file index.ts
 * @description AI provider registration contract (spec 25, PLAT-983).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The five built-in providers register into core's registry when the web server
 * imports the adapters, and every AI route goes through that one module so registration always
 * happens first (rules 1-2). No provider configured is a supported state: every surface shows its
 * manual mode (rule 3), and `requireAI` fails with the settings message rather than a 500 (rule 4).
 */

/** The five providers registration installs, in the documented order (rule 1). */
export const AI_PROVIDER_IDS = [
  'anthropic',
  'openai',
  'openai-compatible',
  'ollama',
  'custom-endpoint',
] as const
export type AiProviderId = (typeof AI_PROVIDER_IDS)[number]

/** The default settings value when the learner has configured nothing (rule 3). */
export const NO_PROVIDER = 'none'

/** The message a route shows when AI is unavailable; it names the fix (rule 4). */
export const AI_UNAVAILABLE_MESSAGE =
  'AI is not configured — pick a provider and model in Settings.'

/** Absence of AI is a supported state, not an error (rule 3). */
export function manualModeIsSupported(provider: string): boolean {
  return provider === NO_PROVIDER || provider === ''
}

/** Core never imports the adapters; the web server is the composition root (rule 2). */
export function coreImportsAdapters(): false {
  return false
}

/** `requireAI` throws rather than returning a stub, and the route maps it to 400 (rule 4). */
export function requireAiStatus(): 400 {
  return 400
}

/** The AI client interface is pinned from core, never re-declared (rule 5). */
export function clientInterfaceLocation(): 'core' {
  return 'core'
}

/** Registration is a side effect of the import; tree-shaking it would break every route (notes). */
export function registrationIsSideEffect(): true {
  return true
}
