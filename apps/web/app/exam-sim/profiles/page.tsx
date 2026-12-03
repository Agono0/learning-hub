import React from 'react'
import { ExamProfilesStudio } from '@/components/exam-profiles/ExamProfilesStudio'
import { ExamResumeBanner } from '@/components/exam-profiles/ExamResumeBanner'

/** /exam-sim/profiles — exam papers as data (spec 24/01 ARE-001 to ARE-006). */
export default function ExamProfilesPage() {
  return (
    <>
      <div className="container max-w-3xl pt-6 empty:hidden">
        <ExamResumeBanner />
      </div>
      <ExamProfilesStudio />
    </>
  )
}
