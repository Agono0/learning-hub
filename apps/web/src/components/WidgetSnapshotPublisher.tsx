'use client'

/**
 * Publishes the home-screen widget snapshot (Android only).
 *
 * Mounted once in `Providers`, so it runs on every screen: a widget that only refreshed when the
 * learner opened Today would show yesterday's streak on the morning they opened the review page.
 *
 * What it does, and why each part is here:
 *  - reads the dashboard through the SAME query key Today uses (`queryKeys.dashboard`), so opening
 *    Today does not fetch twice and this component adds no request of its own beyond the first;
 *  - republishes only when a fact that a widget draws actually changed (the signature below), so a
 *    re-render does not rewrite the shell's preferences every second;
 *  - refreshes on the app coming back to the foreground and on a slow timer, because a session can
 *    stay open across midnight and the "due today" count changes underneath it.
 *
 * It renders nothing and swallows publish failures: a widget that missed a sync says so itself
 * ("last synced …"), and a learner mid-review does not need a toast about it.
 */

import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { queryKeys } from '@/lib/query-keys'
import { buildWidgetSnapshot } from '@/platform/widget-snapshot'
import { homeWidgetsSupported, publishHomeWidgetSnapshot } from '@/platform/widgets'
import type { DashboardData } from '@/server/handlers/dashboard/route'

/** How often an open session re-reads the dashboard for the widget, in milliseconds. */
export const WIDGET_REPUBLISH_MS = 15 * 60 * 1000

/**
 * The facts a widget draws, as one string. Two payloads with the same signature would paint the
 * same widget, so the second one is not worth a preferences write.
 */
export function widgetSnapshotSignature(data: DashboardData): string {
  return [
    data.dateKey,
    data.dueCount,
    data.reviewsToday,
    data.reviewTarget,
    data.streak?.current ?? 0,
    data.xpToday,
    data.focusMinutesToday,
    data.agenda?.[0]?.kind ?? '',
    data.agenda?.[0]?.title ?? '',
    (data.degraded ?? []).join(','),
  ].join('|')
}

export function WidgetSnapshotPublisher() {
  const supported = homeWidgetsSupported()
  const query = useQuery<DashboardData>({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiGet<DashboardData>('/api/dashboard'),
    enabled: supported,
    staleTime: 60_000,
  })
  const refetch = query.refetch
  const data = query.data
  const publishedFor = useRef<string | null>(null)

  useEffect(() => {
    if (!data) return
    const signature = widgetSnapshotSignature(data)
    if (publishedFor.current === signature) return
    publishedFor.current = signature
    void publishHomeWidgetSnapshot(buildWidgetSnapshot(data, new Date()))
  }, [data])

  useEffect(() => {
    if (!supported || typeof document === 'undefined') return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refetch()
    }
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(onVisible, WIDGET_REPUBLISH_MS)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [supported, refetch])

  return null
}
