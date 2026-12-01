import { describe, expect, it } from 'vitest'
import {
  ANNOUNCE_POLITENESS,
  LOCKED_A11Y,
  LOCKED_ELEMENTS,
  NOTE_SAVE_BUTTON,
  NOTE_SAVES_ON_BLUR,
  announce,
  lockedLayout,
  lockedTaskTitle,
} from '../src/focus-lock/locked-layout'

describe('locked screen layout (AMB-1303)', () => {
  it('renders exactly five elements and nothing else', () => {
    expect(LOCKED_ELEMENTS).toEqual([
      'remaining-time',
      'task-title',
      'soundscape-bar',
      'note-field',
      'exit-control',
    ])
    const layout = lockedLayout('Read chapter four')
    expect(layout.elements).toHaveLength(5)
    expect(layout.elements).not.toContain('streak')
    expect(layout.elements).not.toContain('stats')
    expect(layout.elements).not.toContain('navigation')
  })

  it('keeps the task title to one truncated line', () => {
    expect(lockedTaskTitle('Read chapter four')).toBe('Read chapter four')
    const long = lockedTaskTitle(
      'Read the fourth chapter and write a careful summary of every section before the seminar',
    )
    expect((long as string).endsWith('…')).toBe(true)
    expect(Array.from(long as string).length).toBeLessThanOrEqual(61)
    expect(lockedTaskTitle('  ')).toBeNull()
    expect(lockedLayout(null).taskTitle).toBeNull()
  })

  it('saves the note on blur with no save button', () => {
    expect(NOTE_SAVES_ON_BLUR).toBe(true)
    expect(NOTE_SAVE_BUTTON).toBe(false)
    const note = lockedLayout('Read').note
    expect(note).toEqual({ collapsedUntilFocused: true, savesOnBlur: true, saveButton: false })
  })

  it('meets the focus ring and body text floors', () => {
    expect(LOCKED_A11Y.focusRingMinPx).toBeGreaterThanOrEqual(2)
    expect(LOCKED_A11Y.focusRingMinContrast).toBeGreaterThanOrEqual(3)
    const layout = lockedLayout('Read')
    expect(layout.focusRing).toEqual({ minPx: 2, minContrast: 3 })
    expect(layout.bodyMinPx).toBeGreaterThanOrEqual(16)
  })

  it('announces state changes politely and works offline', () => {
    expect(ANNOUNCE_POLITENESS).toBe('polite')
    expect(announce('pause')).toEqual({ politeness: 'polite', key: 'ambient.lock.announce.pause' })
    expect(announce('end').key).toBe('ambient.lock.announce.end')
    expect(lockedLayout('Read').announcements).toEqual({ politeness: 'polite' })
    expect(lockedLayout('Read').offline).toBe(true)
  })
})
