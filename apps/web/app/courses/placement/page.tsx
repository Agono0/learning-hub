'use client'

import React, { Suspense } from 'react'

/**
 * Placement check (?id= course). Optional: a short check that starts the plan at the right unit.
 * The page only hosts the check; the rules, the grading and the result live in the server route
 * (`/api/onboarding/placement`) and the core module `courses/placement`.
 */
import { PlacementCheck } from '@/components/PlacementCheck'
import { useIdParam } from '@/lib/use-id-param'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Callout, PageHeader, Skeleton } from '@/ui'

function Placement() {
  const id = useIdParam()
  const { t } = useAppTranslator()
  if (id === null) return <Callout tone="info">{t('placementCheck.noCourse')}</Callout>
  return (
    <div className="space-y-4">
      <PageHeader title={t('placement.title')} />
      <PlacementCheck courseId={id} t={t} />
    </div>
  )
}

export default function PlacementPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Placement />
    </Suspense>
  )
}
