'use client'

/**
 * Reads the notice settings from the device store and hands them to the pure
 * rules in `notice-policy`. They are live-apply, so a change in settings takes
 * effect on the next notice without a reload.
 */

import { useEffect, useState } from 'react'
import type { NoticeSettings } from '@learning-hub/core/notifications/catalogue'
import { useStoredSetting } from '@/lib/settings-store'
import {
  minuteOfDay,
  noticeSettingsFrom,
  quietWindowFrom,
  type QuietWindow,
} from '@/lib/notice-policy'

/** Which notices the learner has switched on (security is always on). */
export function useNoticeSettings(): NoticeSettings {
  const breakReminder = useStoredSetting<boolean>('notice.break-reminder')
  const sessionEnd = useStoredSetting<boolean>('notice.session-end')
  return noticeSettingsFrom({
    breakReminder: breakReminder as boolean,
    sessionEnd: sessionEnd as boolean,
    // Sync-failure has no switch any more (it was read by nothing); the rule's
    // default stays on, and the notice waits for the code that sends one.
  })
}

/** The quiet window as the rules take it, in minutes from midnight. */
export function useQuietWindow(): QuietWindow {
  const enabled = useStoredSetting<boolean>('notice.quiet-enabled')
  const startMin = useStoredSetting<number>('notice.quiet-start')
  const endMin = useStoredSetting<number>('notice.quiet-end')
  return quietWindowFrom({
    enabled: enabled as boolean,
    startMin: startMin as number,
    endMin: endMin as number,
  })
}

/**
 * The current minute of day, re-read on a timer so a held notice appears when
 * the window ends without needing a page reload.
 */
export function useMinuteOfDay(intervalMs = 30_000): number {
  const [minute, setMinute] = useState(() => minuteOfDay(new Date()))
  useEffect(() => {
    const id = setInterval(() => setMinute(minuteOfDay(new Date())), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return minute
}
