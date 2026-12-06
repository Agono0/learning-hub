'use client'

import React from 'react'

/**
 * Notes to course authors (spec 20.22 LMS-216, LMS-221). The page only hosts the panel: the rules are
 * in `@learning-hub/core/courses/feedback` and `feedback-queue`, the route is `/api/course-authoring`.
 */
import { LearnerFeedbackPanel } from '@/components/LearnerFeedbackPanel'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

export default function CourseFeedbackPage() {
  const { t } = useAppTranslator()
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <PageHeader title={t('lmsfb.title')} />
      <LearnerFeedbackPanel />
    </div>
  )
}
