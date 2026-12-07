'use client'

/**
 * Recent activity for the private vault (ENC-038). Device local rows: what happened on
 * this device and when. No values, ever: the rows only carry an action, an item id and a
 * time, so there is nothing here to leak. The list is only mounted while the vault is
 * unlocked, and the controller answers with nothing when it is locked.
 */
import { useCallback, useEffect, useState } from 'react'
import { type AccessAction, type AccessRow } from '@learning-hub/core/private-vault/access-log'
import { Skeleton } from '@/ui'
import { useAppFormatters } from '@/lib/format'
import type { PrivateVaultController } from '@/lib/private-vault-controller'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

type T = (key: string, vars?: Record<string, string | number>) => string

const LABEL: Record<AccessAction, string> = {
  unlock: 'privatevault.activity.unlock',
  unlock_failed: 'privatevault.activity.unlockFailed',
  lock: 'privatevault.activity.lock',
  copy: 'privatevault.activity.copy',
  clipboard_clear: 'privatevault.activity.clipboardClear',
  item_created: 'privatevault.activity.itemCreated',
  item_updated: 'privatevault.activity.itemUpdated',
  item_deleted: 'privatevault.activity.itemDeleted',
  export: 'privatevault.activity.export',
  import: 'privatevault.activity.import',
  reveal: 'privatevault.activity.reveal',
  recovery_confirmed: 'privatevault.activity.recoveryConfirmed',
}

export function VaultActivity({ ctl, t }: { ctl: PrivateVaultController; t: T }) {
  const fmt = useAppFormatters()
  const [rows, setRows] = useState<AccessRow[] | null>(null)

  const refresh = useCallback(() => {
    setRows(ctl.activity())
  }, [ctl])

  useEffect(() => {
    refresh()
    return ctl.subscribe(refresh)
  }, [ctl, refresh])

  const recent = rows ? [...rows].reverse().slice(0, 20) : null

  return (
    <section className="space-y-2" aria-labelledby="pv-activity-h" data-testid="vault-activity">
      <h4 id="pv-activity-h" className="text-sm font-semibold text-strong">
        {t('privatevault.activity.heading')}
      </h4>
      <p className="text-xs text-tertiary">{t('privatevault.activity.retention', { days: 90 })}</p>
      <div aria-live="polite" aria-busy={rows === null}>
        {recent === null ? (
          <Skeleton className="h-12 w-full" />
        ) : recent.length === 0 ? (
          <p
            className="panel-inset rounded-2xl px-4 py-3 text-sm text-secondary"
            data-testid="vault-activity-empty"
          >
            {t('privatevault.activity.empty')}
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-[var(--hub-border)]">
            {recent.map((row, i) => (
              <li
                key={`${row.at}-${i}`}
                data-testid="vault-activity-row"
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="text-secondary">{t(LABEL[row.action])}</span>
                <time
                  className="shrink-0 text-xs text-tertiary"
                  dateTime={new Date(row.at).toISOString()}
                >
                  {fmt.date(new Date(row.at), { dateStyle: 'medium', timeStyle: 'short' })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
