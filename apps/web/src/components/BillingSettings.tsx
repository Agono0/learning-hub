'use client'

/**
 * The billing settings section (spec 15, BIL-003, ADX-005, SEL-001): the workspace's billing
 * currency, its billing timezone, and the seller block an invoice prints.
 *
 * The currency is shown read-only once an invoice exists, with the reason: after the first invoice a
 * change is a support action, because a converted total is not the same total (BIL-003 rule 1). The
 * timezone stays editable, and its own line says what it moves: future usage windows, never past
 * usage (USE-002 rule 5). Every write goes through the settings repo, so it is validated and audited
 * like every other workspace setting (ADX-005 rule 2).
 *
 * The seller block (SEL-001, B1) is the one place those four values are written. It is not a field on
 * an invoice: `seller-identity.ts` refuses to number a document while any of the four is empty, so
 * this section says which ones are missing, in words, and says plainly that a correction applies to
 * invoices issued from now on. Past invoices keep what they were issued with, and nothing here
 * regenerates them.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { sellerBlock } from '@learning-hub/core/billing/seller-identity'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/l20-billing'
import './lane-catalogs/bil-integrity'

const WORKSPACE_KEY = 'pages-active-workspace'

interface SettingsPayload {
  workspaceId: string
  currency: string
  timeZone: string
  currencyEditable: boolean
  invoiceCount: number
}

/** The settings registry, as `/api/admin/settings` answers it. Only the four seller keys are read. */
interface RegistryPayload {
  values?: { key: string; value: unknown }[]
}

const SELLER_FIELDS = [
  { key: 'billingSellerLegalName', field: 'legalName', label: 'bil-integrity.seller.legalName' },
  { key: 'billingSellerAddress', field: 'address', label: 'bil-integrity.seller.address' },
  {
    key: 'billingSellerRegistration',
    field: 'registration',
    label: 'bil-integrity.seller.registration',
  },
  { key: 'billingSellerContact', field: 'contact', label: 'bil-integrity.seller.contact' },
] as const

type SellerField = (typeof SELLER_FIELDS)[number]['field']
type SellerDraft = Record<SellerField, string>

const EMPTY_SELLER: SellerDraft = { legalName: '', address: '', registration: '', contact: '' }

function readSeller(rows: { key: string; value: unknown }[] | undefined): SellerDraft {
  const draft: SellerDraft = { ...EMPTY_SELLER }
  for (const entry of SELLER_FIELDS) {
    const row = rows?.find((candidate) => candidate.key === entry.key)
    draft[entry.field] = typeof row?.value === 'string' ? row.value : ''
  }
  return draft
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

  const [savedSeller, setSavedSeller] = useState<SellerDraft>(EMPTY_SELLER)
  const [seller, setSeller] = useState<SellerDraft>(EMPTY_SELLER)
  const [sellerNotice, setSellerNotice] = useState<string | null>(null)
  const [sellerError, setSellerError] = useState<string | null>(null)
  const [sellerBusy, setSellerBusy] = useState(false)

  useEffect(() => {
    setWorkspaceId(readDeviceStorage(WORKSPACE_KEY))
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
    try {
      const registry = await apiGet<RegistryPayload>('/api/admin/settings', { workspaceId })
      const draft = readSeller(registry.values)
      setSavedSeller(draft)
      setSeller(draft)
    } catch {
      // The seller block has its own line; a failed read here must not hide the currency section.
      setSellerError(t('bil-integrity.seller.error'))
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
      } catch (err) {
        // Only a refused value is "invalid"; a server or network failure is not the user's mistake.
        const refused = err instanceof HubApiError && (err.status === 400 || err.status === 422)
        setError(t(refused ? 'billing.settings.invalid' : 'billing.settings.failed'))
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, load, t],
  )

  /** What `seller-identity.ts` says about the block as it stands: complete, or which fields are not. */
  const block = useMemo(() => sellerBlock({ configured: seller }), [seller])

  const changed = SELLER_FIELDS.filter((entry) => seller[entry.field] !== savedSeller[entry.field])

  const saveSeller = useCallback(async () => {
    if (!workspaceId || changed.length === 0) return
    setSellerBusy(true)
    setSellerNotice(null)
    setSellerError(null)
    try {
      for (const entry of changed) {
        await apiSend('/api/admin/settings', 'PATCH', {
          workspaceId,
          key: entry.key,
          value: seller[entry.field],
        })
      }
      setSavedSeller(seller)
      setSellerNotice(t('bil-integrity.seller.saved'))
    } catch {
      setSellerError(t('bil-integrity.seller.error'))
    } finally {
      setSellerBusy(false)
    }
  }, [workspaceId, changed, seller, t])

  if (loading) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('billing.settings.title')} subtitle={t('billing.settings.subtitle')} />
        <Skeleton className="h-32 w-full" />
        <p className="text-sm text-neutral-500">{t('billing.settings.loading')}</p>
      </div>
    )
  }

  if (!workspaceId) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('billing.settings.title')} subtitle={t('billing.settings.subtitle')} />
        <Callout tone="neutral">{t('billing.settings.workspace.missing')}</Callout>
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

      <Panel className="space-y-3" aria-labelledby="billing-seller-title">
        <div className="space-y-1">
          <h2 id="billing-seller-title" className="text-base font-semibold">
            {t('bil-integrity.seller.title')}
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {t('bil-integrity.seller.body')}
          </p>
        </div>

        {sellerNotice ? <Callout tone="success">{sellerNotice}</Callout> : null}
        {sellerError ? <Callout tone="danger">{sellerError}</Callout> : null}

        <div className="grid gap-3 sm:grid-cols-2">
          {SELLER_FIELDS.map((entry) => (
            <TextField
              key={entry.key}
              label={t(entry.label)}
              value={seller[entry.field]}
              maxLength={200}
              disabled={sellerBusy}
              hint={t('bil-integrity.seller.hint')}
              onChange={(event) =>
                setSeller((current) => ({ ...current, [entry.field]: event.target.value }))
              }
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            disabled={sellerBusy || changed.length === 0}
            onClick={() => void saveSeller()}
          >
            {t('bil-integrity.seller.save')}
          </Button>
          {block.ok ? (
            <Callout tone="success">
              {t('bil-integrity.seller.ok', { name: block.block.legalName })}
            </Callout>
          ) : (
            <Callout tone="warning">
              {t('bil-integrity.seller.missing', {
                fields: block.missing.map((field) => t(`bil-integrity.seller.${field}`)).join(', '),
              })}
            </Callout>
          )}
        </div>

        <p className="text-xs text-neutral-500">{t('bil-integrity.seller.future')}</p>
      </Panel>
    </div>
  )
}
