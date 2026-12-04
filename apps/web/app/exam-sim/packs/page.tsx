import React from 'react'
import { ExamPacksStudio } from '@/components/exam-profiles/ExamPacksStudio'
import { MotionSurface } from '@/motion'

/** /exam-sim/packs — offline exam packs on this device (spec 24/07 ARE-086). */
export default function ExamPacksPage() {
  return (
    <MotionSurface id="exam-sim.packs">
      <ExamPacksStudio />
    </MotionSurface>
  )
}
