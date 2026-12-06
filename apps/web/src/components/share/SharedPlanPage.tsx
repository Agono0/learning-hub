'use client'

/**
 * /share/plan/:token — the reader's side of a plan share (spec 19.14, PLN-230 to PLN-235).
 *
 * The page reads one payload from the route and hands it to `SharedPlanView`; it adds no data of its
 * own, so what a visitor sees is exactly the named subset the owner allowed. The reader's own
 * calendar day goes with the request, because "days remaining" counts from their date and not the
 * server's. A dead link is one answer: the missing state never says whether the plan exists.
 */
import React from 'react'
import { useParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reportWriteFailure } from '@/lib/write-failure'
import type { CopiedPlan, SharedPlanPayload } from '@learning-hub/core/share/plan-view'
import { EmptyState, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { CopiedPlansPanel } from '@/components/share/CopiedPlansPanel'
import { SharedPlanView, type CopyState } from '@/components/share/SharedPlanView'

interface ViewResponse {
  payload: SharedPlanPayload
  readOnly: true
}

/** The reader's own calendar day as YYYY-MM-DD, so "days remaining" counts from their date. */
function calendarDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function SharedPlanPage() {
  const params = useParams<{ token: string }>()
  const token = typeof params?.token === 'string' ? params.token : ''
  const { t, dir } = useAppTranslator()
  const queryClient = useQueryClient()
  const today = calendarDay(new Date())

  const { data, isError, isLoading } = useQuery<ViewResponse>({
    queryKey: ['plan-share-view', token, today],
    queryFn: () =>
      apiGet<ViewResponse>(
        `/api/share/plan/view?token=${encodeURIComponent(token)}&today=${today}`,
      ),
    enabled: token !== '',
    retry: false,
  })

  const copy = useMutation<{ plan: CopiedPlan }, Error>({
    mutationFn: () =>
      apiSend<{ plan: CopiedPlan }>('/api/share/plan/copy', 'POST', { token, today }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['plan-copies'] }),
    onError: (err) => reportWriteFailure(err, 'that plan copy'),
  })
  const copyState: CopyState = copy.isPending
    ? 'busy'
    : copy.isSuccess
      ? 'done'
      : copy.isError
        ? /copy_off|not allowed|owner did not/i.test(copy.error.message)
          ? 'off'
          : 'error'
        : 'idle'

  if (isLoading) return <Skeleton className="mx-auto mt-8 h-40 max-w-xl" />
  if (isError || !data) {
    return (
      <div dir={dir} className="mx-auto max-w-xl p-4">
        <EmptyState
          title={t('planShare.view.missing')}
          description={t('planShare.view.missingBody')}
        />
      </div>
    )
  }
  return (
    <>
      <SharedPlanView payload={data.payload} onCopy={() => copy.mutate()} copyState={copyState} />
      {copy.isSuccess ? <CopiedPlansPanel /> : null}
    </>
  )
}
