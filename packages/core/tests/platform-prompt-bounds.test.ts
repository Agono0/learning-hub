/**
 * PLAT-1034 — per-field prompt bounds. The caps are read out of the three route schemas, so a
 * schema change on either side fails here.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  PROMPT_FIELD_CAPS,
  everyPromptFieldHasACap,
  firstOversizeField,
} from '../src/platform-prompt-bounds'

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8')
const brainwrite = read('apps/web/src/server/handlers/ideas/brainwrite/route.ts')
const curriculum = read('apps/web/src/server/handlers/curriculum/route.ts')
const voice = read('apps/web/src/server/handlers/tutor/voice-session/route.ts')

const capOf = (surface: string, path: string) =>
  PROMPT_FIELD_CAPS.find((c) => c.surface === surface && c.path === path)?.max

describe('the caps are the shipped schema caps', () => {
  it('brainwrite: topic 500, 50 ideas, 1000 per idea', () => {
    expect(brainwrite).toContain('max(500)')
    expect(brainwrite).toContain('z.array(z.string().max(1000)).max(50)')
    expect(capOf('ideas/brainwrite', 'topic')).toBe(500)
    expect(capOf('ideas/brainwrite', 'userIdeas')).toBe(50)
    expect(capOf('ideas/brainwrite', 'userIdeas.*')).toBe(1000)
  })

  it('curriculum: topic 500, depth 100', () => {
    expect(curriculum).toContain('max(500)')
    expect(curriculum).toContain('max(100)')
    expect(capOf('curriculum', 'topic')).toBe(500)
    expect(capOf('curriculum', 'depth')).toBe(100)
  })

  it('voice session: each history turn 4000', () => {
    expect(voice).toContain('text: z.string().max(4000)')
    expect(capOf('tutor/voice-session', 'history.*.text')).toBe(4000)
  })
})

describe('an oversize field is named, not just refused (rule 2)', () => {
  it('brainwrite', () => {
    expect(firstOversizeField('ideas/brainwrite', { topic: 't'.repeat(501) })).toBe('topic')
    expect(
      firstOversizeField('ideas/brainwrite', { topic: 't', userIdeas: Array(51).fill('i') }),
    ).toBe('userIdeas')
    expect(
      firstOversizeField('ideas/brainwrite', { topic: 't', userIdeas: ['i'.repeat(1001)] }),
    ).toBe('userIdeas.0')
  })

  it('curriculum', () => {
    expect(firstOversizeField('curriculum', { topic: 't', depth: 'd'.repeat(101) })).toBe('depth')
  })

  it('voice session', () => {
    expect(
      firstOversizeField('tutor/voice-session', {
        topic: 'Topic',
        history: [{ role: 'user', text: 'x'.repeat(4001) }],
      }),
    ).toBe('history.0.text')
  })
})

describe('in-bound values pass (rule 3)', () => {
  it('accepts the boundary values on every surface', () => {
    expect(
      firstOversizeField('ideas/brainwrite', {
        topic: 't'.repeat(500),
        userIdeas: Array(50).fill('i'.repeat(1000)),
      }),
    ).toBeNull()
    expect(
      firstOversizeField('curriculum', { topic: 't'.repeat(500), depth: 'd'.repeat(100) }),
    ).toBeNull()
    expect(
      firstOversizeField('tutor/voice-session', {
        topic: 'Topic',
        history: [{ role: 'user', text: 'x'.repeat(4000) }],
      }),
    ).toBeNull()
  })
})

describe('no prompt field relies on the body cap alone (acceptance 3)', () => {
  it('every field that reaches a prompt is capped', () => {
    expect(everyPromptFieldHasACap('ideas/brainwrite', ['topic', 'userIdeas', 'userIdeas.*'])).toBe(
      true,
    )
    expect(everyPromptFieldHasACap('curriculum', ['topic', 'depth'])).toBe(true)
    expect(everyPromptFieldHasACap('tutor/voice-session', ['history.*.text'])).toBe(true)
    expect(everyPromptFieldHasACap('curriculum', ['notes'])).toBe(false)
  })
})
