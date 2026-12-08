'use client'

/**
 * TrackedTaskTitle (#7698) — the tab-title half of tracked-task state, mounted in the app shell
 * beside `RouteTitle`.
 *
 * Title priority is decided (Learning Hub product owner): a running focus session beats a tracked
 * task, and a tracked task beats the route title. So the tracked title is only written while
 * something is tracked and no session is running, and `RouteTitle` keeps arbitrating everything
 * else through `shouldWriteTitle` rather than a fourth writer appearing in the shell.
 *
 * `useTrackedTitle` restores the app default on unmount, which is right for a page but wrong here:
 * this component outlives a session, so when tracking ends (or a session takes the chrome) the
 * route title is handed back explicitly. That is the one line of arbitration this file owns.
 */
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { DEFAULT_TAB_TITLE } from '@learning-hub/core/tasks/work-context'
import { formatDocumentTitle, routeTitleKey } from '@/lib/route-titles'
import { useStoredSetting } from '@/lib/settings-store'
import { useTrackedTask } from '@/lib/tracked-task'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useOptionalGlobalTimer } from '@/lib/use-global-timer'
import { useTrackedTitle } from '@/lib/use-tracked-title'

export function TrackedTaskTitle() {
  const tracked = useTrackedTask()
  const timer = useOptionalGlobalTimer()
  const pathname = usePathname()
  const locale = useStoredSetting<string>('language.locale')
  const tr = useAppTranslator(locale)

  const tracking = tracked.taskId !== null && tracked.title !== null
  // A running session owns the chrome; the tracked title waits for it to end.
  const sessionRunning = timer?.focusing ?? false
  const owned = tracking && !sessionRunning

  const currentTask =
    tracking && tracked.title !== null
      ? { title: tracked.title, timeSpentOnDay: tracked.timeSpentOnDay }
      : null

  useTrackedTitle({
    currentTask,
    // The day total only matters when nothing is tracked, which is exactly when this hook is
    // disabled, so the tracked task is the only entry the totals ever see here.
    tasks:
      currentTask !== null && tracked.taskId !== null
        ? [
            {
              id: tracked.taskId,
              projectId: null,
              tagIds: [],
              timeSpentOnDay: currentTask.timeSpentOnDay,
              title: currentTask.title,
            },
          ]
        : [],
    enabled: owned,
  })

  const wasOwned = useRef(false)
  useEffect(() => {
    if (owned) {
      wasOwned.current = true
      return
    }
    if (!wasOwned.current) return
    wasOwned.current = false
    const key = routeTitleKey(pathname ?? '/')
    document.title = key ? formatDocumentTitle(tr.t(key)) : DEFAULT_TAB_TITLE
  }, [owned, pathname, tr])

  return null
}

export default TrackedTaskTitle
