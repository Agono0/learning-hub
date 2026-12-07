'use client'

/**
 * Billing and tax details (spec 15.16 BCT-002).
 *
 * These fields identify a person's money and their tax identity, so they are vault class: the form
 * writes them through the private vault controller, sealed with the vault key, and the screen says
 * where they live rather than implying a table somewhere. A locked vault is a stated state, not a
 * form that silently fails on save. No vault at all is its own state with its own words, because
 * telling someone their vault is locked when they have never made one is simply false. It is a panel
 * on /billing, not a second billing screen.
 *
 * Nothing is invented here: a country whose format we do not check is accepted and marked, a
 * malformed identifier is refused with the shape it should have had, and leaving the set empty is
 * an answer the invoice states.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  TAX_ID_RULES,
  fromVaultPayload,
  maskTaxId,
  toVaultPayload,
  validateTaxDetails,
  type TaxDetails,
  type TaxIssue,
} from '@learning-hub/core/billing/tax'
import { Badge, Button, Callout, Panel, TextField } from '@/ui'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { PrivateVaultController, type VaultStatus } from '@/lib/private-vault-controller'
import '@/ui/lane-catalogs/subsets/src-components--l5v-billing-tax'

/**
 * The one private-vault controller for this page load.
 *
 * A second controller would hold a second copy of the key and a second idle timer, so the panel keeps
 * one instance built with the real clocks. A reload restarts the monotonic clock, so each page load
 * is a new boot id and a saved wait applies in full.
 */
let instance: PrivateVaultController | null = null

function getVaultController(): PrivateVaultController {
  if (!instance) {
    instance = new PrivateVaultController({
      storage: window.localStorage,
      now: () => Date.now(),
      mono: () => performance.now(),
      bootId: crypto.randomUUID(),
      newId: () => crypto.randomUUID(),
    })
  }
  return instance
}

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

export function BillingTaxPanel() {
  const { t } = useAppTranslator()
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
    <MotionSurface id="settings.form" className="flex flex-col gap-6">
      <Panel title={t('tax.title')} className="space-y-4">
        <p className="text-sm text-secondary">{t('tax.subtitle')}</p>

        <Callout tone="neutral" title={t('tax.where.title')}>
          {t('tax.where.body')}
        </Callout>

        {status === 'none' ? (
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <p className="text-sm text-secondary">{t('tax.none.body')}</p>
            <div className="mt-3">
              <a
                className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
                href="/private-vault"
              >
                {t('tax.none.action')}
              </a>
            </div>
          </section>
        ) : locked ? (
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <p className="text-sm text-secondary">{t('tax.locked.body')}</p>
            <div className="mt-3">
              <a
                className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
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
      </Panel>
    </MotionSurface>
  )
}
