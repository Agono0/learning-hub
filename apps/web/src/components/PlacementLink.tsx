'use client'

/**
 * The way into the placement check from a course page (ONB-1, LMS-081). It asks the placement route
 * whether this course has a check and shows one quiet link when it does; a course with no check, a
 * draft course or a failed read shows nothing at all, so the page never offers a door that opens
 * onto "no check". A learner who has taken it sees where they were placed. Nothing here is required.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

interface Offer {
  latest: { placedUnit: { title: string } | null } | null
}

export function PlacementLink({ courseId, locale }: { courseId: number; locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [offer, setOffer] = useState<Offer | null>(null)

  useEffect(() => {
    let alive = true
    apiGet<Offer>('/api/onboarding/placement', { courseId })
      .then((res) => {
        if (alive) setOffer(res)
      })
      .catch(() => {
        if (alive) setOffer(null)
      })
    return () => {
      alive = false
    }
  }, [courseId])

  if (!offer) return null
  const unit = offer.latest?.placedUnit?.title
  return (
    <Link
      href={`/courses/placement?id=${courseId}`}
      className="mt-2 block text-sm text-tertiary hover:underline [@media(pointer:coarse)]:min-h-11"
      data-testid="placement-link"
    >
      {offer.latest
        ? t('placementCheck.link.done', { unit: unit ?? '' })
        : t('placementCheck.link')}
    </Link>
  )
}
