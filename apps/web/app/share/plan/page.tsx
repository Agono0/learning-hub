'use client'

/**
 * /share/plan — share one saved study plan, and manage the links already made (spec 19.14).
 *
 * A screen of its own rather than a panel bolted onto the planner: sharing that leaves the device is
 * a privacy surface, and it deserves one place where the scope, the link and the withdraw action are
 * all in view. The planner stays a planning screen.
 */
import { PageHeader } from '@/ui'
import { PlanSharePanel } from '@/components/share/PlanSharePanel'

export default function SharePlanPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Share a study plan"
        subtitle="One saved plan, one link. You choose what it shows, and you can withdraw it whenever you like."
      />
      <PlanSharePanel />
    </div>
  )
}
