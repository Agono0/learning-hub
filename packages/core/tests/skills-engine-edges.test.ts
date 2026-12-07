/**
 * @file skills-engine-edges.test.ts
 * @description The interpolator treats a key as text, and an unknown skill is
 * refused instead of quietly running grill-me (spec 19.55).
 */

import { describe, expect, it } from 'vitest'
import { executeSkillSimulation, interpolateSkillPrompt } from '../src/skills/skills-engine'

describe('interpolation', () => {
  it('matches a key that contains a dot as text', () => {
    const out = interpolateSkillPrompt('topic: {{a.b}}', { 'a.b': 'memory' })
    expect(out).toBe('topic: memory')
  })

  it('does not treat a key with brackets as a character class', () => {
    const out = interpolateSkillPrompt('x {{[a]}} y', { '[a]': 'VALUE' })
    expect(out).toBe('x VALUE y')
  })

  it('still replaces a plain key everywhere it appears', () => {
    const out = interpolateSkillPrompt('{{topic}} and {{topic}}', { topic: 'sleep' })
    expect(out).toBe('sleep and sleep')
  })

  it('leaves an unreferenced placeholder alone', () => {
    expect(interpolateSkillPrompt('{{missing}}', {})).toBe('{{missing}}')
  })
})

describe('unknown skill', () => {
  it('refuses a name that is not in the catalog and lists the real ones', () => {
    expect(() => executeSkillSimulation('not-a-skill', { topic: 'sleep' })).toThrow(/Unknown skill/)
    expect(() => executeSkillSimulation('not-a-skill', { topic: 'sleep' })).toThrow(/grill-me/)
  })

  it('still runs a known skill', () => {
    const result = executeSkillSimulation('grill-me', { topic: 'sleep and memory' })
    expect(result.skillName).toBe('grill-me')
  })

  it('refuses a prototype key, which is not a skill', () => {
    // `CANONICAL_SKILLS['constructor']` is Object.prototype's, so a bare index read it as a skill (#5851).
    expect(() => executeSkillSimulation('constructor', { topic: 'sleep' })).toThrow(/Unknown skill/)
  })
})
