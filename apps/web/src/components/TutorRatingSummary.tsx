'use client'

/**
 * The only rating surface there is (spec SOC-403 rule 5). It draws an aggregate and nothing else:
 * below the minimum count it draws nothing at all, so no score, no count and no "not enough yet"
 * can be read off it. No rating is ever shown beside a person.
 */
import React from 'react'
import { RATING_MAX } from '@learning-hub/core/tutoring/ratings'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9d-tutor-lifecycle'

export interface RatingAggregateView {
  average: number
  count: number
}

export function RatingSummary({
  aggregate,
  locale,
}: {
  aggregate: RatingAggregateView | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  if (!aggregate) return null
  return (
    <p className="text-xs text-faint" data-testid="rating-aggregate">
      {t.t('l9.ratings.summary', {
        average: aggregate.average,
        count: aggregate.count,
        scale: RATING_MAX,
      })}
    </p>
  )
}
