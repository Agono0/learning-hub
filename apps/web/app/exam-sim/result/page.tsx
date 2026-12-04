'use client'

/**
 * /exam-sim/result?id=N - a closed sitting as a stable, linkable result page (spec 24.38 ARE-327).
 * The attempt id is the only thing the route carries; the score, the breakdown and the review come
 * from the stored attempt. `print.css` is what makes printing it produce one clean page.
 */
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { ExamResultView } from '@/components/exam-profiles/ExamResultView'
import { Skeleton } from '@/ui'
import './print.css'

function ResultFromParams() {
  const params = useSearchParams()
  const raw = Number(params.get('id') ?? '')
  const attemptId = Number.isInteger(raw) && raw > 0 ? raw : null
  return <ExamResultView attemptId={attemptId} />
}

export default function ExamResultPage() {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-64" />}>
      <ResultFromParams />
    </Suspense>
  )
}
