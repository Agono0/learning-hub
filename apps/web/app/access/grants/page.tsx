import { Suspense } from 'react'
import { AccessGrantPanel } from '@/components/access/AccessGrantPanel'

/**
 * /access/grants - the owner's access grant panel: who holds a grant on which page of the active
 * workspace, when a temporary one ends, and a revoke button on each row (spec 11 PRM-004).
 */
export default function AccessGrantsPage() {
  return (
    <Suspense fallback={null}>
      <AccessGrantPanel />
    </Suspense>
  )
}
