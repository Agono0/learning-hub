'use client'

/**
 * The billing settings section (spec 15, BIL-003, ADX-005): the workspace's billing currency and
 * billing timezone, on their own settings page so the screen and the settings cannot disagree.
 *
 * The currency is shown read-only once an invoice exists, with the reason: after the first invoice a
 * change is a support action, because a converted total is not the same total (BIL-003 rule 1). The
 * timezone stays editable, and its own line says what it moves: future usage windows, never past
 * usage (USE-002 rule 5). Every write goes through the settings repo, so it is validated and audited
 * like every other workspace setting (ADX-005 rule 2).
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

const WORKSPACE_KEY = 'pages-active-workspace'

interface SettingsPayload {
  workspaceId: string
  currency: string
  timeZone: string
  currencyEditable: boolean
  invoiceCount: number
}

export function BillingSettings() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [data, setData] = useState<SettingsPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [currency, setCurrency] = useState('')
  const [timeZone, setTimeZone] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setWorkspaceId(window.localStorage.getItem(WORKSPACE_KEY))
  }, [])

  const load = useCallback(async () => {
    if (!workspaceId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const payload = await apiGet<SettingsPayload>('/api/billing/settings', { workspaceId })
      setData(payload)
      setCurrency(payload.currency)
      setTimeZone(payload.timeZone)
    } catch {
      setError(t('billing.settings.error'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, t])

  useEffect(() => {
    void load()
  }, [load])

  const save = useCallback(
    async (key: 'billingCurrency' | 'billingTimezone', value: string) => {
      if (!workspaceId) return
      setBusy(true)
      setError(null)
      setNotice(null)
      try {
        await apiSend(
          `/api/billing/settings?workspaceId=${encodeURIComponent(workspaceId)}`,
          'POST',
          { key, value },
        )
        setNotice(t('billing.settings.saved'))
        await load()
      } catch {
        setError(t('billing.settings.invalid'))
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, load, t],
  )

  if (loading) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('billing.settings.title')} subtitle={t('billing.settings.subtitle')} />
        <Skeleton className="h-32 w-full" />
        <p className="text-sm text-neutral-500">{t('billing.settings.loading')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('billing.settings.title')}
        subtitle={t('billing.settings.subtitle')}
        actions={
          <Link className="text-sm underline" href="/billing">
            {t('billing.settings.open')}
          </Link>
        }
      />

      {notice ? <Callout tone="success">{notice}</Callout> : null}
      {error ? (
        <Callout tone="danger" title={error}>
          <Button variant="secondary" onClick={() => void load()}>
            {t('billing.retry')}
          </Button>
        </Callout>
      ) : null}

      <Panel className="space-y-3">
        <div className="space-y-1">
          <TextField
            label={t('billing.currency')}
            value={currency}
            onChange={(event) => setCurrency(event.target.value.toUpperCase())}
            disabled={!data?.currencyEditable || busy}
            hint={t('billing.settings.currency.hint')}
          />
          {data && !data.currencyEditable ? (
            <Callout tone="neutral">{t('billing.settings.currency.locked')}</Callout>
          ) : (
            <Button
              variant="secondary"
              disabled={busy || currency.trim().length !== 3}
              onClick={() => void save('billingCurrency', currency.trim().toUpperCase())}
            >
              {t('billing.settings.save')}
            </Button>
          )}
        </div>
        <div className="space-y-1">
          <TextField
            label={t('billing.timezone')}
            value={timeZone}
            onChange={(event) => setTimeZone(event.target.value)}
            hint={t('billing.settings.timezone.hint')}
            disabled={busy}
          />
          <Button
            variant="secondary"
            disabled={busy || timeZone.trim().length === 0}
            onClick={() => void save('billingTimezone', timeZone.trim())}
          >
            {t('billing.settings.save')}
          </Button>
        </div>
      </Panel>
    </div>
  )
}
