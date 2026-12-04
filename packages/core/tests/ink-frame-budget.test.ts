import { describe, expect, it } from 'vitest'
import type { InkPoint } from '../src/ink/index'
import {
  DOWNGRADE_WINDOW_FRAMES,
  FRAME_BUDGET_MS,
  RECOVERY_FRAMES,
  REFINEMENT_LADDER,
  addSample,
  beginStroke,
  endStroke,
  initialFrameBudget,
  mayPersist,
  observeFrame,
  resetForPage,
} from '../src/ink/frame-budget'

/** A pen that draws a straight line of `n` samples, in page units, one per millisecond. */
function line(n: number, source: 'pen' | 'finger' = 'pen') {
  let capture = beginStroke(source)
  for (let i = 0; i < n; i++) {
    capture = addSample(capture, { x: i, y: i % 2 === 0 ? 0 : 0.05, p: 0.5, t: i } as InkPoint)
  }
  return capture
}

/** Feed `count` frames of `ms` each, and report the states the ladder passed through. */
function run(state = initialFrameBudget(), count = 0, ms = 0) {
  let next = state
  const changes: ('down' | 'up')[] = []
  for (let i = 0; i < count; i++) {
    const reading = observeFrame(next, ms)
    next = reading.state
    if (reading.changed) changes.push(reading.changed)
  }
  return { state: next, changes }
}

describe('IRQ-001 frame budget', () => {
  it('counts a frame over the budget as dropped and one at the budget as not', () => {
    const at = observeFrame(initialFrameBudget(), FRAME_BUDGET_MS)
    expect(at.dropped).toBe(false)
    const over = observeFrame(initialFrameBudget(), FRAME_BUDGET_MS + 0.5)
    expect(over.dropped).toBe(true)
    expect(over.state.droppedFrames).toBe(1)
    expect(over.state.frames).toBe(1)
  })

  it('rule 5: a dropped frame is a counter, not a state anyone sees', () => {
    const { state } = run(initialFrameBudget(), 30, FRAME_BUDGET_MS * 4)
    expect(state.droppedFrames).toBe(30)
    expect(Object.keys(state).sort()).toEqual(
      [
        'cleanRun',
        'droppedFrames',
        'droppedSamples',
        'frames',
        'level',
        'windowDropped',
        'windowFrames',
      ].sort(),
    )
  })

  it('rule 6: one slow frame changes nothing', () => {
    const { state, changes } = run(initialFrameBudget(), 1, 400)
    expect(state.level).toBe('full')
    expect(changes).toEqual([])
  })

  it('rule 6: a sustained run of dropped frames steps down one level per window', () => {
    const first = run(initialFrameBudget(), DOWNGRADE_WINDOW_FRAMES, 40)
    expect(first.state.level).toBe('light')
    expect(first.changes).toEqual(['down'])
    const second = run(first.state, DOWNGRADE_WINDOW_FRAMES, 40)
    expect(second.state.level).toBe('off')
    expect(second.state.droppedSamples).toBe(0)
  })

  it('rule 6: samples are dropped only at the bottom of the ladder, and counted as samples', () => {
    const atOff = run(initialFrameBudget('off'), DOWNGRADE_WINDOW_FRAMES, 40)
    expect(atOff.state.level).toBe('off')
    expect(atOff.state.droppedSamples).toBeGreaterThan(0)
    // A level that still has refinement to give never spends a sample.
    const atFull = run(initialFrameBudget(), DOWNGRADE_WINDOW_FRAMES, 40)
    expect(atFull.state.droppedSamples).toBe(0)
    expect(atFull.state.level).toBe('light')
  })

  it('BTH-003 rule 5: recovery is gradual and returns the full level', () => {
    const slow = run(initialFrameBudget('off'), DOWNGRADE_WINDOW_FRAMES, 40).state
    const recovered = run(slow, RECOVERY_FRAMES, FRAME_BUDGET_MS)
    expect(recovered.state.level).toBe('light')
    expect(recovered.changes).toEqual(['up'])
    const fully = run(recovered.state, RECOVERY_FRAMES, FRAME_BUDGET_MS)
    expect(fully.state.level).toBe('full')
    // Never past full.
    const past = run(fully.state, RECOVERY_FRAMES * 3, FRAME_BUDGET_MS)
    expect(past.state.level).toBe('full')
    expect(past.changes).toEqual([])
  })

  it('rule 5: the count is per page, and a page turn keeps the level it earned', () => {
    const { state } = run(initialFrameBudget(), DOWNGRADE_WINDOW_FRAMES, 40)
    const nextPage = resetForPage(state)
    expect(nextPage.level).toBe('light')
    expect(nextPage.frames).toBe(0)
    expect(nextPage.droppedFrames).toBe(0)
    expect(nextPage.droppedSamples).toBe(0)
  })

  it('ignores a frame time that is not a duration', () => {
    const start = initialFrameBudget()
    for (const bad of [Number.NaN, -1, Infinity]) {
      const reading = observeFrame(start, bad)
      expect(reading.dropped).toBe(false)
      expect(reading.state).toBe(start)
    }
  })

  it('rules 1 and 4: a stroke is drawn from raw points and writes nothing while it is open', () => {
    let capture = beginStroke('pen')
    capture = addSample(capture, { x: 1, y: 1, p: 0.5, t: 0 })
    capture = addSample(capture, { x: 2, y: 1, p: 0.5, t: 1 })
    expect(capture.points.map((p) => p.x)).toEqual([1, 2])
    expect(mayPersist(capture)).toBe(false)
    const ended = endStroke(capture, 'full')
    expect(mayPersist(ended.capture)).toBe(true)
    expect(ended.capture.points).toHaveLength(2)
  })

  it('rule 7: a pen stroke and a finger stroke take the same path', () => {
    const pen = endStroke(line(60, 'pen'), 'full')
    const finger = endStroke(line(60, 'finger'), 'full')
    expect(pen.capture.points).toEqual(finger.capture.points)
    expect(pen.refined).toEqual(finger.refined)
    expect(pen.capture.source).toBe('pen')
    expect(finger.capture.source).toBe('finger')
  })

  it('rule 2: refinement happens once, at the end, and keeps the ends of the stroke', () => {
    const capture = line(80)
    const ended = endStroke(capture, 'full')
    expect(ended.refined).not.toBeNull()
    const refined = ended.refined!
    expect(refined.length).toBeLessThan(capture.points.length)
    expect(refined[0]).toEqual(capture.points[0])
    expect(refined[refined.length - 1]).toEqual(capture.points[capture.points.length - 1])
    // Every refined point is one the pen reported: the pass drops points, it does not invent them.
    for (const point of refined) expect(capture.points).toContainEqual(point)
    // The captured points are untouched by the pass.
    expect(capture.points).toHaveLength(80)
  })

  it('rule 2: off keeps the raw points and returns no new shape', () => {
    const capture = line(80)
    const ended = endStroke(capture, 'off')
    expect(ended.refined).toBeNull()
    expect(ended.capture.points).toEqual(capture.points)
  })

  it('a stroke of two points has nothing to refine', () => {
    expect(endStroke(line(2), 'full').refined).toBeNull()
  })

  it('the ladder is ordered refinement first, samples last', () => {
    expect([...REFINEMENT_LADDER]).toEqual(['full', 'light', 'off'])
  })
})
