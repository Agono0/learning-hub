/** Long session prompts (spec 08 file 17, AMB-1703). */
import { describe, expect, it } from 'vitest'
import {
  MAX_PROMPTS,
  PROMPTS_ON_ABOVE_MINUTES,
  PROMPT_TEXT,
  PROMPT_VISIBLE_SECONDS,
  duePrompt,
  promptCopyHasClaim,
  promptIsModal,
  promptSound,
  promptsDefaultOn,
  turnOffPermanently,
} from '../src/focus/long/health-prompts'

describe('when a prompt is due', () => {
  it('comes at 50 and 100 minutes of continuous focus, and no more than twice', () => {
    expect(duePrompt({ shown: [], dismissed: [] }, 49, true)).toBeNull()
    expect(duePrompt({ shown: [], dismissed: [] }, 50, true)).toBe(50)
    expect(duePrompt({ shown: [50], dismissed: [] }, 100, true)).toBe(100)
    expect(duePrompt({ shown: [50, 100], dismissed: [] }, 140, true)).toBeNull()
    expect(MAX_PROMPTS).toBe(2)
  })

  it('is off below 45 minutes by default and on above it', () => {
    expect(PROMPTS_ON_ABOVE_MINUTES).toBe(45)
    expect(promptsDefaultOn(30)).toBe(false)
    expect(promptsDefaultOn(60)).toBe(true)
  })

  it('stays quiet when prompts are off or the prompt was dismissed', () => {
    expect(duePrompt({ shown: [], dismissed: [] }, 60, false)).toBeNull()
    expect(duePrompt({ shown: [], dismissed: [50] }, 60, true)).toBeNull()
  })
})

describe('how a prompt behaves', () => {
  it('is a line, not a modal, and gone in twenty seconds', () => {
    expect(promptIsModal()).toBe(false)
    expect(PROMPT_VISIBLE_SECONDS).toBe(20)
  })

  it('plays no sound of its own', () => {
    expect(promptSound()).toBeNull()
  })

  it('turns off for good in one click', () => {
    expect(turnOffPermanently()).toEqual({ promptsEnabled: false })
  })
})

describe('the copy', () => {
  it('carries no health claim and no medical advice', () => {
    expect(promptCopyHasClaim(PROMPT_TEXT)).toBe(false)
    expect(promptCopyHasClaim('Good for your posture and circulation.')).toBe(true)
  })
})
