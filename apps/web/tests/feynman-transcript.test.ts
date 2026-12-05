import { describe, expect, it } from 'vitest'
import { buildFeynmanTranscript } from '../src/server/handlers/ai/feynman/grade/transcript'

describe('APT-501 teach-back transcript', () => {
  it('labels learner and questioner turns', () => {
    const t = buildFeynmanTranscript([
      { role: 'user', content: 'Heat flows from hot to cold.' },
      { role: 'assistant', content: 'Why?' },
    ])
    expect(t).toBe('Learner: Heat flows from hot to cold.\nStudent-questioner: Why?')
  })

  it('keeps the end of a long session, not the start', () => {
    const messages = [
      { role: 'user', content: 'FIRST'.padEnd(200, 'a') },
      { role: 'user', content: 'LAST'.padEnd(50, 'b') },
    ]
    const t = buildFeynmanTranscript(messages, 100)
    expect(t).toHaveLength(100)
    expect(t.endsWith('b'.repeat(46))).toBe(true)
    expect(t).not.toContain('FIRST')
  })

  it('returns an empty string when nothing was said', () => {
    expect(buildFeynmanTranscript([])).toBe('')
    expect(buildFeynmanTranscript([{ role: 'user', content: '   ' }])).toBe('')
  })
})
