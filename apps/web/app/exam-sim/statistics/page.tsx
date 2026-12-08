import React from 'react'
import { ExamStatisticsStudio } from '@/components/exam-profiles/ExamStatisticsStudio'

/**
 * /exam-sim/statistics: per-topic accuracy, the paper's trend and repeated misses (spec 24/11 ARE-142).
 *
 * `?profileId=` picks the paper, so a link from the exam row or from the history list opens the
 * statistics of that paper rather than of whichever one happens to be first (ARE-142 rule 4).
 */
export default function ExamStatisticsPage({
  searchParams,
}: {
  searchParams?: { profileId?: string | string[] }
}) {
  const raw = Array.isArray(searchParams?.profileId)
    ? searchParams?.profileId[0]
    : searchParams?.profileId
  const requested = Number(raw ?? '')
  return (
    <ExamStatisticsStudio
      initialProfileId={Number.isInteger(requested) && requested > 0 ? requested : null}
    />
  )
}
