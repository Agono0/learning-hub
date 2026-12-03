import { Suspense } from 'react'
import { AccessOverview } from '@/components/AccessOverview'

/**
 * /access - "what I can reach" (spec 11.103, PRM-1070 to PRM-1079). The screen reads the person's
 * own membership rows and grants through `/api/access/overview`; `?forMember=` opens the same view
 * for an admin, who needs the member-management capability and whose read is recorded first.
 */
export default function AccessPage() {
  return (
    <Suspense fallback={null}>
      <AccessOverview />
    </Suspense>
  )
}
