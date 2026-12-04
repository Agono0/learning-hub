import React from 'react'
import { ExamDisputeQueue } from '@/components/exam-profiles/ExamDisputeQueue'

/** /exam-sim/disputes: the disputes waiting on a grader in this workspace (spec 24.60 ARE-470). */
export default function ExamDisputesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6">
      <ExamDisputeQueue />
    </div>
  )
}
