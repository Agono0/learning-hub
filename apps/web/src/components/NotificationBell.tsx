'use client'

/**
 * Notification bell (M4): renders the needs-attention list from the dashboard
 * payload. It can also fire ONE local reminder per day ("N cards due") —
 * strictly opt-in, permission asked on toggle via the shared platform
 * adapter (`@/platform/permissions`), state kept in localStorage. The plugin
 * import stays DYNAMIC: browser bundles never load it.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Bell, BellOff } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { deliverLocalNotification, requestPermission } from '@/platform/permissions'
import { IconButton } from '@/ui'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import { queryKeys } from '@/lib/query-keys'
import {
  claimDailyReminder,
  planDailyReminder,
  releaseDailyReminder,
  type ReminderReason,
} from '@/lib/daily-reminder'
import { useStoredSetting } from '@/lib/settings-store'
import type { NotificationPrefs } from '@learning-hub/core/notification-center'
import {
  applyDismissed,
  readDismissed,
  writeDismissed,
  type NotificationItem,
} from '@learning-hub/core/notifications'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { dismissFocusIndex } from '@/lib/dismiss-focus'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l10b-inbox-insights'
import { readerTodayKey } from '@/lib/reader-day'

const REMINDERS_KEY = 'lh-reminders-enabled'
const DISMISSED_KEY = 'lh-notifications-dismissed'
const TONE_STYLE: Record<string, string> = {
  info: 'text-secondary',
  warning: 'text-status-warning-text',
  danger: 'text-danger-text',
}

/**
 * `align` picks the edge the panel hangs from: `end` (default) opens toward the
 * left of the button, `start` toward the right (used by the tablet rail, which
 * sits on the left edge of the screen). Both are physical edges today; the
 * shell itself is not direction-aware yet.
 */
export function NotificationBell({ align = 'end' }: { align?: 'start' | 'end' } = {}) {
  const [open, setOpen] = useState(false)
  const [reminders, setReminders] = useState(false)
  const [dismissed, setDismissed] = useState<string[]>([])
  const [showDismissed, setShowDismissed] = useState(false)
  // Why the OS reminder did not go out, when the shared delivery gate stopped it (NTI-151).
  const [reminderReason, setReminderReason] = useState<ReminderReason | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  /** Index of the dismiss button the keyboard was on, re-applied once its row has left the DOM. */
  const focusAfterDismiss = useRef<number | null>(null)
  const panelId = useId()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const today = readerTodayKey()

  const { data, isPending, isError, refetch } = useQuery<DashboardData>({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiGet<DashboardData>('/api/dashboard'),
  })
  // The same policy every other notification passes: master switch, do-not-disturb, channel
  // switches, quiet hours and the daily cap. The bell's own switch is only the device opt-in.
  const prefsQ = useQuery<{ prefs: NotificationPrefs; deliveredToday: number }>({
    queryKey: ['notifications', 'prefs'],
    queryFn: () =>
      apiGet<{ prefs: NotificationPrefs; deliveredToday: number }>('/api/notifications/prefs'),
    staleTime: 60 * 1000,
  })
  const all = data?.notifications ?? []
  // One filtered pass feeds all three readings. This component re-renders on every poll, every
  // dismiss and every open/close, and each of the three lines below used to filter the whole list
  // on its own. The inputs are the payload and the dismissed ids; nothing else can change the
  // answer, so a re-render from `open` or `reminders` reuses the pass instead of repeating it.
  const kept = useMemo(
    () => applyDismissed(data?.notifications ?? [], dismissed),
    [data?.notifications, dismissed],
  )
  const items = showDismissed ? all : kept
  const hiddenCount = all.length - kept.length
  const count = useMemo(() => kept.filter((n) => n.tone !== 'info').length, [kept])
  const title = (n: NotificationItem) => (n.titleKey ? t(n.titleKey, n.titleParams) : n.title)
  const detail = (n: NotificationItem) =>
    n.detailKey ? t(n.detailKey, n.detailParams) : (n.detail ?? '')
  const dismiss = (id: string, index: number) => {
    const next = [...dismissed, id]
    // The pressed button leaves the DOM with its row, which would drop focus to <body> and send the
    // next Tab back to the top of the page. Remember where it was and land on the row that takes
    // its place once React has re-rendered.
    focusAfterDismiss.current = index
    setDismissed(next)
    writeDeviceStorage(DISMISSED_KEY, writeDismissed(next, today))
  }

  useEffect(() => {
    const index = focusAfterDismiss.current
    if (index === null) return
    focusAfterDismiss.current = null
    const buttons = panelRef.current?.querySelectorAll<HTMLElement>('[data-notification-dismiss]')
    const target = dismissFocusIndex(index, buttons?.length ?? 0)
    if (target === null || !buttons) {
      triggerRef.current?.focus()
      return
    }
    buttons[target]?.focus()
  }, [dismissed])

  // load the reminder opt-in once
  useEffect(() => {
    setReminders(readDeviceStorage(REMINDERS_KEY) === '1')
    setDismissed(readDismissed(readDeviceStorage(DISMISSED_KEY), readerTodayKey()))
  }, [])

  // One local reminder per day, only when enabled AND the OS permission is
  // granted (checked at fire time, so a revoked permission can't spam).
  useEffect(() => {
    if (!reminders || !data) return
    const today = readerTodayKey()
    const due = data.dueCount
    const exam = data.notifications.find((n) => n.id.startsWith('exam:'))
    if (due === 0 && !exam) return
    // The reminder is a real delivery, so it asks the shared gate before anything is claimed:
    // a suppressed reminder must not use up the day, or turning quiet hours off would leave
    // the learner with silence and no second chance.
    const prefs = prefsQ.data?.prefs
    if (prefs) {
      const plan = planDailyReminder({
        optIn: true,
        channel: exam ? 'exam_countdown' : 'review_due',
        prefs,
        now: new Date(),
        deliveredToday: prefsQ.data?.deliveredToday ?? 0,
      })
      setReminderReason(plan.reason)
      if (!plan.send) return
    }
    // Claim the day before the async delivery so a second bell instance (or
    // a re-run of this effect) cannot send it twice; give it back on failure
    // so a revoked permission does not silently consume the daily reminder.
    if (!claimDailyReminder(localStorage, today)) return
    void (async () => {
      let ok = false
      try {
        ok = await deliverLocalNotification(
          'Learning HUB',
          exam
            ? `${exam.title} — ${exam.detail}`
            : `${due} card${due === 1 ? '' : 's'} due for review`,
        )
      } catch {
        ok = false
      }
      if (!ok) releaseDailyReminder(localStorage, today)
    })()
  }, [reminders, data, prefsQ.data])

  // Close on outside click, and on Escape the way every other overlay in the shell closes: the
  // keyboard goes back to the button that opened the panel instead of staying on a hidden control.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggleReminders = async () => {
    if (reminders) {
      writeDeviceStorage(REMINDERS_KEY, '0')
      setReminders(false)
      return
    }
    // Opt-in asks via the shared adapter (Tauri plugin or Web Notifications).
    const granted = (await requestPermission('notifications')) === 'granted'
    if (!granted && typeof window !== 'undefined' && !('Notification' in window)) {
      // No notification API at all: keep the in-app list only.
      writeDeviceStorage(REMINDERS_KEY, '1')
      setReminders(true)
      return
    }
    writeDeviceStorage(REMINDERS_KEY, granted ? '1' : '0')
    setReminders(granted)
    if (granted)
      void deliverLocalNotification('Learning HUB', 'Reminders are on — see you at review time.')
  }

  return (
    <div ref={wrapRef} className="relative">
      <IconButton
        ref={triggerRef}
        label={count ? t('notifications.label.count', { n: count }) : t('notifications.label')}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-lg"
      >
        {reminders ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
        {count > 0 && (
          <span className="absolute end-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-rose-500 text-9 font-bold text-white">
            {count}
          </span>
        )}
      </IconButton>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="group"
          aria-label={t('notifications.title')}
          className={`absolute ${align === 'start' ? 'start-0' : 'end-0'} z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-(--hub-border) dark:bg-(--hub-panel)`}
        >
          <div className="flex items-center justify-between px-2 pb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-tertiary">
              {t('notifications.title')}
            </span>
            <button
              type="button"
              onClick={() => void toggleReminders()}
              className="text-xs text-indigo-400 hover:underline"
            >
              {reminders ? t('notifications.reminders.on') : t('notifications.reminders.off')}
            </button>
          </div>
          {reminders &&
            reminderReason &&
            reminderReason !== 'deliver' &&
            reminderReason !== 'opted_out' && (
              <p role="status" className="px-2 pb-2 text-xs text-tertiary">
                {t(`notifications.gate.${reminderReason}`)}
              </p>
            )}
          {isError ? (
            <div className="px-2 pb-2 text-sm text-tertiary" role="alert">
              <p>{t('notifications.error')}</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-1 text-xs text-indigo-400 hover:underline"
              >
                {t('notifications.retry')}
              </button>
            </div>
          ) : isPending ? (
            <p className="px-2 pb-2 text-sm text-tertiary" role="status">
              {t('notifications.loading')}
            </p>
          ) : items.length === 0 ? (
            <p className="px-2 pb-2 text-sm text-tertiary">{t('notifications.quiet')}</p>
          ) : (
            <ul className="space-y-0.5">
              {items.map((n, index) => (
                <li key={n.id} className="flex items-start gap-1">
                  <Link
                    prefetch={false}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className="block min-w-0 flex-1 rounded-lg px-2 py-1.5 hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                  >
                    <span
                      dir="auto"
                      className={`block text-sm ${TONE_STYLE[n.tone] ?? 'text-secondary'}`}
                    >
                      {title(n)}
                    </span>
                    {detail(n) && (
                      <span dir="auto" className="block text-xs text-tertiary">
                        {detail(n)}
                      </span>
                    )}
                  </Link>
                  {n.dismissible !== false && !dismissed.includes(n.id) && (
                    <button
                      type="button"
                      data-notification-dismiss=""
                      onClick={() => dismiss(n.id, index)}
                      className="min-h-11 px-2 text-xs text-tertiary hover:underline"
                    >
                      {t('notifications.dismiss')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {hiddenCount > 0 && !showDismissed && (
            <button
              type="button"
              onClick={() => setShowDismissed(true)}
              className="px-2 pt-1 text-xs text-indigo-400 hover:underline"
            >
              {t('notifications.dismissed.show', { n: hiddenCount })}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
