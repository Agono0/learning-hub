import { describe, expect, it } from 'vitest'
import {
  WIDGET_BACKGROUND_REFRESH_MS,
  WIDGET_SIZES,
  WIDGET_SNAPSHOT_STALE_MS,
  refreshDue,
  widgetModel,
  widgetStartTarget,
} from '../src/shell/home-widget'
import type { WidgetSnapshot } from '../src/shell/home-widget'

const now = 1_800_000_000_000
const fresh: WidgetSnapshot = {
  focusMinutesToday: 75,
  streakDays: 4,
  nextBlockTitle: 'Read chapter four',
  writtenAt: now - 60_000,
}

describe('home screen widget (AMB-1001)', () => {
  it('shows minutes and streak small, and adds the next block and a start button medium', () => {
    expect(WIDGET_SIZES).toEqual(['small', 'medium'])
    const small = widgetModel(fresh, 'small', now)
    expect(small.minutes).toBe(75)
    expect(small.streak).toBe(4)
    expect(small.nextBlock).toBeNull()
    expect(small.startButton).toBe(false)
    const medium = widgetModel(fresh, 'medium', now)
    expect(medium.nextBlock).toBe('Read chapter four')
    expect(medium.startButton).toBe(true)
    expect(medium.muted).toBe(false)
    expect(medium.palette).toBe('print-safe')
  })

  it('mutes a stale snapshot and drops the streak number', () => {
    const stale = { ...fresh, writtenAt: now - WIDGET_SNAPSHOT_STALE_MS - 1 }
    const model = widgetModel(stale, 'medium', now)
    expect(model.muted).toBe(true)
    expect(model.streak).toBeNull()
    expect(model.minutes).toBeNull()
    expect(model.nextBlock).toBeNull()
    expect(widgetModel(null, 'small', now).muted).toBe(true)
  })

  it('refreshes on app open and session end, and every 15 minutes in the background', () => {
    expect(WIDGET_BACKGROUND_REFRESH_MS).toBe(900_000)
    expect(refreshDue(now, now, 'app-open')).toBe(true)
    expect(refreshDue(now, now, 'session-end')).toBe(true)
    expect(refreshDue(now - 60_000, now, 'background')).toBe(false)
    expect(refreshDue(now - WIDGET_BACKGROUND_REFRESH_MS, now, 'background')).toBe(true)
  })

  it('opens the session screen from the start button', () => {
    expect(widgetStartTarget()).toEqual({ screen: 'session', recommended: true })
  })
})
