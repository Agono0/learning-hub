'use client'

/**
 * Links and imports (spec 25, PLAT-538, PLAT-545, PLAT-550, PLAT-553). Shows what this device turned away or
 * set aside, as reason codes and counts only, and offers to drop an import that stopped partway. No link text
 * and no file name is ever shown or stored in the log.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { Link2 } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { ConfirmDialog } from '@/ui/ConfirmDialog'
import { MotionSurface } from '@/motion'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import {
  dismissPrivateBanner,
  readStorageHealth,
  type StorageHealth,
} from '@/platform/storage-health'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/l8d-platform'
import { currentNumerals } from '@/lib/format'

interface IntakeState {
  events: {
    at: string
    kind: string
    outcome: string
    reason: string
    platform: string
    count: number
  }[]
  totals: { kind: string; outcome: string; reason: string; total: number }[]
  unfinishedImport: { batchId: string; startedAt: string; total: number; pending: number } | null
}

function formatWhen(iso: string, locale: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function formatBytes(bytes: number, locale: string): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i += 1
  }
  return `${formatNumber(value, locale, { maximumFractionDigits: 1 }, currentNumerals())} ${units[i]}`
}

export function PlatformIntakePanel({ locale: localeProp }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = localeProp ?? stored ?? 'en'
  const { t } = useAppTranslator(locale)
  const [state, setState] = useState<IntakeState | null>(null)
  const [failed, setFailed] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [health, setHealth] = useState<StorageHealth | null>(null)
  const [pendingDiscard, setPendingDiscard] = useState<string | null>(null)
  useEffect(() => {
    void readStorageHealth().then(setHealth)
  }, [])

  const load = useCallback(() => {
    apiGet<IntakeState>('/api/platform/intake')
      .then((body) => {
        setState(body)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [])
  useEffect(load, [load])

  const reasonLabel = (reason: string) => {
    const key = `platform.intake.reason.${reason}`
    const text = t(key)
    return text === key ? t('platform.intake.reason.other') : text
  }

  async function clearLog() {
    setActionError(null)
    try {
      await apiSend('/api/platform/intake', 'POST', { action: 'clear-log' })
      load()
    } catch {
      setActionError(t('platform.intake.clear.failed'))
    }
  }

  async function discard(batchId: string) {
    setActionError(null)
    try {
      await apiSend('/api/platform/intake', 'POST', { action: 'discard', batchId })
      load()
    } catch {
      setActionError(t('platform.intake.resume.discard.failed'))
    }
  }

  const open = state?.unfinishedImport ?? null

  return (
    <div className="flex w-full flex-col gap-6">
      <MotionSurface id="platform.intake" className="flex flex-col gap-6">
        <PageHeader
          title={t('platform.intake.title')}
          subtitle={t('platform.intake.subtitle')}
          icon={<Link2 className="h-5 w-5" />}
        />
        <Callout tone="neutral">{t('platform.intake.note')}</Callout>
        {actionError ? <Callout tone="danger">{actionError}</Callout> : null}

        {health?.privateMode.show ? (
          <Callout tone="warning">
            <span className="flex flex-col gap-2">
              <strong>{t('platform.private.banner.title')}</strong>
              <span>
                {t('platform.private.banner.body', {
                  features: health.privateMode.unavailable
                    .map((feature) => t(`platform.private.feature.${feature}`))
                    .join(', '),
                })}
              </span>
              <span>
                <Button
                  variant="secondary"
                  onClick={() => {
                    dismissPrivateBanner()
                    setHealth({ ...health, privateMode: { show: false, unavailable: [] } })
                  }}
                >
                  {t('platform.private.banner.dismiss')}
                </Button>
              </span>
            </span>
          </Callout>
        ) : null}

        {health ? (
          <section className="flex flex-col gap-2 rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('platform.storage.title')}
            </h2>
            {health.quota.usageBytes !== null && health.quota.effectiveQuotaBytes !== null ? (
              <p className="text-sm text-secondary">
                {t('platform.storage.usage', {
                  used: formatBytes(health.quota.usageBytes, locale),
                  quota: formatBytes(health.quota.effectiveQuotaBytes, locale),
                })}
              </p>
            ) : null}
            <p className="text-sm text-secondary">
              {t(`platform.storage.level.${health.quota.level}`)}
            </p>
            <p className="text-sm text-secondary">
              {t(`platform.storage.persist.${health.persistence}`)}
            </p>
          </section>
        ) : null}

        {open ? (
          <section
            className="flex flex-col gap-3 rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur"
            aria-label={t('platform.intake.resume.title')}
          >
            <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('platform.intake.resume.title')}
            </h2>
            <p className="text-sm text-secondary">
              {t('platform.intake.resume.body', { pending: open.pending, total: open.total })}
            </p>
            <div>
              <Button variant="secondary" onClick={() => setPendingDiscard(open.batchId)}>
                {t('platform.intake.resume.discard')}
              </Button>
            </div>
          </section>
        ) : null}

        {failed ? (
          <EmptyState title={t('platform.intake.error.title')}>
            {t('platform.intake.error.body')}
          </EmptyState>
        ) : !state ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : state.events.length === 0 ? (
          <EmptyState title={t('platform.intake.empty.title')}>
            {t('platform.intake.empty.body')}
          </EmptyState>
        ) : (
          <>
            <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
              <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                {t('platform.intake.totals.title')}
              </h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-secondary">
                {state.totals.map((row) => (
                  <li
                    key={`${row.kind}-${row.outcome}-${row.reason}`}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <Badge>{t(`platform.intake.kind.${row.kind}`)}</Badge>
                    <span>{t(`platform.intake.outcome.${row.outcome}`)}</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {reasonLabel(row.reason)}
                    </span>
                    <span className="ms-auto tabular-nums">
                      {t('platform.intake.count', { count: row.total })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
              <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                {t('platform.intake.recent.title')}
              </h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-secondary">
                {state.events.map((event, index) => (
                  <li key={`${event.at}-${index}`} className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums">{formatWhen(event.at, locale)}</span>
                    <Badge>{t(`platform.intake.kind.${event.kind}`)}</Badge>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {reasonLabel(event.reason)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <Button variant="secondary" onClick={() => void clearLog()}>
                  {t('platform.intake.clear')}
                </Button>
              </div>
            </section>
          </>
        )}
        {/* Discarding an unfinished import throws the rest of it away and cannot be undone, so it
          goes through the app's one confirmation surface rather than firing from the button. */}
        <ConfirmDialog
          open={pendingDiscard !== null}
          title={t('platform.intake.resume.discard.confirm')}
          description={
            open
              ? t('platform.intake.resume.body', { pending: open.pending, total: open.total })
              : undefined
          }
          confirmLabel={t('platform.intake.resume.discard')}
          cancelLabel={t('focus.confirm.cancel')}
          destructive
          onConfirm={() => {
            const batchId = pendingDiscard
            setPendingDiscard(null)
            if (batchId) void discard(batchId)
          }}
          onCancel={() => setPendingDiscard(null)}
        />
      </MotionSurface>
    </div>
  )
}
