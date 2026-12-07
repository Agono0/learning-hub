/** Window and screen behaviour per shell (AMB-3604). */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { renderMessage } from '../src/i18n/message'
import { en as platformEnglish } from '../src/i18n/catalogs/lanes/l8d-platform'
import {
  fullScreen,
  minimised,
  onFullScreenChange,
  tabFullScreenHelp,
  widget,
  widgetControlCalls,
} from '../src/shells/window-behaviour'

/** The lane the line's words live in, read the way a screen reads it. */
const t = createTranslator('en', { en: platformEnglish })

describe('AMB-3604 window behaviour', () => {
  it('hides chrome in full screen and leaves with escape or a corner control', () => {
    expect(fullScreen()).toEqual({ hidesChrome: true, leavesWith: ['escape', 'corner-control'] })
  })

  it('keeps a minimised desktop session running with a tray text', () => {
    const tray = minimised('desktop', 600)
    expect(tray.keepsRunning).toBe(true)
    expect(tray.trayText && renderMessage(tray.trayText, t.t)).toBe('10 min left')
    expect(minimised('tab', 600).trayText).toBeNull()
  })

  it('says the browser owns escape in a tab', () => {
    expect(renderMessage(tabFullScreenHelp(), t.t)).toMatch(/browser/i)
  })

  it('shows widget text with no animation and no controls', () => {
    const w = widget(90)
    expect(renderMessage(w.text, t.t)).toBe('2 min left')
    expect(w.animates).toBe(false)
    expect(w.controls).toEqual([])
  })

  it('never pauses or changes brightness on a full screen change', () => {
    expect(onFullScreenChange()).toEqual({ pauses: false, changesBrightness: false })
  })

  it('exposes no control calls on the widget surface', () => {
    expect(widgetControlCalls()).toEqual([])
  })
})
