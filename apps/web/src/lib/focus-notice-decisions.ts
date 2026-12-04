/**
 * The notice decisions the focus screen asks for (spec 08 file 34, AMB-3200 to AMB-3205).
 *
 * `FocusLifecycle` used to answer these itself, with the rule ids in comments: whether do not
 * disturb quiets a chime, whether quiet hours drop it, whether the break end line is due, whether a
 * session that ended off screen earns the one notice on return. The rules were in
 * `packages/core/src/notifications/*` the whole time and nothing read them.
 *
 * This module is the one place the screen's notice questions go, so the answer comes from those
 * modules and the screen holds no copy of the rule. It is pure: the caller passes the stored window
 * and the minute of day, and the hooks in `use-notice-policy` only read settings. Behaviour is
 * unchanged from the inline version. The two edge cases the inline version settled by hand (a stale
 * notice dropped outside the window, a break line shown outside it) are now `quiet-hours`' own
 * rules, so the next caller cannot get them wrong by forgetting the gate.
 */

import { defaultDnd, duringSession } from '@learning-hub/core/notifications/dnd'
import { isQuiet, onDue } from '@learning-hub/core/notifications/quiet-hours'
import { onReturn } from '@learning-hub/core/notifications/away-notice'
import { duringBreak } from '@learning-hub/core/notifications/break-notices'
import { sessionEndNotice, type NoticeKind } from '@learning-hub/core/notifications/catalogue'

/** The stored quiet window, in minutes from midnight (`QuietWindow` in `notice-policy`). */
export interface NoticeWindow {
  enabled: boolean
  startMin: number
  endMin: number
}

/** What to do with a notice that is due now. */
export type DueNow = 'now' | 'held' | 'dropped'

/** `quiet-hours` takes its own window shape; the two carry the same three facts. */
function hours(window: NoticeWindow): { enabled: boolean; startMinute: number; endMinute: number } {
  return { enabled: window.enabled, startMinute: window.startMin, endMinute: window.endMin }
}

/** AMB-3200 rule 1: do not disturb is off unless this session turned it on. */
export function dndOn(draftDnd: boolean | undefined): boolean {
  return draftDnd ?? defaultDnd()
}

/**
 * AMB-3200 rule 2 and AMB-3205 rule 5: a cue may play unless do not disturb quiets chimes or the
 * minute falls inside the quiet window. Quiet hours drop a cue rather than holding it, because a
 * cue is about the moment it marks.
 */
export function cueAllowed(input: { dnd: boolean; window: NoticeWindow; minute: number }): boolean {
  const dnd = duringSession({ dnd: input.dnd, kind: 'chime', suppressBreakReminders: false })
  if (dnd.shown === 'suppressed') return false
  return !isQuiet(hours(input.window), input.minute)
}

/**
 * AMB-3205 rules 2 to 4: show the notice now, hold it until the window ends, or drop it because it
 * stopped being relevant. All three answers come from `quiet-hours`, relevance included: a stale
 * notice is dropped whether or not the window is open, and that rule lives with the window rather
 * than here, so this function only has to say whether the minute is quiet.
 */
export function dueNow(input: {
  kind: NoticeKind
  window: NoticeWindow
  minute: number
  stillRelevant: boolean
}): DueNow {
  return onDue({
    kind: input.kind,
    quiet: isQuiet(hours(input.window), input.minute),
    stillRelevant: input.stillRelevant,
  }).shown
}

/**
 * AMB-3203 rules 1 and 3 with AMB-3205: the break end line shows only when the user left break end
 * on and quiet hours do not hold it. Nothing else shows during a break.
 */
export function breakEndShown(input: {
  breakEndEnabled: boolean
  window: NoticeWindow
  minute: number
}): boolean {
  if (!duringBreak({ kind: 'break-end', breakEndEnabled: input.breakEndEnabled }).shown)
    return false
  return (
    dueNow({
      kind: 'break-reminder',
      window: input.window,
      minute: input.minute,
      stillRelevant: input.breakEndEnabled,
    }) === 'now'
  )
}

/**
 * AMB-3202 rules 1 to 5: the single notice shown on return from a session that ended while the
 * view was hidden, or null. A shared device gets the notice without the session length.
 */
export function noticeOnReturn(input: {
  viewVisibleAtEnd: boolean
  endedByUser: boolean
  discarded: boolean
  alreadyShown: boolean
  sharedDevice: boolean
  focusedMinutes: number
}): { minutes: number | null } | null {
  const decision = onReturn({
    endedWhileAway: !input.viewVisibleAtEnd,
    endedByUser: input.endedByUser,
    discarded: input.discarded,
    sharedDevice: input.sharedDevice,
    minutes: input.focusedMinutes,
  })
  if (!decision.shown || input.alreadyShown) return null
  return { minutes: input.sharedDevice ? null : Math.max(0, Math.round(input.focusedMinutes)) }
}

/** AMB-3201 rule 4: one session end notice, and only when the view is not visible. */
export function recordsSessionEnd(input: { viewVisible: boolean; alreadySent: boolean }): boolean {
  return sessionEndNotice(input)
}
