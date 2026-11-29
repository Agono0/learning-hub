/**
 * Learning HUB: notifications and do not disturb (spec 08 file 34,
 * AMB-3200 to AMB-3206).
 *
 * The app sends very few notices, never about streaks, habits, notes or other
 * people, and never with urgency. Do not disturb quiets the app's own banners
 * and chimes for one session. It does not touch the device's settings and
 * the copy never claims it blocks anything else.
 *
 * All rules are pure so one test can prove them and the web code only asks.
 */

// ---------------------------------------------------------------------------
// AMB-3201, AMB-3204: the catalogue
// ---------------------------------------------------------------------------

/** The only four kinds of notice the app has (AMB-3201 rule 1). */
export const NOTICE_KINDS = ['break-reminder', 'session-end', 'sync-failure', 'security'] as const
export type NoticeKind = (typeof NOTICE_KINDS)[number]

/** Kinds the app will never send, listed in the settings help (AMB-3204). */
export const PROHIBITED_NOTICE_KINDS = [
  'streak',
  'missed-day',
  'habit',
  'goal',
  'comparison',
  'return-to-app',
  'digest',
  'summary-email',
  'other-person-activity',
  'note-or-journal',
] as const

/** Which kinds the user has switched on. Security cannot be switched off. */
export type NoticeSettings = Record<NoticeKind, boolean>

/** Break end on, session end on, sync failure on, security always on. */
export const DEFAULT_NOTICE_SETTINGS: NoticeSettings = {
  'break-reminder': true,
  'session-end': true,
  'sync-failure': true,
  security: true,
}

/** Switches a kind, refusing to switch the security notice off (rule 3). */
export function setNoticeEnabled(
  settings: NoticeSettings,
  kind: NoticeKind,
  enabled: boolean,
): NoticeSettings {
  if (kind === 'security') return { ...settings, security: true }
  return { ...settings, [kind]: enabled }
}

/** A sync failure notice is due at most once per day per device (rule 5). */
export function syncFailureNoticeDue(lastShownDay: string | null, today: string): boolean {
  return lastShownDay !== today
}

// ---------------------------------------------------------------------------
// AMB-3200, AMB-3206: do not disturb for a session
// ---------------------------------------------------------------------------

/** Per session, off by default, gone when the session ends (rules 1 and 5). */
export interface SessionDnd {
  on: boolean
  /** The user also chose to quiet break reminders (rule 2). */
  quietBreakReminders: boolean
}

export const DND_OFF: SessionDnd = { on: false, quietBreakReminders: false }

/** In app things do not disturb quiets. */
export type QuietableKind = 'banner' | 'chime' | 'break-reminder'

/**
 * True when do not disturb quiets this thing. Banners and chimes are quieted.
 * Break reminders are quieted only if the user also chose that. An error the
 * user must act on is never quieted: it shows as one quiet line (rule 4).
 */
export function dndSuppresses(dnd: SessionDnd, kind: QuietableKind | 'action-error'): boolean {
  if (!dnd.on || kind === 'action-error') return false
  if (kind === 'break-reminder') return dnd.quietBreakReminders
  return true
}

/**
 * The one line on the start summary naming exactly what is quieted
 * (rule 6). Returned as catalog keys so the UI translates it.
 */
export function dndStatementKey(dnd: SessionDnd): string {
  if (!dnd.on) return 'focus.dnd.off'
  return dnd.quietBreakReminders ? 'focus.dnd.onAll' : 'focus.dnd.on'
}

// ---------------------------------------------------------------------------
// AMB-3202: a session that ended while the user was away
// ---------------------------------------------------------------------------

export interface SessionEndFacts {
  /** The session view was on screen at the end. */
  viewVisibleAtEnd: boolean
  endedByUser: boolean
  discarded: boolean
  /** A notice for this session was already shown and dismissed. */
  alreadyShown: boolean
  sharedDevice: boolean
  focusedMinutes: number
}

export interface SessionEndNotice {
  /** Null on a shared device: the notice carries no session length. */
  minutes: number | null
}

/**
 * The single in app notice shown on return, or null. No push is sent. Never
 * shown when the user ended it, when it was discarded, or a second time
 * (rules 1 to 5). No urgency wording and no count of missed sessions (rule 7).
 */
export function sessionEndAwayNotice(f: SessionEndFacts): SessionEndNotice | null {
  if (f.viewVisibleAtEnd || f.endedByUser || f.discarded || f.alreadyShown) return null
  return { minutes: f.sharedDevice ? null : Math.max(0, Math.round(f.focusedMinutes)) }
}

// ---------------------------------------------------------------------------
// AMB-3203: during a break
// ---------------------------------------------------------------------------

export interface BreakContext {
  kind: NoticeKind
  inBreak: boolean
  inRoom: boolean
  sharedDisplay: boolean
  settings: NoticeSettings
}

export type BreakNoticeDecision =
  | { show: true; how: 'scene-change' | 'chime-allowed' }
  | { show: false; reason: 'room' | 'switched-off' | 'waits-for-break-end' | 'other-kind' }

/**
 * What may show during a break. Only the break end reminder, and only when
 * on. The session end notice waits until the break ends. A room produces no
 * notice at all. A shared display shows a scene change and never a sound
 * (rules 1 to 6). The reminder never repeats and never escalates.
 */
export function breakNoticeDecision(c: BreakContext): BreakNoticeDecision {
  if (!c.inBreak) return { show: true, how: 'chime-allowed' }
  if (c.inRoom) return { show: false, reason: 'room' }
  if (c.kind === 'session-end') return { show: false, reason: 'waits-for-break-end' }
  if (c.kind !== 'break-reminder' && c.kind !== 'security') {
    return { show: false, reason: 'other-kind' }
  }
  if (c.kind === 'break-reminder' && !c.settings['break-reminder']) {
    return { show: false, reason: 'switched-off' }
  }
  return { show: true, how: c.sharedDisplay ? 'scene-change' : 'chime-allowed' }
}

// ---------------------------------------------------------------------------
// AMB-3205: quiet hours
// ---------------------------------------------------------------------------

/**
 * One window per day, in minutes from midnight on the device clock. Off by
 * default and per device. It is a setting and nothing more: nothing is
 * inferred about sleep from it (rule 7).
 */
export interface NoticeQuietWindow {
  enabled: boolean
  startMin: number
  endMin: number
}

export const NO_QUIET_WINDOW: NoticeQuietWindow = {
  enabled: false,
  startMin: 22 * 60,
  endMin: 7 * 60,
}

/** True when the minute of day falls inside the window (it may wrap midnight). */
export function inNoticeQuietWindow(w: NoticeQuietWindow, minuteOfDay: number): boolean {
  if (!w.enabled || w.startMin === w.endMin) return false
  return w.startMin < w.endMin
    ? minuteOfDay >= w.startMin && minuteOfDay < w.endMin
    : minuteOfDay >= w.startMin || minuteOfDay < w.endMin
}

export type NoticeTiming = { action: 'show-now' } | { action: 'hold' } | { action: 'drop' }

/**
 * Timing for a notice that is due. Security ignores quiet hours (rule 4).
 * A notice due inside the window is held and shown once when it ends, if
 * still relevant (rule 2). A held notice that is no longer relevant, such as
 * a session end the user already saw, is dropped (rule 3). Quiet hours only
 * stop the app speaking; they never stop it working (rule 5).
 */
export function noticeTiming(input: {
  kind: NoticeKind
  window: NoticeQuietWindow
  minuteOfDay: number
  stillRelevant: boolean
}): NoticeTiming {
  if (!input.stillRelevant) return { action: 'drop' }
  if (input.kind === 'security') return { action: 'show-now' }
  return inNoticeQuietWindow(input.window, input.minuteOfDay)
    ? { action: 'hold' }
    : { action: 'show-now' }
}

// ---------------------------------------------------------------------------
// AMB-3206: wording
// ---------------------------------------------------------------------------

/** Catalog keys for the notice copy, checked by the wording test. */
export const NOTICE_COPY_KEYS = [
  'focus.dnd.label',
  'focus.dnd.off',
  'focus.dnd.on',
  'focus.dnd.onAll',
  'focus.dnd.help',
  'focus.notice.sessionEnded',
  'focus.notice.sessionEndedShared',
  'focus.notice.startAnother',
  'focus.notice.dismiss',
] as const

/**
 * Words the notice copy must not use: no claim of being distraction free,
 * protected or uninterrupted, no blocking of the phone or other apps, and no
 * urgency (AMB-3206 rules 2 and 4, AMB-3202 rule 7, AMB-3204 rule 5).
 */
export const NOTICE_COPY_BANNED =
  /distraction|uninterrupt|protect|block|silence your|streak|missed|urgent|hurry|last chance|don't miss|countdown|only \d+|running out/i
