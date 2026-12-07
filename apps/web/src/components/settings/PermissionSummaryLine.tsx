'use client'

/**
 * The one-line device permission summary on /settings; the Permission Center holds the detail.
 *
 * The three states are separate on purpose. While the probe is in flight the panel says nothing
 * about the device: "unavailable" is a claim, and a snapshot that has not answered yet has not
 * earned it. Only a rejected snapshot is unavailable, and only a snapshot renders the readiness
 * line.
 *
 * The readiness line goes through the catalog rather than `permissionSummaryLine`, which returns
 * English prose: an Arabic reader got "0 of 2 granted · notifications, web notifications pending"
 * under an Arabic heading. The permission titles come from `usePermissionCopy`, so the pending list
 * is in the reader's language and the reader's list separator.
 */
import type { ReactElement } from 'react'
import { permissionReadiness } from '@learning-hub/core/permissions'
import { usePermissionSnapshot } from '@/lib/use-permissions'
import { usePermissionCopy } from '@/lib/permission-copy'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

export function PermissionSummaryLine(): ReactElement {
  const snapshot = usePermissionSnapshot()
  const pc = usePermissionCopy()
  const { t } = useAppTranslator()
  if (snapshot.isError) {
    return <p className="text-xs text-tertiary">{t('settings.permissions.unavailable')}</p>
  }
  if (!snapshot.data) {
    return <p className="text-xs text-tertiary">{t('settings.permissions.checking')}</p>
  }
  const readiness = permissionReadiness(snapshot.data)
  const params = { granted: readiness.grantedCount, total: readiness.applicableCount }
  const summary =
    readiness.applicableCount === 0
      ? t('permission.center.readiness.none')
      : readiness.grantedCount === readiness.applicableCount
        ? t('permission.center.readiness.all')
        : readiness.actionable.length === 0
          ? t('permission.center.readiness.partial', params)
          : t('permission.center.readiness.pending', {
              ...params,
              // Same words the Permission Center header uses: lowercased titles, in the reader's
              // list separator. The separator is a catalog key, so Arabic gets the Arabic comma
              // and no component has to guess it from `dir`.
              pending: readiness.actionable
                .map((id) => pc.title(id).toLowerCase())
                .join(t('common.list.separator')),
            })
  return <p className="text-sm text-body">{summary}</p>
}
