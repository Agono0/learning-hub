/**
 * Platform detection for hotkey labels. Pure: callers pass the navigator
 * fields so tests do not need a DOM. `detectPlatform()` reads the live one.
 */
import { type HotkeyPlatform } from '@learning-hub/core/commands/hotkeys'

interface NavigatorLike {
  platform?: string
  userAgent?: string
  userAgentData?: { platform?: string }
}

/** macOS and iPadOS (which reports itself as MacIntel with touch) use Cmd and glyphs. */
export function platformFrom(nav: NavigatorLike | undefined): HotkeyPlatform {
  if (!nav) return 'other'
  const hint = nav.userAgentData?.platform ?? nav.platform ?? nav.userAgent ?? ''
  return /mac|iphone|ipad|ipod/i.test(hint) ? 'mac' : 'other'
}

/** Live platform. SSR returns `other`; components re-read after mount. */
export function detectPlatform(): HotkeyPlatform {
  return typeof navigator === 'undefined' ? 'other' : platformFrom(navigator as NavigatorLike)
}
