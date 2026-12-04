'use client'

/**
 * Paired devices (spec 26). Lists the installs this device trusted for sync, with the key fingerprint the
 * user confirmed, and lets the user remove one. A paired device is a sync peer only: the note on the page
 * says so, because trust here is easy to mistake for sign-in.
 */
import { useCallback, useEffect, useState } from 'react'
import { MonitorSmartphone, ShieldCheck } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { PairingFlow } from '@/components/PairingFlow'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

interface PairedDevice {
  deviceId: string
  name: string
  platform: string
  appVersion: string
  fingerprint: string
  pairedAt: string
  lastSeenAt: string | null
}

function formatWhen(iso: string, locale: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function PairedDevicesPanel({ locale: localeProp }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = localeProp ?? stored ?? 'en'
  const { t } = useAppTranslator(locale)
  const [devices, setDevices] = useState<PairedDevice[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [revokeError, setRevokeError] = useState(false)
  const [confirming, setConfirming] = useState<string | null>(null)

  const load = useCallback(() => {
    apiGet<{ devices: PairedDevice[] }>('/api/devices/pairing')
      .then((body) => {
        setDevices(body.devices)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [])

  useEffect(load, [load])

  async function revoke(deviceId: string) {
    setConfirming(null)
    setRevokeError(false)
    try {
      await apiSend('/api/devices/pairing', 'POST', { action: 'revoke', deviceId })
      load()
    } catch {
      setRevokeError(true)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('devices.title')}
        subtitle={t('devices.subtitle')}
        icon={<MonitorSmartphone className="h-5 w-5" />}
      />
      <Callout tone="neutral">
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {t('devices.trust.note')}
        </span>
      </Callout>
      <PairingFlow locale={locale} onPaired={load} />
      {revokeError ? <Callout tone="danger">{t('devices.revoke.failed')}</Callout> : null}

      {failed ? (
        <EmptyState title={t('devices.error.title')}>{t('devices.error.body')}</EmptyState>
      ) : !devices ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : devices.length === 0 ? (
        <EmptyState title={t('devices.empty.title')}>{t('devices.empty.body')}</EmptyState>
      ) : (
        <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
          <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {t('devices.list.title')}
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {devices.map((device) => (
              <li
                key={device.deviceId}
                className="flex flex-col gap-3 rounded-xl border border-neutral-200 dark:border-(--hub-border) p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span className="flex items-center gap-2 font-medium text-neutral-900 dark:text-neutral-100">
                    <span className="truncate" dir="auto">
                      {device.name}
                    </span>
                    <Badge>{t(`devices.platform.${device.platform}`)}</Badge>
                  </span>
                  <span className="text-tertiary">
                    {t('devices.row.version')}: <bdi>{device.appVersion}</bdi>
                  </span>
                  <span className="text-tertiary">
                    {t('devices.row.pairedAt')}: {formatWhen(device.pairedAt, locale)}
                  </span>
                  <span className="text-tertiary">
                    {t('devices.row.lastSeen')}:{' '}
                    {device.lastSeenAt
                      ? formatWhen(device.lastSeenAt, locale)
                      : t('devices.row.neverSeen')}
                  </span>
                  <span className="text-tertiary">
                    {t('devices.row.fingerprint')}:{' '}
                    <bdi className="font-mono text-secondary">{device.fingerprint}</bdi>
                  </span>
                </div>
                {confirming === device.deviceId ? (
                  <div className="flex max-w-xs flex-col gap-2 text-sm text-secondary">
                    <span>{t('devices.revoke.confirm')}</span>
                    <span className="flex gap-2">
                      <Button onClick={() => void revoke(device.deviceId)}>
                        {t('devices.revoke.yes')}
                      </Button>
                      <Button variant="secondary" onClick={() => setConfirming(null)}>
                        {t('devices.pair.cancel')}
                      </Button>
                    </span>
                  </div>
                ) : (
                  <Button variant="secondary" onClick={() => setConfirming(device.deviceId)}>
                    {t('devices.revoke')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
