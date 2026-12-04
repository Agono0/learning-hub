'use client'

/**
 * /workspace-admin: the admin console (spec 15.4, 15.14, 15.2).
 * Members, ownership, domain join, plan and limits, and the danger zone, each on its own tab.
 * The panels act as the signed-in person and run the same pure rules the server runs, so a
 * refusal is stated next to the control rather than arriving as a failed request.
 */
import { Building2 } from 'lucide-react'
import { PageHeader } from '@/ui'
import { WorkspaceAdminConsole } from '@/components/workspace-admin/WorkspaceAdminConsole'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './workspace-admin-lane-catalogs'

export default function WorkspaceAdminPage() {
  const { t, dir } = useAppTranslator()
  return (
    <MotionSurface id="workspace-admin.page" as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <PageHeader
          title={t('l7.admin.page.title')}
          subtitle={t('l7.admin.page.subtitle')}
          icon={<Building2 className="h-5 w-5" />}
        />
        <WorkspaceAdminConsole />
      </div>
    </MotionSurface>
  )
}
