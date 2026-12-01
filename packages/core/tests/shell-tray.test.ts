import { describe, expect, it } from 'vitest'
import {
  MINI_WINDOW_MIN,
  TRAY_TASK_TITLE_MAX,
  TRAY_UPDATE_MIN_MS,
  closingMiniWindowEndsSession,
  formatRemaining,
  miniWindowSize,
  quitNeedsConfirm,
  shouldUpdateTray,
  timerOwnership,
  trayModel,
  trayTaskTitle,
} from '../src/shell/tray'

describe('desktop tray and mini window (AMB-1000)', () => {
  it('shows the remaining time in the locale digits', () => {
    expect(formatRemaining(65_000, 'en-GB')).toBe('01:05')
    expect(formatRemaining(3_725_000, 'en-GB')).toBe('1:02:05')
    expect(formatRemaining(-5_000, 'en-GB')).toBe('00:00')
    expect(/[\u0660-\u0669]/.test(formatRemaining(65_000, 'ar-EG'))).toBe(true)
    expect(/[0-9]/.test(formatRemaining(65_000, 'ar-EG'))).toBe(false)
  })

  it('cuts the task title to 24 characters', () => {
    expect(TRAY_TASK_TITLE_MAX).toBe(24)
    expect(trayTaskTitle('Read chapter four')).toBe('Read chapter four')
    const long = trayTaskTitle('Read the fourth chapter and write a summary')
    expect(long).not.toBeNull()
    expect(Array.from(long as string).length).toBeLessThanOrEqual(TRAY_TASK_TITLE_MAX + 1)
    expect((long as string).endsWith('…')).toBe(true)
    expect(trayTaskTitle('   ')).toBeNull()
    expect(trayTaskTitle(null)).toBeNull()
  })

  it('offers pause or resume and never badges a running session', () => {
    const running = trayModel({
      remainingMs: 60_000,
      taskTitle: 'Read',
      paused: false,
      finishedUnacknowledged: false,
      locale: 'en-GB',
    })
    expect(running.actions).toEqual(['pause', 'open'])
    expect(running.badge).toBe(false)
    const paused = trayModel({
      remainingMs: 60_000,
      taskTitle: 'Read',
      paused: true,
      finishedUnacknowledged: false,
      locale: 'en-GB',
    })
    expect(paused.actions).toEqual(['resume', 'open'])
    const finished = trayModel({
      remainingMs: 0,
      taskTitle: null,
      paused: false,
      finishedUnacknowledged: true,
      locale: 'en-GB',
    })
    expect(finished.badge).toBe(true)
  })

  it('updates the label at most once a second', () => {
    expect(TRAY_UPDATE_MIN_MS).toBe(1_000)
    expect(shouldUpdateTray(1_000, 1_500)).toBe(false)
    expect(shouldUpdateTray(1_000, 2_000)).toBe(true)
  })

  it('keeps the mini window at its minimum and its own size', () => {
    expect(MINI_WINDOW_MIN).toEqual({ width: 240, height: 120 })
    expect(miniWindowSize(null)).toEqual({ width: 240, height: 120 })
    expect(miniWindowSize({ width: 400, height: 300 })).toEqual({ width: 400, height: 300 })
    expect(miniWindowSize({ width: 100, height: 50 })).toEqual({ width: 240, height: 120 })
  })

  it('never ends a session by closing a window and asks once on quit', () => {
    expect(closingMiniWindowEndsSession()).toBe(false)
    expect(quitNeedsConfirm(true)).toBe(true)
    expect(quitNeedsConfirm(false)).toBe(false)
  })

  it('gives one window the timer and the rest a mirror', () => {
    expect(timerOwnership([])).toEqual({ owner: null, mirrors: [] })
    expect(timerOwnership(['main', 'mini', 'tray'])).toEqual({
      owner: 'main',
      mirrors: ['mini', 'tray'],
    })
  })
})
