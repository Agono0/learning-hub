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
import React, { useCallback, useEffect, useState } from 'react'
import { ratingSpec, ratingSummary } from '@learning-hub/core/forms'
import { apiGet, apiSend } from '@/lib/transport'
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
      const r = await apiGet<{ rows: Row[]; nextCursor: string | null; counts: Counts }>(
        `/api/forms/${formId}/responses?${q}`,
      )
      return r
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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The responses could not be loaded')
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
    } catch {
      setLinkedMissing(true)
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
      setError('The link could not be copied')
    }
  }

  async function more() {
    if (!cursor) return
    setBusy(true)
    try {
      const r = await page(cursor)
      setRows((cur) => [...cur, ...r.rows])
      setCursor(r.nextCursor)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The next page could not be loaded')
    } finally {
      setBusy(false)
    }
  }

  async function triage(id: string, status: Row['status']) {
    try {
      await apiSend(`/api/forms/${formId}/responses/${id}`, 'PATCH', { status })
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The change failed')
    }
  }

  async function remove(id: string) {
    try {
      await apiSend(`/api/forms/${formId}/responses/${id}`, 'DELETE')
      setDeleting(null)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The delete failed')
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
        Responses
      </h2>
      {counts ? (
        <p className="text-sm text-tertiary">
          {counts.complete} {counts.complete === 1 ? 'complete response' : 'complete responses'}
          {counts.partial > 0
            ? ` · ${counts.partial} single-question ${counts.partial === 1 ? 'answer' : 'answers'}, counted separately and left out of the completion rate`
            : ''}
        </p>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label="Show"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
        >
          <option value="all">All responses</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="archived">Archived</option>
        </SelectField>
        <a
          className="btn-secondary min-h-11 inline-flex items-center px-3"
          href={exportUrl}
          download
        >
          Export CSV{filter === 'all' ? '' : ` (${filter})`}
        </a>
      </div>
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
                        count: String(summary.count),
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
                        style={{ inlineSize: `${Math.round(bucket.share * 100)}%` }}
                      />
                      <span className="text-tertiary">
                        {tr.t('l7.forms.rating.summary.point', {
                          point: String(bucket.position),
                          count: String(bucket.count),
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
      {loaded && rows.length === 0 ? <p>No responses here yet.</p> : null}
      <ol className="space-y-2" aria-label="Responses">
        {rows.map((r) => (
          <li key={r.id} className="panel space-y-2">
            <p className="flex flex-wrap items-center gap-2">
              <time dateTime={r.createdAt}>{formatMoment(r.createdAt, currentAppLocale())}</time>
              <Badge tone={r.status === 'new' ? 'accent' : 'neutral'}>{r.status}</Badge>
              {r.partial ? <Badge tone="neutral">One question</Badge> : null}
            </p>
            {r.partial ? (
              <p className="text-sm text-tertiary">
                Answered from a single-question embed: the other questions were not asked.
              </p>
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
                  Mark read
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => triage(r.id, 'new')}>
                  Mark new
                </Button>
              )}
              {r.status !== 'archived' ? (
                <Button variant="secondary" onClick={() => triage(r.id, 'archived')}>
                  Archive
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => triage(r.id, 'read')}>
                  Restore from archive
                </Button>
              )}
              {deleting === r.id ? (
                <>
                  <Button variant="danger" onClick={() => remove(r.id)}>
                    Delete for good
                  </Button>
                  <Button variant="ghost" onClick={() => setDeleting(null)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => setDeleting(r.id)}>
                  Delete
                </Button>
              )}
            </div>
            {deleting === r.id ? (
              <p className="text-sm">
                Deleting removes this response and its database row. Archive keeps it out of the way
                and can be undone.
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      {cursor ? (
        <Button variant="secondary" loading={busy} onClick={more}>
          Load more
        </Button>
      ) : null}
    </section>
  )
}
