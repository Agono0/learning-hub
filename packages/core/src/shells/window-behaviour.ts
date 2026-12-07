/**
 * Window and screen behaviour per shell (spec 08 file 38, AMB-3604). Full
 * screen, a tray text, and a widget that only displays.
 */

import { message, type Message } from '../i18n/message'
import type { Shell } from './shells'

/** Rule 1: full screen hides chrome and can be left with escape or a corner control. */
export function fullScreen(): { hidesChrome: true; leavesWith: string[] } {
  return { hidesChrome: true, leavesWith: ['escape', 'corner-control'] }
}

/** Rule 2: a minimised desktop app keeps running and the tray shows the remaining time as text. */
export function minimised(
  shell: Shell,
  remainingSeconds: number,
): { keepsRunning: boolean; trayText: Message | null } {
  if (shell !== 'desktop') return { keepsRunning: true, trayText: null }
  return {
    keepsRunning: true,
    trayText: message('platform.surface.minutesLeft', { minutes: Math.ceil(remainingSeconds / 60) }),
  }
}

/** Rule 3: the browser owns escape, and help says so. */
export function tabFullScreenHelp(): Message {
  return message('platform.surface.fullScreenHelp')
}

/** Rules 4 and 5: the widget shows text, never animates, and controls nothing. */
export function widget(remainingSeconds: number): {
  text: Message
  animates: false
  controls: string[]
} {
  return {
    text: message('platform.surface.minutesLeft', { minutes: Math.ceil(remainingSeconds / 60) }),
    animates: false,
    controls: [],
  }
}

/** Rule 6: entering or leaving full screen never pauses and never changes brightness. */
export function onFullScreenChange(): { pauses: false; changesBrightness: false } {
  return { pauses: false, changesBrightness: false }
}

/** Rule 7: no session control call exists on the widget surface. */
export function widgetControlCalls(): string[] {
  return []
}
