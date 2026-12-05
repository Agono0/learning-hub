'use client'

/**
 * /permissions — Permission Center.
 *
 * The single screen where a user sees every capability Learning HUB can ask
 * the OS for, what each unlocks, what breaks without it, and how to grant it
 * (prompted when possible, guided into OS settings when not). Reaches the
 * review features it protects only through the user's explicit choice —
 * autonomy-preserving permission onboarding (Deci & Ryan 1985).
 */
import { ShieldCheck } from 'lucide-react'
import { PermissionCenter } from '@/components/PermissionCenter'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './permissions-lane-catalogs'

export default function PermissionsPage() {
  const { t } = useAppTranslator()
  return (
    <MotionSurface id="permissions.page" as="div" className="space-y-5 pb-8">
      <PageHeader
        title={t('permission.page.title')}
        subtitle={t('permission.page.subtitle')}
        icon={<ShieldCheck className="h-5 w-5" />}
      />
      <PermissionCenter />
    </MotionSurface>
  )
}
