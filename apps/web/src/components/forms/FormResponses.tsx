'use client'

/**
 * The response inbox (FRS-002): newest first, a status filter, cursor paging,
 * triage (new, read, archived), delete with an archive-first confirm, and the
 * CSV export. Each response reads as a list of question and answer pairs,
 * labelled from the form's current fields (choice ids shown as labels).
 *
 * Single-question answers (EMB-004) are shown here like any other response,
 * marked so nobody mistakes one for a whole one, and counted apart from the
 * complete responses: the completion rate leaves them out, and the line above
 * the list says so (rule 9).
 */
import { formatAppPercent } from '@/lib/format'
import React, { useCallback, useEffect, useState } from 'react'
import { ratingSpec, ratingSummary } from '@learning-hub/core/forms'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import {
  displayValue,
  linkedResponseId,
  responseLink,
  type EditorField,
  type SnapshotProperty,
} from '@/lib/form-editor'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { Badge, Button, Callout, SelectField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'

interface Row {
  id: string
  status: 'new' | 'read' | 'archived'
  values: Record<string, unknown>
  createdAt: string
  /** FPF-002: the fields a link filled, and whether the person changed them. */
  prefill?: Record<string, { changed: boolean }> | null
  /** 1 when the response answered one question from a single-question embed. */
  partial?: number
}

/** Complete and single-question counts, as the inbox reports them. */
interface Counts {
  complete: number
  partial: number
}

/**
 * The payload this panel reads, checked before any of it reaches state.
 *
 * A `{}` from a proxy, a version skew or an error envelope used to land as `rows: undefined` and
 * throw inside the render, so a read that did not happen read as a blank panel and then as a
 * crash (#6775). A payload with no rows array is a read that did not happen: it throws here, and
 * the catch that already exists hands it to `LoadFailure`, which names what did not load and
 * offers the retry.
 */
function responsesPage(raw: unknown): {
  rows: Row[]
  nextCursor: string | null
  counts: Counts | null
} {
  const page = (raw ?? {}) as { rows?: unknown; nextCursor?: unknown; counts?: unknown }
  if (!Array.isArray(page.rows)) {
    throw new Error('the responses payload did not carry a rows array')
  }
  const counts = page.counts as Counts | undefined
  return {
    rows: page.rows as Row[],
    nextCursor: typeof page.nextCursor === 'string' ? page.nextCursor : null,
    counts:
      counts &&
      typeof counts === 'object' &&
      typeof counts.complete === 'number' &&
      typeof counts.partial === 'number'
        ? counts
        : null,
  }
}

type Filter = 'all' | 'new' | 'read' | 'archived'

export function FormResponses({
  formId,
  properties,
  initialFilter = 'all',
}: {
  formId: string
  properties: SnapshotProperty[]
  initialFilter?: Filter
}) {
  const tr = useAppTranslator(currentAppLocale())
  const [fields, setFields] = useState<EditorField[]>([])
  const [rows, setRows] = useState<Row[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [counts, setCounts] = useState<Counts | null>(null)
  const [filter, setFilter] = useState<Filter>(initialFilter)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState('')
  // The reads that did not happen, kept as the error itself: `LoadFailure` names what did not
  // load and offers the retry. `error` stays the write and clipboard path's string.
  const [loadError, setLoadError] = useState<unknown>(null)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')
  // RLK-001: a link opens the response it names, whatever the filters say
  // (rule 5), and a response that is gone reads as the ordinary empty state
  // (rule 4), never as a marker that something used to be here.
  const [linked, setLinked] = useState<Row | null>(null)
  const [linkedMissing, setLinkedMissing] = useState(false)

  const page = useCallback(
    async (after: string | null) => {
      const q = new URLSearchParams({ limit: '25' })
      if (filter !== 'all') q.set('status', filter)
      if (after) q.set('cursor', after)
      const raw = await apiGet<unknown>(`/api/forms/${formId}/responses?${q}`)
      return responsesPage(raw)
    },
    [formId, filter],
  )

  const reload = useCallback(async () => {
    try {
      const [f, r] = await Promise.all([
        apiGet<{ fields: EditorField[] }>(`/api/forms/${formId}`),
        page(null),
      ])
      setFields(f.fields)
      setRows(r.rows)
      setCursor(r.nextCursor)
      setCounts(r.counts)
      setError('')
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    } finally {
      setLoaded(true)
    }
  }, [formId, page])
  useEffect(() => {
    void reload()
  }, [reload])

  const openLinked = useCallback(async () => {
    if (typeof window === 'undefined') return
    const id = linkedResponseId(window.location.search)
    if (!id) return
    try {
      const row = await apiGet<Row>(`/api/forms/${formId}/responses/${encodeURIComponent(id)}`)
      setLinked(row)
    } catch (e) {
      // A read that failed is not a response that is gone. Only the route's own 404 says the row
      // no longer exists (FRS-001 rule 9 answers 404 for a deleted row); anything else is a load
      // that did not happen, and this panel already has a line for that.
      if (e instanceof HubApiError && e.status === 404) setLinkedMissing(true)
      else setLoadError(e)
    }
  }, [formId])

  useEffect(() => {
    void openLinked()
  }, [openLinked])

  async function copyLink(id: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${responseLink(formId, id)}`)
      setCopied(id)
    } catch {
      setCopied('')
      setError(tr.t('l7.forms.responses.copyFailed'))
    }
  }

  async function more() {
    if (!cursor) return
    setBusy(true)
    try {
      const r = await page(cursor)
      setRows((cur) => [...cur, ...r.rows])
      setCursor(r.nextCursor)
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    } finally {
      setBusy(false)
    }
  }

  async function triage(id: string, status: Row['status']) {
    try {
      await apiSend(`/api/forms/${formId}/responses/${id}`, 'PATCH', { status })
      await reload()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    }
  }

  async function remove(id: string) {
    try {
      await apiSend(`/api/forms/${formId}/responses/${id}`, 'DELETE')
      setDeleting(null)
      await reload()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    }
  }

  // A number field with a stated scale is a rating (RSF-001).
  const ratingFields = fields.filter(
    (f) => f.propertyType === 'number' && typeof f.rules.scale === 'number',
  )
  const exportUrl = `/api/forms/${formId}/export.csv${filter === 'all' ? '' : `?status=${filter}`}`
  return (
    <section aria-labelledby="fr-title" className="space-y-3">
      <h2 id="fr-title" className="text-lg font-semibold">
        {tr.t('l7.forms.responses.title')}
      </h2>
      {counts ? (
        <p className="text-sm text-tertiary">
          {tr.t(
            counts.complete === 1
              ? 'l7.forms.responses.count.one'
              : 'l7.forms.responses.count.other',
            { count: counts.complete },
          )}
          {counts.partial > 0
            ? ` · ${tr.t('l7.forms.responses.partial', { count: counts.partial })}`
            : ''}
        </p>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label={tr.t('l7.forms.responses.show')}
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
        >
          <option value="all">{tr.t('l7.forms.responses.filter.all')}</option>
          <option value="new">{tr.t('l7.forms.responses.filter.new')}</option>
          <option value="read">{tr.t('l7.forms.responses.filter.read')}</option>
          <option value="archived">{tr.t('l7.forms.responses.filter.archived')}</option>
        </SelectField>
        <a
          className="btn-secondary min-h-11 inline-flex items-center px-3"
          href={exportUrl}
          download
        >
          {tr.t('l7.forms.responses.export')}
          {filter === 'all' ? '' : ` (${tr.t(`l7.forms.responses.filter.${filter}`)})`}
        </a>
      </div>
      {loadError ? (
        <LoadFailure error={loadError} what="failure.what.this" onRetry={() => void reload()} />
      ) : null}
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {ratingFields.length > 0 ? (
        <section aria-labelledby="fr-ratings" className="panel space-y-3">
          <h3 id="fr-ratings" className="font-semibold">
            {tr.t('l7.forms.rating.summary.title')}
          </h3>
          {ratingFields.map((f) => {
            const spec = ratingSpec(f.rules as never)
            if (!spec) return null
            // RSF-001 rule 5: the average never travels alone. The count and the
            // distribution sit beside it, because 4.9 over three answers is a
            // different fact than 4.9 over three hundred.
            const summary = ratingSummary(
              spec,
              rows.map((r) => r.values[f.id]),
            )
            return (
              <div key={f.id} className="space-y-1">
                <p className="text-sm font-medium" dir="auto">
                  {f.label}
                </p>
                <p className="text-sm text-tertiary">
                  {summary.average === null
                    ? tr.t('l7.forms.rating.summary.empty')
                    : tr.t('l7.forms.rating.summary.line', {
                        average: summary.average.toFixed(1),
                        count: summary.count,
                      })}
                </p>
                <ul className="space-y-1" aria-label={f.label}>
                  {summary.distribution.map((bucket) => (
                    <li key={bucket.position} className="flex items-center gap-2 text-xs">
                      <span className="w-6 shrink-0 text-end">{bucket.position}</span>
                      {/* A bar, not a chart: the count is the number that matters. */}
                      <span
                        aria-hidden="true"
                        className="h-2 rounded-full bg-hub-accent"
                        style={{ inlineSize: `${formatAppPercent(bucket.share)}` }}
                      />
                      <span className="text-tertiary">
                        {tr.t('l7.forms.rating.summary.point', {
                          point: String(bucket.position),
                          count: bucket.count,
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          <p className="text-xs text-tertiary">{tr.t('l7.forms.rating.summary.loaded')}</p>
        </section>
      ) : null}
      {linked ? (
        <section aria-labelledby="fr-linked" className="panel space-y-2">
          <h3 id="fr-linked" className="font-semibold">
            {tr.t('l7.forms.response.linked.title')}
          </h3>
          <p className="text-sm text-tertiary">
            <time dateTime={linked.createdAt}>
              {formatMoment(new Date(linked.createdAt), currentAppLocale(), 'date-time') ?? ''}
            </time>{' '}
            <Badge tone={linked.status === 'new' ? 'accent' : 'neutral'}>{linked.status}</Badge>
          </p>
          <dl className="space-y-1">
            {fields.map((f) => {
              const text = displayValue(f, linked.values[f.id], properties)
              return text === '' ? null : (
                <div key={f.id}>
                  <dt className="text-sm text-tertiary" dir="auto">
                    {f.label}
                  </dt>
                  <dd dir="auto" className="break-words">
                    {text}
                  </dd>
                </div>
              )
            })}
          </dl>
          <Button variant="ghost" onClick={() => setLinked(null)}>
            {tr.t('l7.forms.response.linked.close')}
          </Button>
        </section>
      ) : null}
      {linkedMissing ? <p className="text-sm">{tr.t('l7.forms.response.linked.gone')}</p> : null}
      {loaded && rows.length === 0 ? <p>{tr.t('l7.forms.responses.empty')}</p> : null}
      <ol className="space-y-2" aria-label={tr.t('l7.forms.responses.title')}>
        {rows.map((r) => (
          <li key={r.id} className="panel space-y-2">
            <p className="flex flex-wrap items-center gap-2">
              <time dateTime={r.createdAt}>{formatMoment(r.createdAt, currentAppLocale())}</time>
              <Badge tone={r.status === 'new' ? 'accent' : 'neutral'}>{r.status}</Badge>
              {r.partial ? (
                <Badge tone="neutral">{tr.t('l7.forms.responses.oneQuestion')}</Badge>
              ) : null}
            </p>
            {r.partial ? (
              <p className="text-sm text-tertiary">{tr.t('l7.forms.responses.partial.note')}</p>
            ) : null}
            <dl className="space-y-1">
              {fields.map((f) => {
                const text = displayValue(f, r.values[f.id], properties)
                return text === '' ? null : (
                  <div key={f.id}>
                    <dt className="text-sm text-tertiary" dir="auto">
                      {f.label}
                      {r.prefill?.[f.id] ? (
                        <>
                          {' '}
                          <Badge tone="cyan">
                            {tr.t(
                              r.prefill[f.id].changed
                                ? 'fpf.response.changed'
                                : 'fpf.response.prefilled',
                            )}
                          </Badge>
                        </>
                      ) : null}
                    </dt>
                    <dd dir="auto" className="break-words">
                      {text}
                    </dd>
                  </div>
                )
              })}
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => void copyLink(r.id)}>
                {copied === r.id
                  ? tr.t('l7.forms.response.link.copied')
                  : tr.t('l7.forms.response.link.copy')}
              </Button>
              {r.status !== 'read' ? (
                <Button variant="secondary" onClick={() => triage(r.id, 'read')}>
                  {tr.t('l7.forms.responses.markRead')}
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => triage(r.id, 'new')}>
                  {tr.t('l7.forms.responses.markNew')}
                </Button>
              )}
              {r.status !== 'archived' ? (
                <Button variant="secondary" onClick={() => triage(r.id, 'archived')}>
                  {tr.t('l7.forms.responses.archive')}
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => triage(r.id, 'read')}>
                  {tr.t('l7.forms.responses.unarchive')}
                </Button>
              )}
              {deleting === r.id ? (
                <>
                  <Button variant="danger" onClick={() => remove(r.id)}>
                    {tr.t('l7.forms.responses.delete.confirm')}
                  </Button>
                  <Button variant="ghost" onClick={() => setDeleting(null)}>
                    {tr.t('l7.forms.responses.cancel')}
                  </Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => setDeleting(r.id)}>
                  {tr.t('l7.forms.responses.delete')}
                </Button>
              )}
            </div>
            {deleting === r.id ? (
              <p className="text-sm">{tr.t('l7.forms.responses.delete.note')}</p>
            ) : null}
          </li>
        ))}
      </ol>
      {cursor ? (
        <Button variant="secondary" loading={busy} onClick={more}>
          {tr.t('l7.forms.responses.more')}
        </Button>
      ) : null}
    </section>
  )
}
