'use client'

/**
 * Device-local store for the daily focus goal (AMB-903.4).
 *
 * The goal is a preference, not a record: it rides the browser store exactly
 * as the streak's minimum, the weekly goal and the rest days already do
 * (`metrics/streak/route.ts` reads them from the query), so two devices can
 * never disagree about what the goal was and no table has to be kept in step
 * with it. Values are validated through the core schema on read and on write:
 * a hand-edited or stale entry falls back to the shipped default instead of
 * reaching the screen as a broken number.
 */

import { normalizeFocusGoalSettings, type FocusGoalSettings } from '@learning-hub/core/focus-goal'

export const FOCUS_GOAL_STORAGE_KEY = 'focus.goal.settings'

/** Broadcast on every write, so a second card on screen re-reads the same goal. */
export const FOCUS_GOAL_CHANGED_EVENT = 'lh-focus-goal-changed'

export function readFocusGoalSettings(): FocusGoalSettings {
  if (typeof window === 'undefined') return normalizeFocusGoalSettings(null)
  let raw: string | null
  try {
    raw = window.localStorage.getItem(FOCUS_GOAL_STORAGE_KEY)
  } catch {
    return normalizeFocusGoalSettings(null)
  }
  if (raw === null) return normalizeFocusGoalSettings(null)
  try {
    return normalizeFocusGoalSettings(JSON.parse(raw))
  } catch {
    return normalizeFocusGoalSettings(null)
  }
}

/** Writes the goal after validation and returns what was actually stored. */
export function writeFocusGoalSettings(value: unknown): FocusGoalSettings {
  const settings = normalizeFocusGoalSettings(value)
  if (typeof window === 'undefined') return settings
  try {
    window.localStorage.setItem(FOCUS_GOAL_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // The device refused the write: the goal holds for this page only, and the event below still
    // lets a second card on screen show it.
  }
  window.dispatchEvent(new CustomEvent(FOCUS_GOAL_CHANGED_EVENT, { detail: settings }))
  return settings
}
