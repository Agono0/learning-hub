'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { ReadOutcome } from '@/components/ReadOutcome'
import { apiGet, apiSend } from '@/lib/transport'
import type { ReadResult } from '@/lib/read-state'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'synthesis.title': 'Pairs worth connecting',
  'synthesis.caveat': 'These come from the shape of the graph, and one may be wrong.',
  'synthesis.empty': 'No pair from different topics shares neighbours right now.',
  'synthesis.count': '{count} pairs share neighbours without linking',
  'synthesis.pair': '{a} and {b} share {count} pages',
  'synthesis.shared': 'Shared: {titles}',
  'synthesis.accept': 'Add the link',
  'synthesis.context': 'Why they connect',
  'synthesis.accepted': 'Linked {a} and {b}.',
  'synthesis.dismiss': 'Not this pair',
  'synthesis.dismissed': 'Left out for {days} days.',
  'synthesis.failed': 'The suggestions could not be read.',
  'synthesis.failed-write': 'That pair could not be changed.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface SynthesisRow {
  from: { id: string; title: string }
  to: { id: string; title: string }
  shared: { id: string; title: string; fromType: string | null; toType: string | null }[]
  sharedCount: number
}

export interface SynthesisViewProps {
  rows?: SynthesisRow[]
  total?: number
  done?: string | null
  error?: string | null
  onAccept?: (row: SynthesisRow, context: string) => void
  onDismiss?: (row: SynthesisRow) => void
  t?: Translate
}

/**
 * Cross topic pairs (spec 05 KNW-207): the pages two suggestions share, an editable line saying why
 * they connect, and a dismiss that keeps the pair quiet. The caveat is on the surface in one line,
 * because the suggestion is structural and can be wrong.
 */
export function SynthesisView({
  rows = [],
  total = 0,
  done = null,
  error = null,
  onAccept,
  onDismiss,
  t = t0,
}: SynthesisViewProps) {
  const [draft, setDraft] = useState<Record<string, string>>({})
  return (
    <section className="mt-6 space-y-3" data-testid="synthesis-panel">
      <h2 className="font-medium">{t('synthesis.title')}</h2>
      <p className="text-xs opacity-70">{t('synthesis.caveat')}</p>
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-danger-text" data-testid="synthesis-error">
          {error}
        </p>
      ) : null}
      {done ? (
        <p role="status" className="text-sm" data-testid="synthesis-done">
          {done}
        </p>
      ) : null}
      {rows.length === 0 ? (
        <p role="status" className="text-sm">
          {t('synthesis.empty')}
        </p>
      ) : (
        <>
          <p role="status" className="text-xs opacity-70">
            {t('synthesis.count', { count: total })}
          </p>
          <ul className="space-y-3 text-sm">
            {rows.map((row) => {
              const key = `${row.from.id}-${row.to.id}`
              return (
                <li key={key} data-testid="synthesis-row" className="rounded border p-2">
                  <p>
                    {t('synthesis.pair', {
                      a: row.from.title,
                      b: row.to.title,
                      count: row.sharedCount,
                    })}
                  </p>
                  <p className="text-xs opacity-70" dir="auto">
                    {t('synthesis.shared', {
                      titles: row.shared.map((page) => page.title).join(', '),
                    })}
                  </p>
                  <label className="mt-1 block text-xs">
                    {t('synthesis.context')}
                    <input
                      className="mt-1 min-h-11 w-full rounded border px-2 text-sm"
                      value={draft[key] ?? ''}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, [key]: event.target.value }))
                      }
                    />
                  </label>
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      className="min-h-11 rounded border px-2"
                      onClick={() => onAccept?.(row, draft[key] ?? '')}
                    >
                      {t('synthesis.accept')}
                    </button>
                    <button
                      type="button"
                      className="min-h-11 rounded border px-2"
                      onClick={() => onDismiss?.(row)}
                    >
                      {t('synthesis.dismiss')}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

/** The panel as the app mounts it: one read, then accept or dismiss a pair. */
export function SynthesisPanel({ workspaceId = '', t }: { workspaceId?: string; t?: Translate }) {
  const translate = t ?? t0
  // The read is its own state. It used to set an error string and leave the rows empty, so the
  // panel said "the suggestions could not be read" and, directly under it, "no pair shares
  // neighbours right now" - a claim about the graph made from a request that never came back
  // (#2854). A write failure is a different thing and keeps its own line.
  const [read, setRead] = useState<ReadResult<{ rows: SynthesisRow[]; total: number }>>({
    status: 'loading',
  })
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (options?: { quiet?: boolean }): Promise<boolean> => {
      if (!workspaceId) return false
      try {
        const body = await apiGet<{ rows: SynthesisRow[]; total: number }>(
          `/api/pages/graph/syntheses?workspaceId=${encodeURIComponent(workspaceId)}`,
        )
        setRead({ status: 'ready', data: { rows: body.rows, total: body.total } })
        return true
      } catch (error) {
        if (!options?.quiet) setRead({ status: 'failed', error })
        return false
      }
    },
    [workspaceId],
  )

  useEffect(() => {
    void load()
  }, [load])

  const write = async (body: Record<string, unknown>, message: string) => {
    setError(null)
    setDone(null)
    try {
      await apiSend(
        `/api/pages/graph/syntheses?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        body,
      )
      setDone(
        (await load({ quiet: true }))
          ? message
          : `${message} ${translate('common.refresh-failed')}`,
      )
    } catch {
      setError(translate('synthesis.failed-write'))
    }
  }

  const view = (data: { rows: SynthesisRow[]; total: number }) => (
    <SynthesisView
      rows={data.rows}
      total={data.total}
      done={done}
      error={error}
      onAccept={(row, context) =>
        void write(
          { action: 'accept', from: row.from.id, to: row.to.id, context },
          translate('synthesis.accepted', { a: row.from.title, b: row.to.title }),
        )
      }
      onDismiss={(row) =>
        void write(
          { action: 'dismiss', from: row.from.id, to: row.to.id },
          translate('synthesis.dismissed', { days: 90 }),
        )
      }
      t={t}
    />
  )

  return (
    <ReadOutcome
      state={read}
      what={translate('synthesis.title')}
      onRetry={() => void load()}
      isEmpty={(data) => data.rows.length === 0}
      empty={view({ rows: [], total: 0 })}
    >
      {view}
    </ReadOutcome>
  )
}
