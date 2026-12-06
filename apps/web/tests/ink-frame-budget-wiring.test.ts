import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// Imported by path rather than by the workspace name: this test runs without the web app's aliases.
import {
  DOWNGRADE_WINDOW_FRAMES,
  RECOVERY_FRAMES,
  addSample,
  beginStroke,
  endStroke,
  initialFrameBudget,
  mayPersist,
  observeFrame,
  refinementLevel,
} from '../../../packages/core/src/ink/frame-budget'

const source = readFileSync(new URL('../src/ui/VectorInkPad.tsx', import.meta.url), 'utf8')

/** The body of one handler in the pad, so an assertion cannot pass on another handler's call. */
function handler(name: string): string {
  const start = source.indexOf(`const ${name} =`)
  expect(start).toBeGreaterThan(-1)
  const rest = source.slice(start)
  const end = rest.indexOf('\n  const ', 1)
  return end === -1 ? rest : rest.slice(0, end)
}

describe('IRQ-001 in the pad', () => {
  it('the pad imports the budget rather than keeping its own copy', () => {
    expect(source).toContain("from '@learning-hub/core/ink/frame-budget'")
    for (const name of [
      'observeFrame',
      'refinementLevel',
      'mayPersist',
      'endStroke',
      'beginStroke',
    ]) {
      expect(source).toContain(name)
    }
  })

  it('rule 1: a stroke starts a capture and every sample is added to it', () => {
    expect(handler('onPointerDown')).toContain('beginStroke(')
    expect(handler('onPointerMove')).toContain('observeFrame(')
    expect(handler('onPointerMove')).toContain('addSample(')
  })

  it('rules 2 and 6: the level gates the refinement that runs when the stroke ends', () => {
    const finish = handler('finish')
    expect(finish).toContain('endStroke(')
    expect(finish).toContain('refinementLevel(')
    // The fallback is the drawn points, not the reported ones: a held stroke snaps a shape for the
    // screen and stores the points the hand drew (`VectorInkPad.tsx:544-545`), so `drawn` is what
    // the level falls back to.
    expect(finish).toContain('ended?.refined ?? drawn')
  })

  it('rule 4: nothing is pushed to the parent while a stroke is open', () => {
    expect(source).toContain('mayPersist(capture.current)')
  })

  it('the sequence the pad runs steps the level down on a slow window and back on a clean one', () => {
    let state = initialFrameBudget()
    let capture = beginStroke('pen')
    for (let i = 0; i < 60; i++) capture = addSample(capture, { x: i, y: 0, p: 0.5, t: i })
    expect(mayPersist(capture)).toBe(false)

    for (let i = 0; i < DOWNGRADE_WINDOW_FRAMES; i++) state = observeFrame(state, 40).state
    expect(refinementLevel(state)).toBe('light')

    for (let i = 0; i < RECOVERY_FRAMES; i++) state = observeFrame(state, 12).state
    expect(refinementLevel(state)).toBe('full')

    // The level decides what is stored: full refines, off keeps the points the pen reported.
    const refined = endStroke(capture, 'full')
    expect(refined.refined).not.toBeNull()
    expect(refined.refined!.length).toBeLessThan(capture.points.length)
    expect(endStroke(capture, 'off').refined).toBeNull()
    expect(mayPersist(endStroke(capture, 'off').capture)).toBe(true)
  })
})
