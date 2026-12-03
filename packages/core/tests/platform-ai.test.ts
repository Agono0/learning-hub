import { describe, expect, it } from 'vitest'
import {
  AI_PROVIDER_IDS,
  AI_UNAVAILABLE_MESSAGE,
  NO_PROVIDER,
  clientInterfaceLocation,
  coreImportsAdapters,
  manualModeIsSupported,
  registrationIsSideEffect,
  requireAiStatus,
} from '../src/platform-ai'

describe('AI provider registration (PLAT-983)', () => {
  it('registers exactly the five providers in order (rule 1)', () => {
    expect(AI_PROVIDER_IDS).toEqual([
      'anthropic',
      'openai',
      'openai-compatible',
      'ollama',
      'custom-endpoint',
    ])
    expect(registrationIsSideEffect()).toBe(true)
  })

  it('treats no provider as manual mode, not an error (rule 3, acceptance 1)', () => {
    expect(NO_PROVIDER).toBe('none')
    expect(manualModeIsSupported('none')).toBe(true)
    expect(manualModeIsSupported('')).toBe(true)
    expect(manualModeIsSupported('ollama')).toBe(false)
  })

  it('fails requireAI with the settings message and a 400 (rule 4, acceptance 3)', () => {
    expect(AI_UNAVAILABLE_MESSAGE).toBe(
      'AI is not configured — pick a provider and model in Settings.',
    )
    expect(requireAiStatus()).toBe(400)
    expect(coreImportsAdapters()).toBe(false)
    expect(clientInterfaceLocation()).toBe('core')
  })
})
