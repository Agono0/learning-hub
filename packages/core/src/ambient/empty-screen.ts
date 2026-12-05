/**
 * The ambient screen when nothing is configured (AMB-1106).
 *
 * There is no blank state and no error page. With nothing set up the screen
 * shows the clock, the session timer while a session runs and a gradient from
 * the active theme. Offline it keeps the clock and the gradient and says so in
 * a line that fades after five seconds. A first run adds one dismissible text
 * hint, once, with no button on the screen itself.
 *
 * The plan is computed, not drawn: the screen component renders whatever this
 * returns, so every failure path degrades the same way.
 */
import type { AmbientSource } from './sources'

/** The default scene (rule 1). */
export const DEFAULT_SOURCES: readonly AmbientSource[] = ['clock', 'timer']
export const DEFAULT_BACKGROUND = 'theme-gradient'

/** Neutral tokens when the theme will not load (rule 4). */
export const NEUTRAL_TOKENS = 'neutral'

/** How long the offline note stays on screen (rule 2). */
export const OFFLINE_NOTE_FADE_MS = 5_000

export const HINT_KEY = 'ambient.hint.change-scene'
export const OFFLINE_NOTE_KEY = 'ambient.offline.note'

export interface EmptyScreenRequest {
  /** True while a focus session is running. */
  sessionRunning: boolean
  /** True when the device has no connection. */
  offline: boolean
  /** True when cached content exists for offline use. */
  cachedData: boolean
  /** True on the very first run of the screen. */
  firstUse: boolean
  /** False when the theme failed to load. */
  themeLoaded: boolean
}

export interface EmptyScreenPlan {
  sources: AmbientSource[]
  background: string
  /** Neutral theme tokens, used when the theme did not load. */
  tokens: string | null
  /** Translated offline line, or null. */
  offlineNoteKey: string | null
  offlineNoteFadeMs: number | null
  /** The one-time hint, text only and dismissible (rules 3 and 7). */
  hintKey: string | null
  /** There is never a call to action button on the screen itself. */
  callToAction: false
}

/** What the screen draws for the given state. Never an error page (rule 5). */
export function emptyScreenPlan(req: EmptyScreenRequest): EmptyScreenPlan {
  const sources: AmbientSource[] = req.sessionRunning ? [...DEFAULT_SOURCES] : ['clock']
  const offline = req.offline && !req.cachedData
  return {
    sources,
    background: DEFAULT_BACKGROUND,
    tokens: req.themeLoaded ? null : NEUTRAL_TOKENS,
    offlineNoteKey: offline ? OFFLINE_NOTE_KEY : null,
    offlineNoteFadeMs: offline ? OFFLINE_NOTE_FADE_MS : null,
    hintKey: req.firstUse ? HINT_KEY : null,
    callToAction: false,
  }
}

/** A session ending returns to the default scene, never to a blank screen (rule 6). */
export function afterSessionEnd(req: Omit<EmptyScreenRequest, 'sessionRunning'>): EmptyScreenPlan {
  return emptyScreenPlan({ ...req, sessionRunning: false })
}
