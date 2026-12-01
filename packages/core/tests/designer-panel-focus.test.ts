import { describe, expect, it } from 'vitest'
import {
  PANEL_MODAL_MAX_WIDTH,
  focusReturnTarget,
  nearestSurviving,
  panelIsModal,
  panelLabelKey,
} from '../src/designer/panel-focus'

describe('focus around the settings panel (DSG-606)', () => {
  it('returns focus to the widget that opened the panel', () => {
    expect(focusReturnTarget(['a', 'b', 'c'], 'b')).toBe('b')
  })

  it('falls to a surviving widget when the opener was removed', () => {
    expect(focusReturnTarget(['a', 'c'], 'b')).toBe('a')
    expect(focusReturnTarget([], 'b')).toBeNull()
    expect(focusReturnTarget(['a'], undefined)).toBeNull()
  })

  it('picks the nearest widget by position when one is removed', () => {
    expect(nearestSurviving(['a', 'c', 'd'], 1)).toBe('c')
    expect(nearestSurviving(['a', 'b'], 9)).toBe('b')
    expect(nearestSurviving([], 0)).toBeNull()
  })

  it('is modal only on a narrow screen', () => {
    expect(panelIsModal(PANEL_MODAL_MAX_WIDTH - 1)).toBe(true)
    expect(panelIsModal(PANEL_MODAL_MAX_WIDTH)).toBe(false)
  })

  it('names the panel after its widget', () => {
    expect(panelLabelKey('Clock')).toBe('Clock settings')
  })
})
