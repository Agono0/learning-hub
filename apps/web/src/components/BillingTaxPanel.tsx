'use client'

/**
 * Billing and tax details (spec 15.16 BCT-002).
 *
 * These fields identify a person's money and their tax identity, so they are vault class: the form
 * writes them through the private vault controller, sealed with the vault key, and the screen says
 * where they live rather than implying a table somewhere. A locked vault is a stated state, not a
 * form that silently fails on save.
 *
 * Nothing is invented here: a country whose format we do not check is accepted and marked, a
 * malformed identifier is refused with the shape it should have had, and leaving the set empty is
 * an answer the invoice states.
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import {
  TAX_ID_RULES,
  fromVaultPayload,
  maskTaxId,
  toVaultPayload,
  validateTaxDetails,
  type TaxDetails,
  type TaxIssue,
} from '@learning-hub/core/billing/tax'
import { Badge, Button, Callout, PageHeader, TextField } from '@/ui'
import { MotionSurface } from '@/motion'
import { getVaultController } from '@/lib/private-vault-instance'
import type { VaultStatus } from '@/lib/private-vault-controller'

const COUNTRIES = Object.keys(TAX_ID_RULES)

interface Form {
  country: string
  taxId: string
  legalName: string
  line1: string
  line2: string
  city: string
  region: string
  postalCode: string
}

const EMPTY: Form = {
  country: 'EG',
  taxId: '',
  legalName: '',
  line1: '',
  line2: '',
  city: '',
  region: '',
  postalCode: '',
}

const fromDetails = (details: TaxDetails | null): Form =>
  details
    ? {
        country: details.country,
        taxId: details.taxId,
        legalName: details.legalName,
        line1: details.address.line1,
        line2: details.address.line2 ?? '',
        city: details.address.city,
        region: details.address.region ?? '',
        postalCode: details.address.postalCode,
      }
    : EMPTY

export function BillingTaxPanel({ locale = 'en' }: { locale?: string }) {
  const { t } = createTranslator(locale)
  const [status, setStatus] = useState<VaultStatus>('none')
  const [itemId, setItemId] = useState<string | undefined>(undefined)
  const [form, setForm] = useState<Form>(EMPTY)
  const [issue, setIssue] = useState<TaxIssue | null>(null)
  const [saved, setSaved] = useState(false)
  const [checked, setChecked] = useState<boolean | null>(null)

  const load = useCallback(async () => {
    const ctl = getVaultController()
    setStatus(ctl.status())
    if (ctl.status() !== 'unlocked') return
    const items = await ctl.list()
    for (const item of items) {
      const details = fromVaultPayload(item.body)
      if (details) {
        setItemId(item.id)
        setForm(fromDetails(details))
        setChecked(validateTaxDetails(details).ok)
        return
      }
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const set = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((cur) => ({ ...cur, [key]: event.target.value }))
    setIssue(null)
    setSaved(false)
  }

  const save = async () => {
    const result = validateTaxDetails({
      country: form.country,
      taxId: form.taxId,
      legalName: form.legalName,
      address: {
        line1: form.line1,
        line2: form.line2,
        city: form.city,
        region: form.region,
        postalCode: form.postalCode,
        country: form.country,
      },
    })
    if (!result.ok) {
      setIssue(result.issue)
      setSaved(false)
      return
    }
    if (!result.details) {
      setIssue({ field: 'country', expected: t('tax.expected.country') })
      return
    }
    const written = await getVaultController().save({
      ...(itemId ? { id: itemId } : {}),
      title: t('tax.title'),
      body: toVaultPayload(result.details),
    })
    if (!written.ok) {
      setIssue({ field: 'taxId', expected: t('tax.expected.locked') })
      return
    }
    setItemId(written.item.id)
    setChecked(result.validated)
    setSaved(true)
    setIssue(null)
  }

  const locked = status !== 'unlocked'

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <MotionSurface id="settings.form" className="flex flex-col gap-6">
        <PageHeader title={t('tax.title')} subtitle={t('tax.subtitle')} />

        <Callout tone="neutral" title={t('tax.where.title')}>
          {t('tax.where.body')}
        </Callout>

        {locked ? (
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <p className="text-sm text-secondary">{t('tax.locked.body')}</p>
            <div className="mt-3">
              <a
                className="text-sm font-medium text-accent underline-offset-2 hover:underline"
                href="/private-vault"
              >
                {t('tax.locked.action')}
              </a>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-secondary">{t('tax.field.country')}</span>
                <select
                  className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)"
                  value={form.country}
                  onChange={(e) => {
                    setForm((cur) => ({ ...cur, country: e.target.value }))
                    setIssue(null)
                    setSaved(false)
                  }}
                >
                  {COUNTRIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                  <option value="ZZ">{t('tax.country.other')}</option>
                </select>
              </label>
              <TextField
                label={t('tax.field.taxId')}
                value={form.taxId}
                dir="ltr"
                autoComplete="off"
                onChange={set('taxId')}
              />
              <TextField
                label={t('tax.field.legalName')}
                value={form.legalName}
                onChange={set('legalName')}
              />
              <TextField label={t('tax.field.line1')} value={form.line1} onChange={set('line1')} />
              <TextField label={t('tax.field.line2')} value={form.line2} onChange={set('line2')} />
              <TextField label={t('tax.field.city')} value={form.city} onChange={set('city')} />
              <TextField
                label={t('tax.field.region')}
                value={form.region}
                onChange={set('region')}
              />
              <TextField
                label={t('tax.field.postalCode')}
                value={form.postalCode}
                dir="ltr"
                autoComplete="off"
                onChange={set('postalCode')}
              />
            </div>

            {issue ? (
              <p className="mt-4 text-sm text-danger-text" role="alert">
                {t('tax.refused', { expected: issue.expected })}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button onClick={() => void save()}>{t('tax.action')}</Button>
              {form.taxId ? (
                <span className="font-mono text-sm text-tertiary" dir="ltr">
                  {maskTaxId(form.taxId)}
                </span>
              ) : null}
              {checked !== null ? (
                <Badge tone={checked ? 'neutral' : 'warning'}>
                  {checked ? t('tax.checked') : t('tax.unchecked')}
                </Badge>
              ) : null}
              {saved ? <span className="text-sm text-tertiary">{t('tax.saved')}</span> : null}
            </div>
          </section>
        )}
      </MotionSurface>
    </main>
  )
}
