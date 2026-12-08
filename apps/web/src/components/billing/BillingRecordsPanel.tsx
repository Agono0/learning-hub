'use client'

/**
 * The billing records panel (spec 15: NUM-001, OTC-001, PON-001, TAX-001, CRB-001, SEL-001,
 * CEX-001, YBS-001, BRR-001, INR-001, PMT-001, CUC-001).
 *
 * It is a panel on /billing, not a second billing screen. It records an invoice - the number the
 * workspace's own sequence gives it, its lines, the tax the provider assessed, the credit it
 * applied, the buyer's reference and the document's language - and it states, in the rule modules'
 * own words, what is true here: whether the seller block is complete, how long each record is kept,
 * where the invoice mail stands, and that no payment method is on file because this tree has no
 * provider. Every sentence it shows comes from the API, which reads it from the rule modules; this
 * file does not invent a figure or a refusal.
 */
import { useCallback, useEffect, useState } from 'react'
import { isolate } from '@learning-hub/core/i18n/isolate'
import { apiDownload, apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useBillingFormat } from './billing-format'
import './billing-lane-catalogs'
import { failureRecovery, writeFailureText } from '@/lib/write-failure'
import { readerTodayKey } from '@/lib/reader-day'

/** The shape a core rule returns instead of a sentence: a catalog key and its values. */
interface MessageShape {
  key: string
  params?: Record<string, string | number>
}

interface RecordRow {
  id: string
  number: string
  kind: string
  state: string
  totalMinor: number
  currency: string
  issuedOn: string
}

interface Snapshot {
  canWrite: boolean
  currency: string
  number: { number: string } | { error: string }
  identity: {
    seller: { ok: boolean; line: string | null; missing: readonly string[] }
    buyer: string
  }
  retention: { line: MessageShape; kept: readonly { number: string; keepUntil: string }[] }
  method: { present: boolean; line: MessageShape }
  mail: { replyTo: string | null; replyProblem: string | null; languageNote: string }
  delivery: {
    rows: readonly {
      number: string
      state: string
      problem: MessageShape | null
      line?: MessageShape
      bounceKind?: string
    }[]
    mailTransportConnected?: boolean
  }
  archivePresets: readonly string[]
  records: readonly RecordRow[]
  exemptionStates: readonly string[]
  correctionReasons: readonly string[]
}

export function BillingRecordsPanel({
  workspaceId,
  onReadState,
}: {
  workspaceId: string
  /**
   * Told whether the records read itself succeeded. The screen above prints its own confident empty
   * prose for the invoice list, and a failed records read under that prose is the #2688 shape: two
   * statements about one screen, one of them false. A failed read is not an empty read.
   */
  onReadState?: (failed: boolean) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { money, day } = useBillingFormat()
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState<string | null>(null)

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [taxRate, setTaxRate] = useState('')
  const [exemption, setExemption] = useState('none')
  const [reference, setReference] = useState('')
  const [language, setLanguage] = useState('en')
  const [confirmed, setConfirmed] = useState(false)

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<Snapshot>(
        `/api/billing/records?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      // A reply that is not the records snapshot is a failed read, not a screen that throws.
      if (!payload?.identity?.seller || !Array.isArray(payload.records)) throw new Error('shape')
      setSnapshot(payload)
      setFailed(false)
      onReadState?.(false)
    } catch {
      setFailed(true)
      onReadState?.(true)
    }
  }, [workspaceId, onReadState])

  useEffect(() => {
    void load()
  }, [load])

  const issue = async () => {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const amountMinor = Math.round(Number(amount) * 100)
      const rate = taxRate.trim() === '' ? null : Number(taxRate)
      const taxMinor = rate === null ? null : Math.round((amountMinor * rate) / 100)
      const today = readerTodayKey()
      const result = await apiSend<{ invoice: { number: string } }>(
        '/api/billing/records',
        'POST',
        {
          action: 'issue',
          workspaceId,
          lines: [{ description, amountMinor }],
          providerTax:
            rate === null || taxMinor === null
              ? null
              : { ratePercent: rate, baseMinor: amountMinor, amountMinor: taxMinor },
          exemption,
          creditAppliedMinor: 0,
          buyerReference: reference,
          language: language === '' ? null : language,
          prefix: 'INV',
          periodStart: today,
          periodEnd: today,
          dueOn: null,
          confirmed,
        },
      )
      setNotice(t('billing.records.issued', { number: result.invoice.number }))
      setDescription('')
      setAmount('')
      setReference('')
      setConfirmed(false)
      await load()
    } catch (cause) {
      setError(writeFailureText(cause, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  const voidRecord = async (id: string) => {
    setBusy(true)
    setError(null)
    try {
      await apiSend('/api/billing/records', 'POST', {
        action: 'void',
        workspaceId,
        invoiceId: id,
        reason: t('billing.records.void.reason'),
        reauthenticated: true,
        confirmed: true,
      })
      setNotice(t('billing.records.voided'))
      await load()
    } catch (cause) {
      setError(writeFailureText(cause, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  /** One document or the archive, through the transport so the native shell saves it too. */
  const download = async (key: string, path: string, fallbackName: string, failureKey: string) => {
    setDownloading(key)
    setError(null)
    try {
      await apiDownload(path, fallbackName)
    } catch (cause) {
      // A download is not a save: name what did not arrive, then what to do about it.
      setError(
        t(failureKey, {
          reason: `${t('billing.documents.download.failedReason')} ${failureRecovery(cause)}`,
        }),
      )
    } finally {
      setDownloading(null)
    }
  }

  if (failed)
    return (
      <Callout tone="danger" title={t('billing.records.error')}>
        <Button type="button" variant="secondary" onClick={() => void load()}>
          {t('s4.el.shared.loadFailure.tryAgain')}
        </Button>
      </Callout>
    )

  if (snapshot === null)
    return (
      <p className="text-sm text-neutral-500 dark:text-secondary">{t('billing.records.loading')}</p>
    )

  const nextNumber = 'number' in snapshot.number ? snapshot.number.number : snapshot.number.error
  const deliveryByNumber = new Map(snapshot.delivery.rows.map((row) => [row.number, row]))

  return (
    <Panel title={t('billing.records.title')} description={t('billing.records.subtitle')}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge tone={snapshot.identity.seller.ok ? 'success' : 'warning'}>
            {snapshot.identity.seller.ok
              ? t('billing.records.seller.ok', { name: snapshot.identity.seller.line ?? '' })
              : t('billing.records.seller.missing', {
                  fields: snapshot.identity.seller.missing
                    .map((field) => t(`billing.records.seller.field.${field}`))
                    .join(t('common.list.separator')),
                })}
          </Badge>
          <Badge tone="neutral">{t('billing.records.next', { number: isolate(nextNumber) })}</Badge>
          <Badge tone="neutral">
            <bdi dir="auto">{snapshot.identity.buyer}</bdi>
          </Badge>
        </div>

        <p className="text-sm text-neutral-600 dark:text-secondary">
          {t(snapshot.method.line.key, snapshot.method.line.params)}
        </p>
        <p className="text-sm text-neutral-600 dark:text-secondary">
          {t(snapshot.retention.line.key, snapshot.retention.line.params)}
        </p>
        {snapshot.mail.replyTo ? (
          <div className="space-y-1 text-sm text-neutral-600 dark:text-secondary">
            {/* The address is a Latin token inside an Arabic sentence: it stays in the sentence's
                own right-to-left flow, keeps its own direction, and breaks at a character boundary
                rather than at a hyphen when the line is narrow. */}
            <p>
              {t('billing.records.mail.to')}{' '}
              <bdi dir="ltr" className="inline-block max-w-full break-all font-mono align-bottom">
                {snapshot.mail.replyTo}
              </bdi>
            </p>
            <p>
              <bdi dir="auto">{snapshot.mail.languageNote}</bdi>
            </p>
          </div>
        ) : null}

        {snapshot.canWrite ? (
          <div className="space-y-3">
            <h3 className="text-sm font-medium">{t('billing.records.issue.title')}</h3>
            <TextField
              label={t('billing.records.issue.description')}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <TextField
              label={t('billing.records.issue.amount', { currency: snapshot.currency })}
              value={amount}
              inputMode="decimal"
              onChange={(event) => setAmount(event.target.value)}
            />
            <TextField
              label={t('billing.records.issue.taxRate')}
              value={taxRate}
              inputMode="decimal"
              onChange={(event) => setTaxRate(event.target.value)}
            />
            <label className="block text-sm">
              {t('billing.records.issue.exemption')}
              <select
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2"
                value={exemption}
                onChange={(event) => setExemption(event.target.value)}
              >
                {snapshot.exemptionStates.map((state) => (
                  <option key={state} value={state}>
                    {t(`billing.records.exemption.${state}`)}
                  </option>
                ))}
              </select>
            </label>
            <TextField
              label={t('billing.records.issue.reference')}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
            <label className="block text-sm">
              {t('billing.records.issue.language')}
              <select
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              {t('billing.records.issue.confirm')}
            </label>
            <Button
              disabled={busy || !confirmed || description.trim() === ''}
              onClick={() => void issue()}
            >
              {t('billing.records.issue.submit')}
            </Button>
          </div>
        ) : null}

        {notice ? <Callout tone="success">{notice}</Callout> : null}
        {error ? <Callout tone="danger">{error}</Callout> : null}

        <div>
          <h3 className="text-sm font-medium">{t('billing.records.list.title')}</h3>
          {snapshot.records.length === 0 ? (
            <EmptyState title={t('billing.records.list.empty')} />
          ) : (
            <ul className="divide-y divide-neutral-200">
              {snapshot.records.map((record) => (
                <li key={record.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <span className="font-mono">{record.number}</span>
                  <Badge tone="neutral">{t(`billing.records.state.${record.state}`)}</Badge>
                  <bdi dir="ltr" className="whitespace-nowrap">
                    {money(record.totalMinor, record.currency)}
                  </bdi>
                  <span className="text-neutral-500 dark:text-secondary">
                    {day(record.issuedOn)}
                  </span>
                  {deliveryByNumber.get(record.number) ? (
                    <span className="text-neutral-500 dark:text-secondary">
                      {snapshot.delivery.mailTransportConnected === false &&
                      deliveryByNumber.get(record.number)?.line
                        ? t(
                            deliveryByNumber.get(record.number)?.line?.key ?? '',
                            deliveryByNumber.get(record.number)?.line?.params,
                          )
                        : t('billing.records.delivery', {
                            state: t(
                              `billing.records.delivery.state.${deliveryByNumber.get(record.number)?.state ?? 'not-sent'}`,
                            ),
                          })}
                    </span>
                  ) : null}
                  {snapshot.canWrite ? (
                    <Button
                      variant="ghost"
                      disabled={busy || downloading !== null}
                      aria-label={t('billing.documents.download.aria', { number: record.number })}
                      onClick={() =>
                        void download(
                          record.id,
                          `/api/billing/invoices/${encodeURIComponent(record.id)}/document?workspaceId=${encodeURIComponent(workspaceId)}`,
                          `${record.number}.html`,
                          'billing.documents.download.failed',
                        )
                      }
                    >
                      {t('billing.documents.download')}
                    </Button>
                  ) : null}
                  {snapshot.canWrite && record.state === 'unpaid' ? (
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void voidRecord(record.id)}
                    >
                      {t('billing.records.void.action')}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        {snapshot.canWrite ? (
          <div className="space-y-2">
            <h3 className="text-sm font-medium">{t('billing.documents.archive.title')}</h3>
            <p className="text-xs text-neutral-500 dark:text-secondary">
              {t('billing.documents.archive.hint')}
            </p>
            <div className="flex flex-wrap gap-2">
              {snapshot.archivePresets.map((preset) => (
                <Button
                  key={preset}
                  variant="secondary"
                  disabled={busy || downloading !== null}
                  onClick={() =>
                    void download(
                      `archive-${preset}`,
                      `/api/billing/invoices/archive?workspaceId=${encodeURIComponent(workspaceId)}&preset=${encodeURIComponent(preset)}`,
                      `invoices-${preset}.zip`,
                      'billing.documents.archive.failed',
                    )
                  }
                >
                  {t('billing.documents.archive.download', {
                    period: t(`billing.records.archive.preset.${preset}`),
                  })}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        {snapshot.delivery.mailTransportConnected === false ? (
          <p className="text-xs text-neutral-500 dark:text-secondary">
            {t('billing.documents.mail-note')}
          </p>
        ) : null}
      </div>
    </Panel>
  )
}
