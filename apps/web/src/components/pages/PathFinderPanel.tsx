'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'graph.path.title': 'How two pages are connected',
  'graph.path.from': 'From',
  'graph.path.to': 'To',
  'graph.path.directed': 'Follow link direction only',
  'graph.path.find': 'Find the path',
  'graph.path.steps': '{count} steps',
  'graph.path.step': '{from} to {to}',
  'graph.path.reversed': 'followed against its direction',
  'graph.path.alternatives': '{count} other path of the same length',
  'graph.path.type': 'Link type: {type}',
  'graph.path.same-page': 'Both ends are the same page.',
  'graph.path.not-connected': '{from} and {to} are not connected.',
  'graph.path.too-far': '{from} and {to} are more than {limit} steps apart.',
  'graph.path.nearest-common': 'The nearest page they both link to is {title}.',
  'graph.path.failed': 'The path could not be found.',
  'graph.path.empty': 'Pick two pages to see how they are connected.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/** One step of a path, as the route names it. */
export interface PathStepView {
  from: string
  to: string
  fromTitle: string
  toTitle: string
  reversed: boolean
  type: string | null
}

export type PathResultView =
  | { kind: 'same-page' }
  | { kind: 'not-connected' }
  | {
      kind: 'too-far'
      atLeast: number
      limit: number
      nearestCommon: string | null
      nearestCommonTitle: string | null
    }
  | { kind: 'path'; length: number; steps: PathStepView[]; alternatives: PathStepView[][] }

export interface PathFinderViewProps {
  pages?: { id: string; title: string }[]
  from?: string
  to?: string
  directed?: boolean
  result?: PathResultView | null
  names?: { from: string; to: string }
  error?: string | null
  onFromChange?: (id: string) => void
  onToChange?: (id: string) => void
  onDirectedChange?: (directed: boolean) => void
  onFind?: () => void
  t?: Translate
}

/**
 * The path finder (spec 05 KNW-202): two page pickers, a switch for following link direction, and
 * the chain as a list of steps. Each step names both pages, says when it was followed against its
 * direction, and names the link type when the link has one. A pair that is not connected, a pair more
 * than eight steps apart, and a pair that is the same page each say so in words.
 */
export function PathFinderView({
  pages = [],
  from = '',
  to = '',
  directed = false,
  result = null,
  names = { from: '', to: '' },
  error = null,
  onFromChange,
  onToChange,
  onDirectedChange,
  onFind,
  t = t0,
}: PathFinderViewProps) {
  return (
    <section className="mt-6 space-y-3" data-testid="path-finder">
      <h2 className="font-medium">{t('graph.path.title')}</h2>
      {error ? (
        <p
          dir="auto"
          role="alert"
          className="text-sm text-danger-text"
          data-testid="path-finder-error"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <label className="block min-w-0 text-sm">
          <span>{t('graph.path.from')}</span>
          <select
            className="mt-1 min-h-11 w-full min-w-0 rounded border px-3"
            value={from}
            onChange={(event) => onFromChange?.(event.target.value)}
          >
            <option value="">{t('graph.path.empty')}</option>
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {page.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-0 text-sm">
          <span>{t('graph.path.to')}</span>
          <select
            className="mt-1 min-h-11 w-full min-w-0 rounded border px-3"
            value={to}
            onChange={(event) => onToChange?.(event.target.value)}
          >
            <option value="">{t('graph.path.empty')}</option>
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {page.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          className="size-5"
          checked={directed}
          onChange={(event) => onDirectedChange?.(event.target.checked)}
        />
        <span>{t('graph.path.directed')}</span>
      </label>
      <button
        type="button"
        disabled={from === '' || to === ''}
        className="min-h-11 rounded border px-3 text-sm"
        onClick={() => onFind?.()}
      >
        {t('graph.path.find')}
      </button>
      {result === null ? null : result.kind === 'same-page' ? (
        <p role="status" className="text-sm" data-testid="path-finder-same">
          {t('graph.path.same-page')}
        </p>
      ) : result.kind === 'not-connected' ? (
        <p role="status" className="text-sm" data-testid="path-finder-none">
          {t('graph.path.not-connected', { from: names.from, to: names.to })}
        </p>
      ) : result.kind === 'too-far' ? (
        <div role="status" className="text-sm" data-testid="path-finder-far">
          <p>
            {t('graph.path.too-far', { from: names.from, to: names.to, limit: result.limit ?? 0 })}
          </p>
          {result.nearestCommonTitle ? (
            <p>{t('graph.path.nearest-common', { title: result.nearestCommonTitle })}</p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-2" data-testid="path-finder-steps">
          <p role="status" className="text-sm">
            {t('graph.path.steps', { count: result.length })}
          </p>
          <ol className="list-decimal space-y-1 ps-5 text-sm">
            {result.steps.map((step, index) => (
              <li key={`${step.from}-${step.to}-${index}`} data-testid="path-finder-step">
                <span>
                  {t('graph.path.step', { from: step.fromTitle, to: step.toTitle })}
                  {step.reversed ? ` (${t('graph.path.reversed')})` : ''}
                </span>
                {step.type ? (
                  <span className="block text-xs opacity-70">
                    {t('graph.path.type', { type: step.type })}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
          {result.alternatives.length > 0 ? (
            <p className="text-xs opacity-70">
              {t('graph.path.alternatives', { count: result.alternatives.length })}
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}

/** The finder as the page mounts it: load the pages, then ask the route for the chain. */
export function PathFinderPanel({
  workspaceId = '',
  from = '',
  to = '',
  t,
}: {
  workspaceId?: string
  from?: string
  to?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [pages, setPages] = useState<{ id: string; title: string }[]>([])
  const [start, setStart] = useState(from)
  const [end, setEnd] = useState(to)
  const [directed, setDirected] = useState(false)
  const [result, setResult] = useState<PathResultView | null>(null)
  const [names, setNames] = useState({ from: '', to: '' })
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!workspaceId) return
    try {
      const body = await apiGet<{ pages: { id: string; title: string }[] }>(
        `/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setPages(body.pages.map((page) => ({ id: page.id, title: page.title })))
    } catch {
      setError(translate('graph.path.failed'))
    }
  }, [workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const find = async () => {
    setError(null)
    try {
      const body = await apiGet<{
        result: PathResultView
        from: { id: string; title: string }
        to: { id: string; title: string }
      }>(
        `/api/pages/graph/path?workspaceId=${encodeURIComponent(workspaceId)}&from=${encodeURIComponent(
          start,
        )}&to=${encodeURIComponent(end)}&directed=${directed ? '1' : '0'}`,
      )
      setResult(body.result)
      setNames({ from: body.from.title, to: body.to.title })
    } catch {
      setError(translate('graph.path.failed'))
    }
  }

  return (
    <PathFinderView
      pages={pages}
      from={start}
      to={end}
      directed={directed}
      result={result}
      names={names}
      error={error}
      onFromChange={setStart}
      onToChange={setEnd}
      onDirectedChange={setDirected}
      onFind={() => void find()}
      t={t}
    />
  )
}
