'use client'

/**
 * /workspace-admin: the admin console (spec 15.4, 15.14, 15.2).
 * Members, ownership, domain join, plan and limits, and the danger zone, each on its own tab.
 * The console draws the page header itself in every state, so this wrapper adds none. The panels
 * act as the signed-in person and run the same pure rules the server runs, so a refusal is stated
 * next to the control rather than arriving as a failed request.
 */
import { WorkspaceAdminConsole } from '@/components/workspace-admin/WorkspaceAdminConsole'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './workspace-admin-lane-catalogs'

export default function WorkspaceAdminPage() {
  const { dir } = useAppTranslator()
  return (
    <MotionSurface id="workspace-admin.page" as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <WorkspaceAdminConsole />
      </div>
    </MotionSurface>
  )
}
