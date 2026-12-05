/** Window and screen behaviour per shell (AMB-3604). */
import { describe, expect, it } from 'vitest'
import {
  fullScreen,
  minimised,
  onFullScreenChange,
  tabFullScreenHelp,
  widget,
  widgetControlCalls,
} from '../src/shells/window-behaviour'

describe('AMB-3604 window behaviour', () => {
  it('hides chrome in full screen and leaves with escape or a corner control', () => {
    expect(fullScreen()).toEqual({ hidesChrome: true, leavesWith: ['escape', 'corner-control'] })
  })

  it('keeps a minimised desktop session running with a tray text', () => {
    expect(minimised('desktop', 600)).toEqual({ keepsRunning: true, trayText: '10 min left' })
    expect(minimised('tab', 600).trayText).toBeNull()
  })

  it('says the browser owns escape in a tab', () => {
    expect(tabFullScreenHelp()).toMatch(/browser/i)
  })

  it('shows widget text with no animation and no controls', () => {
    expect(widget(90)).toEqual({ text: '2 min left', animates: false, controls: [] })
  })

  it('never pauses or changes brightness on a full screen change', () => {
    expect(onFullScreenChange()).toEqual({ pauses: false, changesBrightness: false })
  })

  it('exposes no control calls on the widget surface', () => {
    expect(widgetControlCalls()).toEqual([])
  })
})
