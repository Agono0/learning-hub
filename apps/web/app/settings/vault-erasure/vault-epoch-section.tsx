'use client'

/**
 * The epoch section of the removal screen (spec 27 ENC-294, D2).
 *
 * What the rows prove: an epoch moved, when and why; which person and device has reported a wrap
 * since; and how many content rows sit under each epoch. A device whose wrap is older than the epoch
 * in force is the visible version of "it has not come back yet".
 *
 * What they do not prove, and what this section must not say: that a removal reached the other
 * devices, or that a wrap opens or refuses anything. No workspace key is ever created in this tree,
 * workspace content is stored in plain text, and the bytes a device reports are its private vault's
 * wrapped key (`vault-epoch-reporter.ts`). Revocation is authorization: the removal ends the person's
 * sessions and deletes their page grants in its own transaction
 * (`packages/db/src/repos/workspace-admin.ts`). Copy added to this screen stays inside what the rows
 * prove, which is what the four limit lines under the table are for.
 *
 * Nothing here decides access.
 *
 * Nothing here claims a main landmark: the app shell owns the page's single main element, so this
 * section sits in the same column rather than opening a second one.
 */
import { useCallback, useEffect, useState } from 'react'
import { Badge, Callout, EmptyState, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import { vaultDeviceId } from '@/lib/vault-epoch-reporter'
import '../settings-lane-catalogs'

interface DeviceRow {
  deviceId: string
  epoch: number
  pending: boolean
  behind: boolean
}

interface CustodianRow {
  custodianId: string
  devices: DeviceRow[]
  newestEpoch: number
  behind: boolean
}

interface EpochResponse {
  workspaceId: string
  currentEpoch: number
  moved: { epoch: number; reason: string; at: string; subjectId: string | null } | null
  epochs: {
    epoch: number
    previousEpoch: number | null
    reason: string
    at: string
    subjectId: string | null
  }[]
  custodians: CustodianRow[]
  behind: DeviceRow[]
  pending: DeviceRow[]
  contentByEpoch: { epoch: number; rows: number }[]
  limits: string[]
  thisDevice: (DeviceRow & { canReadCurrent: boolean }) | null
}

const REASON_KEYS: Record<string, string> = {
  member_removed: 'vaultepoch.reason.member_removed',
  custodian_removed: 'vaultepoch.reason.custodian_removed',
  rotation: 'vaultepoch.reason.rotation',
}

const LIMIT_KEYS: Record<string, string> = {
  aPersonWhoKeptACopyOfTheKeyOutsideTheWrapsStillHoldsIt:
    'vaultepoch.limit.aPersonWhoKeptACopyOfTheKeyOutsideTheWrapsStillHoldsIt',
  contentTheyCouldAlreadyReadStaysReadableToThem:
    'vaultepoch.limit.contentTheyCouldAlreadyReadStaysReadableToThem',
  aDeviceThatNeverConnectsAgainKeepsItsOldWrap:
    'vaultepoch.limit.aDeviceThatNeverConnectsAgainKeepsItsOldWrap',
  rotatingTheWorkspaceKeyItselfIsASeparateApprovedDecision:
    'vaultepoch.limit.rotatingTheWorkspaceKeyItselfIsASeparateApprovedDecision',
}

export function VaultEpochSection({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const fmt = useAppFormatters()
  const [view, setView] = useState<EpochResponse | null>(null)
  const [readFailed, setReadFailed] = useState(false)

  const load = useCallback(() => {
    setReadFailed(false)
    apiGet<EpochResponse>('/api/vault/epoch', { deviceId: vaultDeviceId(window.localStorage) })
      .then(setView)
      .catch(() => setReadFailed(true))
  }, [])

  useEffect(load, [load])

  const reasonLine = (reason: string): string => {
    const key = REASON_KEYS[reason]
    return key ? t(key) : reason
  }

  return (
    <section data-testid="vault-epoch" className="w-full pt-6" aria-labelledby="vault-epoch-h">
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
        <h2
          id="vault-epoch-h"
          className="text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          {t('vaultepoch.title')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">{t('vaultepoch.description')}</p>

        {readFailed ? (
          <div className="mt-4">
            <Callout tone="warning" title={t('vaultepoch.readFailed')}>
              {t('vaultepoch.readFailedNote')}
            </Callout>
          </div>
        ) : !view ? (
          <Skeleton className="mt-4 h-24 w-full rounded-xl" />
        ) : (
          <>
            <div className="mt-4 rounded-xl border border-neutral-200 px-3 py-2 dark:border-(--hub-border)">
              <p className="flex flex-wrap items-baseline gap-2 text-sm">
                <span className="text-tertiary">{t('vaultepoch.current')}</span>
                <span
                  data-testid="vault-epoch-current"
                  className="font-medium text-neutral-900 dark:text-neutral-100"
                >
                  {fmt.number(view.currentEpoch)}
                </span>
              </p>
              <p className="mt-1 text-xs text-tertiary">
                {view.moved
                  ? `${t('vaultepoch.movedAt', { date: fmt.date(new Date(view.moved.at), { dateStyle: 'medium' }) })} ${t('vaultepoch.movedBecause', { reason: reasonLine(view.moved.reason) })}`
                  : t('vaultepoch.neverBumped')}
              </p>
            </div>

            <div
              data-testid="vault-epoch-this-device"
              className="mt-4 rounded-xl border border-neutral-200 px-3 py-2 dark:border-(--hub-border)"
            >
              <h3 className="text-xs font-medium text-secondary">
                {t('vaultepoch.thisDevice.title')}
              </h3>
              <p className="mt-1 text-xs text-tertiary">
                {view.thisDevice === null
                  ? t('vaultepoch.thisDevice.none')
                  : view.thisDevice.canReadCurrent
                    ? t('vaultepoch.thisDevice.canRead', {
                        epoch: fmt.number(view.thisDevice.epoch),
                      })
                    : t('vaultepoch.thisDevice.cannotRead', {
                        epoch: fmt.number(view.thisDevice.epoch),
                        current: fmt.number(view.currentEpoch),
                      })}
              </p>
            </div>

            <h3 className="mt-5 text-xs font-medium text-secondary">
              {t('vaultepoch.wraps.title')}
            </h3>
            <p className="mt-1 text-xs text-tertiary">{t('vaultepoch.wraps.description')}</p>
            {view.custodians.length === 0 ? (
              <EmptyState title={t('vaultepoch.wraps.title')}>
                {t('vaultepoch.wraps.empty')}
              </EmptyState>
            ) : (
              <ul data-testid="vault-epoch-wraps" className="mt-3 flex flex-col gap-2">
                {view.custodians.flatMap((custodian) =>
                  custodian.devices.map((device) => (
                    <li
                      key={`${custodian.custodianId}:${device.deviceId}`}
                      className="flex flex-col gap-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_5rem_7rem] sm:items-baseline sm:gap-x-3 dark:border-(--hub-border)"
                    >
                      <span className="text-secondary break-words">{custodian.custodianId}</span>
                      <span className="text-tertiary break-words">{device.deviceId}</span>
                      <span className="text-tertiary">
                        {t('vaultepoch.wraps.epoch')} {fmt.number(device.epoch)}
                      </span>
                      <span className="flex flex-wrap gap-1">
                        {device.behind ? (
                          <Badge tone="warning">{t('vaultepoch.wraps.behind')}</Badge>
                        ) : (
                          <Badge tone="neutral">{t('vaultepoch.wraps.current')}</Badge>
                        )}
                        {device.pending ? (
                          <Badge tone="warning">{t('vaultepoch.wraps.pending')}</Badge>
                        ) : null}
                      </span>
                    </li>
                  )),
                )}
              </ul>
            )}
            {view.behind.length > 0 ? (
              <p className="mt-2 text-xs text-tertiary">{t('vaultepoch.wraps.behindNote')}</p>
            ) : null}

            <h3 className="mt-5 text-xs font-medium text-secondary">
              {t('vaultepoch.content.title')}
            </h3>
            <p className="mt-1 text-xs text-tertiary">{t('vaultepoch.content.description')}</p>
            {view.contentByEpoch.length === 0 ? (
              <p className="mt-2 text-sm text-tertiary">{t('vaultepoch.content.empty')}</p>
            ) : (
              <table data-testid="vault-epoch-content" className="mt-3 w-full text-sm">
                <thead>
                  <tr className="text-xs text-tertiary">
                    <th scope="col" className="text-start font-normal">
                      {t('vaultepoch.content.epoch')}
                    </th>
                    <th scope="col" className="text-start font-normal">
                      {t('vaultepoch.content.items')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {view.contentByEpoch.map((row) => (
                    <tr key={row.epoch}>
                      <td className="text-secondary">{fmt.number(row.epoch)}</td>
                      <td className="text-secondary">{fmt.number(row.rows)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <h3 className="mt-5 text-xs font-medium text-secondary">
              {t('vaultepoch.limits.title')}
            </h3>
            <ul
              data-testid="vault-epoch-limits"
              className="mt-2 flex list-disc flex-col gap-1 ps-5"
            >
              {view.limits.map((limit) => {
                const key = LIMIT_KEYS[limit]
                return key ? (
                  <li key={limit} className="text-xs text-tertiary">
                    {t(key)}
                  </li>
                ) : null
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
