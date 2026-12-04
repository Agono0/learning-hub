'use client'

/**
 * /share/plan/accept?invite=<id> — the named person accepts their invite (PLN-231 rule 5).
 *
 * A query-parameter page, not a path segment, because the native apps ship a static export that
 * cannot pre-render an id that only exists at runtime (the same convention as /shared/join).
 */
import { Suspense } from 'react'
import { PlanInviteAccept } from '@/components/share/PlanInviteAccept'

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PlanInviteAccept />
    </Suspense>
  )
}
