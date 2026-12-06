import { describe, expect, it } from 'vitest'
import {
  dayButtonEnabled,
  dayButtonLabel,
  pickHint,
  trayChipLabel,
  type Translate,
} from '@/components/tasks/planner-keyboard'

/** A translator stub that shows the key and its params, so the assertions name the message. */
const t: Translate = (key, params) => `${key}${params ? JSON.stringify(params) : ''}`

describe('planner board keyboard route (AXS-104 rule 4)', () => {
  it('asks for a pick first, then names the chosen task', () => {
    expect(pickHint(t, null)).toBe('planner.board.hintPick')
    expect(pickHint(t, 'Read chapter 3')).toBe('planner.board.hintChosen{"title":"Read chapter 3"}')
  })

  it('labels a tray chip with its task title', () => {
    expect(trayChipLabel(t, 'Essay')).toBe('planner.board.trayItemAria{"title":"Essay"}')
  })

  it('names each day button with both the task and the day', () => {
    expect(dayButtonLabel(t, 'Essay', '2026-03-10')).toBe(
      'planner.board.dayButtonAria{"title":"Essay","day":"2026-03-10"}',
    )
  })

  it('enables a day button only while a task is picked', () => {
    expect(dayButtonEnabled(null)).toBe(false)
    expect(dayButtonEnabled(0)).toBe(true)
    expect(dayButtonEnabled(42)).toBe(true)
  })
})
