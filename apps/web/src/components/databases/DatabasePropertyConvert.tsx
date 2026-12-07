'use client'

/**
 * Changing a property's type (spec 19.3 DBS-064).
 *
 * The plan comes first: the kind of conversion, how many cells change, which ones cannot be read and
 * a sample of before and after. A lossy conversion asks for a confirmation before it is applied, and
 * every conversion keeps the rule's undo entry, so it can be undone after a reload.
 */
import React, { useCallback, useState } from 'react'
import { Repeat } from 'lucide-react'
import {
  PROPERTY_TYPES,
  type DatabaseProperty,
  type PropertyType,
} from '@learning-hub/core/databases/index'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'

const COPY = {
  en: {
    title: 'Change a property type',
    hint: 'The plan is read before anything is written, and every conversion can be undone.',
    property: 'Property',
    to: 'Change it to',
    plan: 'Read the plan',
    apply: 'Apply the conversion',
    undo: 'Undo the last conversion',
    kind: 'kind',
    changed: 'cells change',
    failed: 'cells cannot be read and become empty',
    samples: 'Samples',
    confirm: 'I understand values are lost',
    applied: 'Conversion applied.',
    undone: 'Conversion undone.',
    refused: 'The conversion was refused.',
    error: 'The conversion could not be read.',
  },
  ar: {
    title: 'تغيير نوع خاصية',
    hint: 'تُقرأ الخطة قبل كتابة أي شيء، وكل تحويل يمكن التراجع عنه.',
    property: 'الخاصية',
    to: 'غيّرها إلى',
    plan: 'اقرأ الخطة',
    apply: 'طبّق التحويل',
    undo: 'تراجع عن آخر تحويل',
    kind: 'النوع',
    changed: 'خلية تتغير',
    failed: 'خلية يتعذر قراءتها وتصبح فارغة',
    samples: 'أمثلة',
    confirm: 'أفهم أن القيم ستُفقد',
    applied: 'طُبّق التحويل.',
    undone: 'تُرجع عن التحويل.',
    refused: 'رُفض التحويل.',
    error: 'تعذّرت قراءة التحويل.',
  },
} as const

interface Plan {
  from: string
  to: string
  kind: string
  changedRows: number
  failedRowIds: string[]
  samples: { rowId: string; before: unknown; after: unknown }[]
  refusal?: string | null
  requiresConfirmation?: boolean
}

export function DatabasePropertyConvert({
  scope,
  id,
  properties,
}: {
  scope: string
  id: string
  properties: readonly DatabaseProperty[]
}) {
  const locale = useStoredSetting<string>('language.locale') === 'ar' ? 'ar' : 'en'
  const copy = COPY[locale]
  const editable = properties.filter((p) => p.deletedAt === null && p.type !== 'title')
  const [propertyId, setPropertyId] = useState('')
  const [toType, setToType] = useState<PropertyType>('text')
  const [plan, setPlan] = useState<Plan | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const post = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true)
      setError(null)
      setNotice(null)
      try {
        return await apiSend<Record<string, unknown>>(
          `/api/databases/${id}/properties/convert?workspaceId=${scope}`,
          'POST',
          body,
        )
      } catch {
        setError(copy.error)
        return null
      } finally {
        setBusy(false)
      }
    },
    [id, scope, copy.error],
  )

  const read = useCallback(async () => {
    if (!propertyId) return
    const answer = await post({ action: 'plan', propertyId, toType })
    if (answer) setPlan(answer.plan as Plan)
  }, [post, propertyId, toType])

  const apply = useCallback(async () => {
    if (!propertyId) return
    const answer = await post({
      action: 'apply',
      propertyId,
      toType,
      confirmLoss: confirm || undefined,
    })
    if (answer) {
      setNotice(copy.applied)
      setPlan(null)
      setConfirm(false)
    }
  }, [post, propertyId, toType, confirm, copy.applied])

  const undo = useCallback(async () => {
    const answer = await post({ action: 'undo' })
    if (answer) setNotice(answer.undone ? copy.undone : copy.refused)
  }, [post, copy.undone, copy.refused])

  return (
    <Panel className="space-y-2">
      <div className="flex items-center gap-2">
        <Repeat size={14} className="text-(--ac-strong) dark:text-(--ac-text)" />
        <p className="text-sm font-semibold">{copy.title}</p>
      </div>
      <p className="text-xs text-tertiary">{copy.hint}</p>

      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-tertiary">{copy.property}</span>
          <select
            aria-label={copy.property}
            className="rounded-xl border border-neutral-200 bg-white/70 px-2 py-1.5 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
            value={propertyId}
            onChange={(event) => setPropertyId(event.target.value)}
          >
            <option value="">-</option>
            {editable.map((property) => (
              <option key={property.id} value={property.id}>
                {property.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-tertiary">{copy.to}</span>
          <select
            aria-label={copy.to}
            className="rounded-xl border border-neutral-200 bg-white/70 px-2 py-1.5 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
            value={toType}
            onChange={(event) => setToType(event.target.value as PropertyType)}
          >
            {PROPERTY_TYPES.filter((type) => type !== 'title').map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <Button variant="secondary" disabled={busy || !propertyId} onClick={() => void read()}>
          {copy.plan}
        </Button>
      </div>

      {plan && (
        <div className="space-y-1 text-sm">
          <p>
            {plan.from} to {plan.to}: {copy.kind} {plan.kind}, {plan.changedRows} {copy.changed}
            {plan.failedRowIds.length > 0 ? `, ${plan.failedRowIds.length} ${copy.failed}` : ''}
          </p>
          {plan.samples.length > 0 && (
            <ul className="space-y-0.5 text-xs text-tertiary">
              {plan.samples.slice(0, 3).map((sample) => (
                <li key={sample.rowId}>
                  {copy.samples}: {String(sample.before)} {'->'} {String(sample.after)}
                </li>
              ))}
            </ul>
          )}
          {plan.refusal && <Callout tone="danger">{copy.refused}</Callout>}
          {plan.requiresConfirmation && (
            <label className="flex items-center gap-2 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={confirm}
                onChange={(event) => setConfirm(event.target.checked)}
              />
              {copy.confirm}
            </label>
          )}
          <Button disabled={busy || Boolean(plan.refusal)} onClick={() => void apply()}>
            {copy.apply}
          </Button>
        </div>
      )}

      <Button variant="secondary" disabled={busy} onClick={() => void undo()}>
        {copy.undo}
      </Button>

      {notice && <Callout tone="success">{notice}</Callout>}
      {error && <Callout tone="danger">{error}</Callout>}
    </Panel>
  )
}
