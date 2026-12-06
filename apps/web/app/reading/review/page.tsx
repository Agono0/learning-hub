'use client'
import React from 'react'
import { ReviewPanel } from '@/components/reading/ReviewPanel'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

/**
 * /reading/review: review a document without editing it (spec 18.36 CMT-001 to CMT-007).
 *
 * The page's frame reads the catalog like the panels under it, so an Arabic reader gets an Arabic
 * heading over Arabic comments rather than an English heading over an Arabic list.
 */
export default function ReviewPage() {
  const { t } = useReadingTranslator()
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 pb-28 sm:px-6">
      <ReadingSubNav current="/reading/review" />
      <h1 className="mb-1 text-3xl font-semibold">{t('review.page.title')}</h1>
      <p className="mb-4 text-sm text-tertiary">{t('review.page.subtitle')}</p>
      <ReviewPanel />
    </div>
  )
}
