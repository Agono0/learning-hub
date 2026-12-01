'use client'

/**
 * /exam-sim/sitting?attempt=N — one sitting of an exam profile (spec 24/03).
 * The attempt id is the only thing this route carries: everything else, the
 * paper included, comes from the server.
 */
import { useSearchParams } from 'next/navigation'
import { ExamSittingStudio } from '@/components/exam-profiles/ExamSittingStudio'

export default function ExamSittingPage() {
  const params = useSearchParams()
  const raw = Number(params.get('attempt') ?? '')
  const attemptId = Number.isInteger(raw) && raw > 0 ? raw : null
  return <ExamSittingStudio attemptId={attemptId} />
}
