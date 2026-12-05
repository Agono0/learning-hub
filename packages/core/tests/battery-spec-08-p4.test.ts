/** Spec 08 ambient focus, part 4: battery gate (battery.ts) and its pages (AMB-79, 105, 118). */
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  DEFAULT_BATTERY_UNLOCK_THRESHOLD,
  batteryStatusSchema,
  shouldAutoUnlockBattery,
  type BatteryStatus,
} from '../src/focus-lock/battery'

describe('battery gate (packages/core/src/focus-lock/battery.ts)', () => {
  it('exports a default threshold of 15 percent (battery.ts:24)', () => {
    expect(DEFAULT_BATTERY_UNLOCK_THRESHOLD).toBe(15)
  })

  it('types the parsed status as a level and a plugged-in flag', () => {
    expectTypeOf<BatteryStatus>().toEqualTypeOf<{ levelPct: number; pluggedIn: boolean }>()
  })

  it('unlocks on battery at or below the threshold (battery.ts:56)', () => {
    expect(shouldAutoUnlockBattery(15, false)).toBe(true)
    expect(shouldAutoUnlockBattery(0, false)).toBe(true)
    expect(shouldAutoUnlockBattery(16, false)).toBe(false)
  })

  it('never unlocks while plugged in (battery.ts:56)', () => {
    expect(shouldAutoUnlockBattery(5, true)).toBe(false)
    expect(shouldAutoUnlockBattery(100, true)).toBe(false)
  })

  it('treats junk readings as no unlock, so a broken sensor never ends a session (battery.ts:51-52)', () => {
    expect(shouldAutoUnlockBattery(Number.NaN, false)).toBe(false)
    expect(shouldAutoUnlockBattery(Number.POSITIVE_INFINITY, false)).toBe(false)
    expect(shouldAutoUnlockBattery(-1, false)).toBe(false)
    expect(shouldAutoUnlockBattery(101, false)).toBe(false)
    expect(shouldAutoUnlockBattery(10.5, false)).toBe(false)
  })

  it('refuses a threshold that is negative or not finite (battery.ts:53-54)', () => {
    expect(shouldAutoUnlockBattery(10, false, -1)).toBe(false)
    expect(shouldAutoUnlockBattery(10, false, Number.NaN)).toBe(false)
    expect(shouldAutoUnlockBattery(10, false, Number.POSITIVE_INFINITY)).toBe(false)
  })

  it('uses a custom threshold when one is given (battery.ts:49)', () => {
    expect(shouldAutoUnlockBattery(10, false, 5)).toBe(false)
    expect(shouldAutoUnlockBattery(5, false, 5)).toBe(true)
  })

  it('validates the reading shape (battery.ts:27-32)', () => {
    expect(batteryStatusSchema.safeParse({ levelPct: 50, pluggedIn: true }).success).toBe(true)
    expect(batteryStatusSchema.safeParse({ levelPct: 50.5, pluggedIn: true }).success).toBe(false)
    expect(batteryStatusSchema.safeParse({ levelPct: 101, pluggedIn: false }).success).toBe(false)
  })
})

// Spec pages that cite battery.ts. Not proven by a run: the pages' rules are "[ ]" or partly "[ ]", and no test drives the session.
describe('spec pages citing battery.ts (todo, not built)', () => {
  describe("44-scene-and-task-pairing.md", () => {
    it.todo("AMB-4200 [ ] Choosing a scene for a task type")
    it.todo("AMB-4201 [ ] A paired scene that is no longer installed")
    it.todo("AMB-4202 [ ] Pairings and the session record")
    it.todo("AMB-4203 [ ] Suggestions the app does not make")
    it.todo("AMB-4204 [ ] Pairing and practice features")
  })

  describe("79-low-battery.md", () => {
    it.todo("AMB-7700 [ ] A battery that is running down")
    it.todo("AMB-7701 [ ] A device that shuts down mid session")
    it.todo("AMB-7702 [ ] Starting a session on a low battery")
    it.todo("AMB-7703 [ ] A device that charges during a session")
    it.todo("AMB-7704 [ ] What a battery reading does not do")
  })

  describe("105-a-session-that-runs-very-long.md", () => {
    it.todo("AMB-10400 [ ] A session of three hours")
    it.todo("AMB-10401 [ ] A very long session and the battery")
    it.todo("AMB-10402 [ ] A long session stopped halfway")
    it.todo("AMB-10403 [ ] Two long sessions in a day")
    it.todo("AMB-10404 [ ] What a long session does not become")
  })

  describe("118-the-session-when-the-battery-is-low.md", () => {
    it.todo("AMB-11800 [ ] A session that runs while the battery is low")
    it.todo("AMB-11801 [ ] A session ended by the device shutting down")
    it.todo("AMB-11802 [ ] A scene picked to spare the battery")
    it.todo("AMB-11803 [ ] A break at a low battery")
    it.todo("AMB-11804 [ ] What a low battery never changes")
  })
})

