/**
 * VTB-330: the motion presets are a closed list, duration clamps to 100-800 ms, and reduced
 * motion resolves to the final state with no animation at all.
 */
import { describe, expect, it } from 'vitest'
import {
  MOTION_MAX_MS,
  MOTION_MIN_MS,
  MOTION_PRESETS,
  clampMotionDuration,
  motionClass,
  motionStyle,
  readNodeMotion,
} from '../src/template-runtime/motion'
import { parseTemplateDocument } from '../src/template-doc'

describe('motion presets (VTB-330)', () => {
  it('is a closed list and rejects anything else', () => {
    expect([...MOTION_PRESETS]).toEqual(['fadeIn', 'slideInStart', 'countUp'])
    expect(readNodeMotion({ preset: 'spin', duration: 200 })).toBeNull()
    expect(readNodeMotion({ preset: 'fadeIn' })?.preset).toBe('fadeIn')
  })

  it('clamps duration to 100-800 ms', () => {
    expect(clampMotionDuration(10)).toBe(MOTION_MIN_MS)
    expect(clampMotionDuration(5000)).toBe(MOTION_MAX_MS)
    expect(clampMotionDuration('fast')).toBe(240)
    expect(clampMotionDuration(320.4)).toBe(320)
  })

  it('reduced motion produces no animation, only the final state', () => {
    const motion = readNodeMotion({ preset: 'slideInStart', duration: 400 })
    expect(motionClass(motion, false)).toBe('lh-motion-slideInStart')
    expect(motionStyle(motion, false)).toEqual({ animationDuration: '400ms' })
    expect(motionClass(motion, true)).toBeUndefined()
    expect(motionStyle(motion, true)).toEqual({})
  })

  it('a node carries a preset and duration in the document', () => {
    const r = parseTemplateDocument({
      schema: 1,
      templateId: 't',
      title: 'T',
      pages: [{ id: 'p', title: 'P', root: 'a'.repeat(21) }],
      nodes: {
        ['a'.repeat(21)]: {
          id: 'a'.repeat(21),
          kind: 'text',
          props: { text: 'x' },
          motion: { preset: 'fadeIn', duration: 300 },
        },
      },
      breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
    })
    expect(r.ok).toBe(true)
    if (r.ok)
      expect(r.doc.nodes['a'.repeat(21)].motion).toEqual({ preset: 'fadeIn', duration: 300 })
  })

  it('refuses an out-of-range duration at parse time', () => {
    const r = parseTemplateDocument({
      schema: 1,
      templateId: 't',
      title: 'T',
      pages: [{ id: 'p', title: 'P', root: 'a'.repeat(21) }],
      nodes: {
        ['a'.repeat(21)]: {
          id: 'a'.repeat(21),
          kind: 'text',
          props: {},
          motion: { preset: 'fadeIn', duration: 2000 },
        },
      },
      breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
    })
    expect(r.ok).toBe(false)
  })
})
