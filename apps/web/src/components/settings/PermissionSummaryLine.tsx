'use client'

/**
 * The one-line device permission summary on /settings; the Permission Center holds the detail.
 *
 * The three states are separate on purpose. While the probe is in flight the panel says nothing
 * about the device: "unavailable" is a claim, and a snapshot that has not answered yet has not
 * earned it. Only a rejected snapshot is unavailable, and only a snapshot renders the readiness
 * line.
 */
import type { ReactElement } from 'react'
import { permissionSummaryLine } from '@learning-hub/core/permissions'
import { usePermissionSnapshot } from '@/lib/use-permissions'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

export function PermissionSummaryLine(): ReactElement {
  const snapshot = usePermissionSnapshot()
  const { t } = useAppTranslator()
  if (snapshot.isError) {
    return (
      <p className="text-xs text-tertiary">
        Permission status unavailable on this device — open the Permission Center for details.
      </p>
    )
  }
  if (!snapshot.data) {
    return <p className="text-xs text-tertiary">{t('settings.permissions.checking')}</p>
  }
  return <p className="text-sm text-body">{permissionSummaryLine(snapshot.data)}</p>
}
