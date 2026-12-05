/**
 * JRA-502: nothing of a journal entry leaves the device without an explicit opt-in, and
 * with it only the chosen entry's words travel.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_JOURNAL_AI_CONSENT,
  journalAiMayLeaveDevice,
  journalAiPayload,
} from '../src/journal/ai-consent'

const entry = {
  smallWins: 'finished the audit',
  gratitude: 'quiet morning',
  worryDump: 'the exam on Friday',
}

describe('consent gate', () => {
  it('starts off', () => {
    expect(DEFAULT_JOURNAL_AI_CONSENT.journalText).toBe(false)
  })

  it('sends nothing when consent is off, even with a provider configured', () => {
    expect(journalAiMayLeaveDevice({ journalText: false }, 'openai')).toBe(false)
    expect(journalAiMayLeaveDevice(null, 'openai')).toBe(false)
  })

  it('sends nothing when no provider is configured, whatever the consent says', () => {
    expect(journalAiMayLeaveDevice({ journalText: true }, 'none')).toBe(false)
  })

  it('sends only with both an opt-in and a provider', () => {
    expect(journalAiMayLeaveDevice({ journalText: true }, 'openai')).toBe(true)
  })
})

describe('payload', () => {
  it('carries the chosen entry text and nothing else', () => {
    const payload = journalAiPayload(entry)
    expect(payload).toContain('finished the audit')
    expect(payload).toContain('the exam on Friday')
    expect(payload).not.toMatch(/mood/i)
    expect(payload).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(payload).not.toMatch(/tag/i)
  })

  it('is empty when the day has no words, so the caller sends nothing', () => {
    expect(journalAiPayload({})).toBe('')
    expect(journalAiPayload({ smallWins: '   ', gratitude: null, worryDump: null })).toBe('')
  })
})
