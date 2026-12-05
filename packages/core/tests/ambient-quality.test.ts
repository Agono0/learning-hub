import { describe, expect, it } from 'vitest'
import {
  BATTERY_POSTER_PERCENT,
  BATTERY_SAVER_PERCENT,
  QUALITY_EVENT_PINNED,
  QUALITY_EVENT_REDUCED,
  SAVER_FRAME_CAP,
  batteryPersistence,
  pinActive,
  qualityPlan,
} from '../src/ambient/quality'
import type { QualityRequest } from '../src/ambient/quality'

const full: QualityRequest = {
  batteryPercent: 80,
  hidden: false,
  thermalPressure: 'nominal',
  reducedMotion: false,
  pinned: false,
}

describe('battery, thermal and background quality (AMB-601)', () => {
  it('runs at full quality with a healthy battery', () => {
    const plan = qualityPlan(full)
    expect(plan.level).toBe('full')
    expect(plan.particles).toBe(true)
    expect(plan.frameCap).toBeNull()
    expect(plan.renderLoop).toBe(true)
    expect(plan.events).toEqual([])
  })

  it('caps animation below 20 percent and shows the poster below 10', () => {
    expect(BATTERY_SAVER_PERCENT).toBe(20)
    expect(BATTERY_POSTER_PERCENT).toBe(10)
    const saver = qualityPlan({ ...full, batteryPercent: 19 })
    expect(saver.level).toBe('saver')
    expect(saver.particles).toBe(false)
    expect(saver.frameCap).toBe(SAVER_FRAME_CAP)
    expect(saver.reason).toBe('battery')
    expect(saver.events).toContain(QUALITY_EVENT_REDUCED)
    const poster = qualityPlan({ ...full, batteryPercent: 9 })
    expect(poster.level).toBe('poster')
    expect(poster.renderLoop).toBe(false)
    expect(poster.frameCap).toBe(0)
  })

  it('treats thermal pressure like battery saver', () => {
    const plan = qualityPlan({ ...full, thermalPressure: 'serious' })
    expect(plan.level).toBe('saver')
    expect(plan.reason).toBe('thermal')
    expect(qualityPlan({ ...full, thermalPressure: 'fair' }).level).toBe('full')
  })

  it('never claims a battery level it cannot read', () => {
    const unknown = qualityPlan({ ...full, batteryPercent: null })
    expect(unknown.level).toBe('full')
    expect(unknown.reason).toBeNull()
    const heuristic = qualityPlan({ ...full, batteryPercent: null, reducedMotion: true })
    expect(heuristic.reason).toBe('heuristic')
    expect(heuristic.level).toBe('saver')
  })

  it('stops the render loop when the tab is hidden', () => {
    const plan = qualityPlan({ ...full, hidden: true })
    expect(plan.renderLoop).toBe(false)
    expect(plan.level).toBe('full')
    expect(plan.reason).toBe('hidden')
  })

  it('holds full quality while pinned, and the pin expires with the session', () => {
    const pinned = qualityPlan({ ...full, batteryPercent: 5, pinned: true })
    expect(pinned.level).toBe('full')
    expect(pinned.events).toContain(QUALITY_EVENT_PINNED)
    expect(pinActive('session-1', 'session-1')).toBe(true)
    expect(pinActive('session-1', 'session-2')).toBe(false)
    expect(pinActive(null, 'session-2')).toBe(false)
  })

  it('never stores or sends the battery level', () => {
    expect(batteryPersistence()).toEqual({ stored: false, transmitted: false })
  })
})
