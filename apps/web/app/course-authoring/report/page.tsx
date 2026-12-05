import React from 'react'
import { ReportWrongAnswer } from '@/components/course-authoring/ReportWrongAnswer'

/**
 * /course-authoring/report: the learner's report on a wrong marked answer (LMS-219), reachable
 * without opening a sitting. The same control mounts on an item view by passing that item's id.
 */
export default function ReportWrongAnswerPage() {
  return <ReportWrongAnswer />
}
