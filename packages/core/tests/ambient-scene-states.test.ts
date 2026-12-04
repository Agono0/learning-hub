import { describe, expect, it } from 'vitest'
import {
  LOW_BATTERY_LINE_PERCENT,
  SCENE_RETRY_LIMIT,
  elapsedSeconds,
  lowBatteryLine,
  remainingSeconds,
  restoreScene,
  retryOffer,
} from '../src/ambient/scene-states'

const rows = [{ id: 'a' }, { id: 'b' }]

describe('a failed load offers one retry at a time (AMB-7203, AMB-8101)', () => {
  it('offers a retry until the third failure in a row, then none', () => {
    expect(SCENE_RETRY_LIMIT).toBe(3)
    expect(retryOffer(1)).toBe('retry')
    expect(retryOffer(2)).toBe('retry')
    expect(retryOffer(3)).toBe('none')
    expect(retryOffer(7)).toBe('none')
  })
})

describe('which scene opens (AMB-7201 rule 3, AMB-5802 rule 5)', () => {
  it('opens the saved scene when it is installed', () => {
    expect(restoreScene('b', rows)).toEqual({ kind: 'saved', row: rows[1] })
  })
  it('opens the first scene only when nothing was saved', () => {
    expect(restoreScene(null, rows)).toEqual({ kind: 'first', row: rows[0] })
  })
  it('never substitutes another scene for a saved one that is gone', () => {
    expect(restoreScene('gone', rows)).toEqual({ kind: 'saved-missing' })
  })
  it('reports an empty list as empty', () => {
    expect(restoreScene('a', [])).toEqual({ kind: 'empty' })
  })
})

describe('the low battery line (AMB-7700, AMB-7703)', () => {
  const req = { percent: 40, charging: false, shown: false }
  it('shows at 15 percent and not above', () => {
    expect(LOW_BATTERY_LINE_PERCENT).toBe(15)
    expect(lowBatteryLine({ ...req, percent: 16 })).toBe(false)
    expect(lowBatteryLine({ ...req, percent: 15 })).toBe(true)
  })
  it('stays shown once shown, whatever the level does next', () => {
    expect(lowBatteryLine({ percent: 90, charging: true, shown: true })).toBe(true)
    expect(lowBatteryLine({ percent: 3, charging: false, shown: true })).toBe(true)
  })
  it('says nothing on a charger or with no reading', () => {
    expect(lowBatteryLine({ percent: 10, charging: true, shown: false })).toBe(false)
    expect(lowBatteryLine({ percent: null, charging: null, shown: false })).toBe(false)
  })
})

describe('elapsed time comes from a monotonic clock (AMB-5300, AMB-5303)', () => {
  it('counts real elapsed time and ignores anything else', () => {
    expect(elapsedSeconds(0, 1000, 61_000)).toBe(60)
  })
  it('holds its value while paused and resumes from it', () => {
    expect(elapsedSeconds(30_000, null, 999_999)).toBe(30)
    expect(elapsedSeconds(30_000, 100_000, 110_000)).toBe(40)
  })
  it('never goes backwards or negative', () => {
    expect(elapsedSeconds(0, 5000, 1000)).toBe(0)
    expect(remainingSeconds(60, 75)).toBe(0)
  })
})
