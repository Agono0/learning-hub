'use client'

/**
 * /shared/welcome?token=<invite> — the first screen after joining someone else's workspace
 * (spec 09.12, COL-151). A query parameter, not a path segment, because the native apps ship a static
 * export that cannot pre-render an id that only exists at runtime.
 */
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiGet, apiSend } from '@/lib/transport'
import { Callout, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { WorkspaceWelcome, type WorkspaceWelcomeView } from '@/components/share/WorkspaceWelcome'
import type { FirstEntryPlan } from '@learning-hub/core/workspace-onboarding'

interface WelcomeResponse {
  view: WorkspaceWelcomeView
  plan: FirstEntryPlan
}

function WelcomeInner() {
  const token = useSearchParams().get('token') ?? ''
  const { t, dir } = useAppTranslator()
  const [data, setData] = useState<WelcomeResponse | null>(null)
  const [failed, setFailed] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [dismissFailed, setDismissFailed] = useState(false)

  useEffect(() => {
    if (token === '') return
    let live = true
    apiGet<WelcomeResponse>(`/api/workspace-welcome?token=${encodeURIComponent(token)}`)
      .then((res) => {
        if (!live) return
        setData(res)
        // First entry is stamped once, on the read that showed the screen (COL-151 rule 9).
        void apiSend('/api/workspace-welcome', 'POST', { token, action: 'seen' }).catch(() => {})
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [token])

  // The checklist is hidden only once the write has landed; a failed write keeps it and says so.
  const dismiss = () => {
    setDismissFailed(false)
    apiSend('/api/workspace-welcome', 'POST', { token, action: 'dismiss-checklist' })
      .then(() => setDismissed(true))
      .catch(() => setDismissFailed(true))
  }

  if (token === '') {
    return (
      <div dir={dir} className="mx-auto max-w-xl p-4">
        <Callout tone="warning">{t('workspaceWelcome.tokenMissing')}</Callout>
      </div>
    )
  }
  if (failed) {
    return (
      <div dir={dir} className="mx-auto max-w-xl p-4">
        <Callout tone="warning">{t('workspaceWelcome.loadFailed')}</Callout>
      </div>
    )
  }
  if (!data) return <Skeleton className="mx-auto mt-8 h-40 max-w-xl" />
  return (
    <>
      {dismissFailed ? (
        <div dir={dir} className="mx-auto max-w-xl p-4 pb-0">
          <Callout tone="warning">{t('workspaceWelcome.dismissFailed')}</Callout>
        </div>
      ) : null}
      <WorkspaceWelcome
        view={data.view}
        plan={
          dismissed
            ? { ...data.plan, showChecklist: false, checklistHidden: 'dismissed' }
            : data.plan
        }
        onDismiss={data.plan.showChecklist ? dismiss : undefined}
      />
    </>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-8 h-40 max-w-xl" />}>
      <WelcomeInner />
    </Suspense>
  )
}
