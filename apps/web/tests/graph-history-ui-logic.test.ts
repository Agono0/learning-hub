/**
 * Logic of the graph history UI (spec 05.23): slider day math and
 * keyboard steps (KNW-371), play constants and reduced-motion gate
 * (KNW-372).
 */
import { expect, it } from 'vitest'
import { dayCount, dayFloor, stepKey } from '@/components/graph/TimeSlider'
import { PLAY_CONTINUE_MS, PLAY_FRAME_MS, PLAY_SPEEDS } from '@/components/graph/Play'

const DAY = 24 * 60 * 60 * 1000
const JAN1 = Date.UTC(2026, 0, 1)

it('dayFloor clamps to the UTC day and dayCount spans inclusive bounds (KNW-371 rule 1)', () => {
  expect(dayFloor(JAN1 + 13 * 60 * 60 * 1000)).toBe(JAN1)
  expect(dayCount(JAN1, JAN1)).toBe(0)
  expect(dayCount(JAN1, JAN1 + 10 * DAY)).toBe(10)
})

it('keyboard steps: arrows a day, Shift a week, Page keys a month (KNW-371 rule 5)', () => {
  expect(stepKey('ArrowRight', false)).toBe(1)
  expect(stepKey('ArrowLeft', false)).toBe(-1)
  expect(stepKey('ArrowRight', true)).toBe(7)
  expect(stepKey('ArrowLeft', true)).toBe(-7)
  expect(stepKey('PageUp', false)).toBe('month')
  expect(stepKey('PageDown', false)).toBe('month')
  expect(stepKey('x', false)).toBeNull()
})

it('play speeds are 1, 2, 5 and 10 days per second with the 10 minute prompt and 30fps cap (KNW-372)', () => {
  expect(PLAY_SPEEDS).toEqual([1, 2, 5, 10])
  expect(PLAY_CONTINUE_MS).toBe(10 * 60 * 1000)
  expect(PLAY_FRAME_MS).toBeCloseTo(1000 / 30)
})
