'use client'

/**
 * What leaves this device before anything leaves it (MKT-021.1, MKT-204 rule 7).
 *
 * The panel is a pure render of the facts the server returns from `action: 'preview'`: the six
 * fields and their sizes, the quota line, the version the publish would produce, and the reasons a
 * publish is refused. It never fetches, so the same markup is what the editor shows and what the
 * tests read.
 *
 * Two honest gaps are shown rather than hidden: the editor does not render a screenshot yet, so the
 * screenshot field reads 0 bytes and the plan is named; and versions per day is not counted
 * anywhere yet, so that limit cannot be checked and the panel says so.
 */
import React from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { Button, Callout, Panel } from '@/ui'
import './marketplace-lane-catalogs'

export type PreviewField = 'name' | 'description' | 'tags' | 'license' | 'screenshot' | 'document'

export interface PublishPreviewFacts {
  payload: { fields: { field: PreviewField; bytes: number }[]; totalBytes: number }
  gate: { allowed: boolean; blocked: string[] }
  screenshot: { width: number; height: number; network: false }
  quota: {
    itemsUsed: number
    itemsLimit: number
    bytesUsed: number
    bytesLimit: number
    publishesLeft: number
    publishesLimit: number
  }
  refusal: { limit: string; resetAt: number } | null
  version: { created: boolean; version: number }
  untracked: string[]
}

type T = (key: string, params?: Record<string, string | number>) => string

interface Props {
  t: T
  facts: PublishPreviewFacts
  confirmed: boolean
  busy?: boolean
  onConfirm: (next: boolean) => void
  onCancel: () => void
  onPublish: () => void
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function timeOf(at: number): string {
  return (
    formatMoment(at, currentAppLocale(), 'time', {
      format: { hour: '2-digit', minute: '2-digit' },
    }) ?? ''
  )
}

/** One labelled line, so a label and its value never drift apart in a narrow column. */
function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-secondary">{label}</dt>
      <dd className="text-end tabular-nums">{value}</dd>
    </div>
  )
}

export function PublishPreviewPanel({
  t,
  facts,
  confirmed,
  busy = false,
  onConfirm,
  onCancel,
  onPublish,
}: Props) {
  const unsafe = facts.gate.blocked.includes('unsafe_text')
  const noScreenshot = facts.gate.blocked.includes('no_screenshot')
  const canPublish = confirmed && !unsafe && facts.refusal === null

  return (
    <Panel title={t('design.preview.title')}>
      <p className="text-xs text-secondary">{t('design.preview.intro')}</p>

      <table className="mt-3 w-full text-xs">
        <thead>
          <tr className="text-start text-secondary">
            <th scope="col" className="text-start font-medium">
              {t('design.preview.field')}
            </th>
            <th scope="col" className="text-end font-medium">
              {t('design.preview.size')}
            </th>
          </tr>
        </thead>
        <tbody>
          {facts.payload.fields.map((entry) => (
            <tr key={entry.field}>
              <td className="py-0.5">{t(`design.preview.f.${entry.field}`)}</td>
              <td className="py-0.5 text-end tabular-nums">{formatBytes(entry.bytes)}</td>
            </tr>
          ))}
          <tr className="border-t border-neutral-200 dark:border-(--hub-border)">
            <td className="pt-1 font-medium">{t('design.preview.total')}</td>
            <td className="pt-1 text-end font-medium tabular-nums">
              {formatBytes(facts.payload.totalBytes)}
            </td>
          </tr>
        </tbody>
      </table>

      <dl className="mt-3 grid gap-1 border-t border-neutral-200 dark:border-(--hub-border) pt-2 text-xs">
        <Row
          label={t('design.preview.itemsLabel')}
          value={t('design.preview.itemsValue', {
            used: facts.quota.itemsUsed,
            limit: facts.quota.itemsLimit,
          })}
        />
        <Row
          label={t('design.preview.storedLabel')}
          value={t('design.preview.storedValue', {
            used: formatBytes(facts.quota.bytesUsed),
            limit: formatBytes(facts.quota.bytesLimit),
          })}
        />
        <Row
          label={t('design.preview.publishesLabel')}
          value={t('design.preview.publishesValue', {
            used: facts.quota.publishesLeft,
            limit: facts.quota.publishesLimit,
          })}
        />
      </dl>

      <p className="text-xs">
        <span className="text-secondary">{t('design.preview.version')}: </span>
        {facts.version.created
          ? t('design.preview.versionNew', { n: facts.version.version })
          : t('design.preview.versionSame', { n: facts.version.version })}
      </p>

      {unsafe && (
        <Callout tone="danger" title={t('design.preview.unsafeTitle')}>
          {t('design.preview.unsafe')}
        </Callout>
      )}

      {noScreenshot && (
        <p className="mt-2 text-xs text-secondary">
          {t('design.preview.noScreenshot', {
            width: facts.screenshot.width,
            height: facts.screenshot.height,
          })}
        </p>
      )}

      {facts.refusal && (
        <Callout tone="warning" title={t('design.preview.refusedTitle')}>
          {t(`design.preview.refusal.${facts.refusal.limit}`, {
            limit: facts.quota.itemsLimit,
            date: timeOf(facts.refusal.resetAt),
          })}
        </Callout>
      )}

      {facts.untracked.length > 0 && (
        <p className="mt-2 text-xs text-secondary">{t('design.preview.untracked')}</p>
      )}

      <label className="mt-3 flex items-center gap-2 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => onConfirm(e.currentTarget.checked)}
        />
        {t('design.preview.confirm')}
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="primary" loading={busy} disabled={!canPublish} onClick={onPublish}>
          {t('design.preview.send')}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          {t('design.preview.cancel')}
        </Button>
      </div>
    </Panel>
  )
}
