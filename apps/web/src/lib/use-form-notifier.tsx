'use client'

/**
 * Owner notifications for form responses (FRS-003), one app-wide watcher
 * mounted in `Providers`, like the Max Focus notifier. Once a minute it asks
 * `/api/forms/notices` for new, unread responses (ids and times only, never
 * answers, rule 6), plans digest or immediate notices with the shared
 * `planNotices`, gates each one through the notification center channel
 * `form_responses` (`gateNotice`) and delivers on `deliver`. Every decision,
 * delivered or suppressed, goes to the notification log (rule 7).
 *
 * Per-form memory (the newest announced response and the last digest day)
 * lives in local storage: the digest is a per-device reminder, the responses
 * themselves stay in the inbox. The first run starts the cursor at "now" so
 * installing this never announces old responses.
 */
import { useEffect } from 'react'
import {
  defaultNotificationPrefs,
  parseNotificationPrefs,
  type NotificationPrefs,
} from '@learning-hub/core/notification-center'
import {
  gateNotice,
  planNotices,
  readNotifySettings,
  type NoticeGroup,
  type NoticeState,
} from '@learning-hub/core/forms'
import { apiGet, apiSend } from '@/lib/transport'
import { deliverLocalNotification } from '@/platform/permissions'
import { writeDeviceStorage } from '@/lib/device-storage'

const STATE_KEY = 'forms.notify.state'
const SINCE_KEY = 'forms.notify.since'
const POLL_MS = 60_000

function readState(): NoticeState {
  try {
    const raw = JSON.parse(localStorage.getItem(STATE_KEY) ?? '{}')
    return raw && typeof raw === 'object' ? (raw as NoticeState) : {}
  } catch {
    return {}
  }
}

async function fetchPrefs(): Promise<{ prefs: NotificationPrefs; deliveredToday: number }> {
  try {
    const data = await apiGet<{ prefs: NotificationPrefs; deliveredToday: number } | null>(
      '/api/notifications/prefs',
    )
    if (data?.prefs)
      return { prefs: parseNotificationPrefs(data.prefs), deliveredToday: data.deliveredToday ?? 0 }
  } catch {
    /* prefs are best-effort, the defaults keep the gate honest */
  }
  return { prefs: defaultNotificationPrefs(), deliveredToday: 0 }
}

/** One poll. Exported so a test can drive it without timers. */
export async function pollFormNotices(now = new Date()): Promise<number> {
  let since: string | null
  try {
    since = localStorage.getItem(SINCE_KEY)
  } catch {
    // A blocked profile cannot hold the checkpoint, so nothing can be announced safely.
    return 0
  }
  if (!since) {
    // First run: start from now so old responses are never announced.
    writeDeviceStorage(SINCE_KEY, now.toISOString())
    return 0
  }
  // Never look back more than 14 days: unread responses stay "new" for as
  // long as the owner leaves them, and the poll must stay small.
  const floor = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()
  const from = since > floor ? since : floor
  const { groups } = await apiGet<{ groups: NoticeGroup[] }>(
    `/api/forms/notices?since=${encodeURIComponent(from)}`,
  )
  const { notices, next } = planNotices(groups, readState(), now, now.getTimezoneOffset())
  let delivered = 0
  if (notices.length > 0) {
    const { prefs, deliveredToday } = await fetchPrefs()
    for (const notice of notices) {
      const group = groups.find((g) => g.formId === notice.formId)
      const decision = gateNotice(
        readNotifySettings(group?.settings ?? {}),
        'form_responses',
        prefs,
        { now, deliveredToday: deliveredToday + delivered },
      )
      // `suppress_form_off` cannot reach here (planNotices skips disabled
      // forms); the log only stores center decisions, so map it defensively.
      const logged = decision === 'suppress_form_off' ? 'suppress_channel' : decision
      void apiSend('/api/notifications/log', 'POST', {
        channel: 'form_responses',
        title: notice.title,
        body: notice.body,
        actionUrl: notice.link,
        decision: logged,
        createdAt: now.toISOString(),
      }).catch(() => {})
      if (decision === 'deliver') {
        await deliverLocalNotification(notice.title, notice.body, { tag: `form-${notice.formId}` })
        delivered++
      }
    }
  }
  writeDeviceStorage(STATE_KEY, JSON.stringify(next))
  return delivered
}

export function useFormNotifier(): null {
  useEffect(() => {
    // A submitter on the public page is not the owner: never poll there.
    if (window.location.pathname === '/f' || window.location.pathname.startsWith('/f/')) return
    let alive = true
    const tick = () => {
      if (alive) void pollFormNotices().catch(() => {})
    }
    tick()
    const timer = setInterval(tick, POLL_MS)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])
  return null
}

/** Mount-once wrapper for `Providers`. */
export function FormNotifier() {
  useFormNotifier()
  return null
}
