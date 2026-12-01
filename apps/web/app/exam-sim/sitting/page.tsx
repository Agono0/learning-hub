'use client'

/**
 * /exam-sim/sitting?attempt=N — one sitting of an exam profile (spec 24/03).
 * The attempt id is the only thing this route carries: everything else, the
 * paper included, comes from the server. useSearchParams needs a Suspense
 * boundary for the static export's prerender.
 */
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { ExamSittingStudio } from '@/components/exam-profiles/ExamSittingStudio'
import { Skeleton } from '@/ui'

function SittingFromParams() {
  const params = useSearchParams()
  const raw = Number(params.get('attempt') ?? '')
  const attemptId = Number.isInteger(raw) && raw > 0 ? raw : null
  return <ExamSittingStudio attemptId={attemptId} />
}

export default function ExamSittingPage() {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-64" />}>
      <SittingFromParams />
    </Suspense>
  )
}
