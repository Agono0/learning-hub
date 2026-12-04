'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import {
  DEFAULT_LINK_TYPE,
  LINK_TYPES,
  MAX_LINK_CONTEXT,
  countLinkTypes,
  inverseLabelKey,
  linkAnnotationKey,
  normalizeLinkContext,
  relatedLinkCount,
  typeLabelKey,
  type LinkType,
} from '@learning-hub/core/pages/index'
import type { Translate } from './SuggestionPanel'
import { RelationsPanel } from './RelationsPanel'

const FALLBACK: Record<string, string> = {
  'links.type.title': 'Link types',
  'links.type.related': 'Related',
  'links.type.supports': 'Supports',
  'links.type.contradicts': 'Contradicts',
  'links.type.refines': 'Refines',
  'links.type.parent-of': 'Parent of',
  'links.type.prereq': 'Prerequisite',
  'links.type.inverse.related': 'Related',
  'links.type.inverse.supportedBy': 'Supported by',
  'links.type.inverse.contradictedBy': 'Contradicted by',
  'links.type.inverse.refinedBy': 'Refined by',
  'links.type.inverse.childOf': 'Child of',
  'links.type.inverse.unlocks': 'Unlocks',
  'links.type.filter': 'Show only',
  'links.type.all': 'All types',
  'links.type.untyped': 'Defaulted',
  'links.type.change': 'Link type',
  'links.type.related-count': '{count} related',
  'links.type.failed': 'Link types could not be loaded.',
  'links.type.save-failed': 'That link type did not save.',
  'links.context.label': 'Why these are linked',
  'links.context.add': 'Add context',
  'links.context.save': 'Save context',
  'links.context.saved': 'Context saved.',
  'links.context.failed': 'The context did not save.',
  'links.context.empty': 'No context yet.',
  'links.context.limit': 'Up to {max} characters.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface TypedLinkRow {
  sourceBlockId: string
  occurrence: number
  rawTarget: string
  targetPageId: string | null
  targetTitle: string | null
  embed: boolean
  /** null when nobody has chosen a type: the link reads as related and is marked defaulted. */
  type: LinkType | null
  context: string | null
}

export interface LinkAnnotationsBody {
  annotations: {
    sourceBlockId: string
    occurrence: number
    type: LinkType
    context: string | null
  }[]
}

/** Merge the index rows with the annotations that exist for them, in page order. */
export function mergeLinkRows(
  links: readonly {
    sourceBlockId: string
    occurrence: number
    rawTarget: string
    targetPageId: string | null
    targetTitle: string | null
    embed: boolean
  }[],
  annotations: readonly {
    sourceBlockId: string
    occurrence: number
    type: LinkType
    context: string | null
  }[],
): TypedLinkRow[] {
  const byKey = new Map(
    annotations.map((a) => [linkAnnotationKey(a.sourceBlockId, a.occurrence), a]),
  )
  return links.map((link) => {
    const found = byKey.get(linkAnnotationKey(link.sourceBlockId, link.occurrence))
    return {
      sourceBlockId: link.sourceBlockId,
      occurrence: link.occurrence,
      rawTarget: link.rawTarget,
      targetPageId: link.targetPageId,
      targetTitle: link.targetTitle,
      embed: link.embed,
      type: found?.type ?? null,
      context: found?.context ?? null,
    }
  })
}

export interface LinkTypesViewProps {
  rows: readonly TypedLinkRow[]
  filter: LinkType | 'all'
  onFilterChange: (value: LinkType | 'all') => void
  onSetType: (row: TypedLinkRow, type: LinkType) => void
  onSaveContext: (row: TypedLinkRow, context: string) => void
  saved?: string | null
  error?: string | null
  t?: Translate
}

/**
 * The page's links with their type and their context line (spec 05 KNW-180, KNW-181). A link nobody
 * typed is labelled defaulted rather than shown as related, so a migration gap stays visible.
 */
export function LinkTypesView({
  rows,
  filter,
  onFilterChange,
  onSetType,
  onSaveContext,
  saved = null,
  error = null,
  t = t0,
}: LinkTypesViewProps) {
  const counts = useMemo(() => countLinkTypes(rows), [rows])
  const shown =
    filter === 'all' ? rows : rows.filter((r) => (r.type ?? DEFAULT_LINK_TYPE) === filter)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const keyOf = (row: TypedLinkRow) => linkAnnotationKey(row.sourceBlockId, row.occurrence)
  return (
    <section className="mt-6 space-y-3" data-testid="link-types-panel">
      <h2 className="font-medium">{t('links.type.title')}</h2>
      {error ? (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm text-emerald-700">
          {saved}
        </p>
      ) : null}
      <p className="text-xs opacity-70">
        {t('links.type.related-count', { count: relatedLinkCount(rows) })}
      </p>
      <div className="flex flex-wrap items-center gap-2" data-testid="link-type-filters">
        <label className="text-xs opacity-70" htmlFor="link-type-filter">
          {t('links.type.filter')}
        </label>
        <select
          id="link-type-filter"
          className="min-h-11 rounded border px-2 text-sm"
          value={filter}
          onChange={(e) => onFilterChange(e.target.value as LinkType | 'all')}
        >
          <option value="all">{t('links.type.all')}</option>
          {LINK_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(typeLabelKey(type))} ({counts[type]})
            </option>
          ))}
        </select>
        {counts.untyped > 0 ? (
          <span className="text-xs opacity-70">
            {t('links.type.untyped')} ({counts.untyped})
          </span>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <p className="text-sm opacity-60">{t('links.context.empty')}</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {shown.map((row) => {
            const key = keyOf(row)
            const label = row.targetTitle || row.rawTarget || t('links.type.untyped')
            return (
              <li key={key} dir="auto" className="space-y-1">
                <span className={row.embed ? 'italic' : undefined}>{label}</span>
                <span className="mx-2 text-xs opacity-60">
                  {row.type ? t(typeLabelKey(row.type)) : t('links.type.untyped')}
                </span>
                <label className="text-xs opacity-70" htmlFor={`link-type-${key}`}>
                  {t('links.type.change')}
                </label>
                <select
                  id={`link-type-${key}`}
                  className="mx-2 min-h-11 rounded border px-2 text-sm"
                  value={row.type ?? DEFAULT_LINK_TYPE}
                  onChange={(e) => onSetType(row, e.target.value as LinkType)}
                >
                  {LINK_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {t(typeLabelKey(type))}
                    </option>
                  ))}
                </select>
                <span className="text-xs opacity-60">
                  {t(inverseLabelKey(row.type ?? DEFAULT_LINK_TYPE))}
                </span>
                {row.context ? (
                  <p className="text-xs opacity-80">{row.context}</p>
                ) : (
                  <label className="block text-xs" htmlFor={`link-context-${key}`}>
                    {t('links.context.add')}
                    <input
                      id={`link-context-${key}`}
                      className="mt-1 min-h-11 w-full rounded border px-2 text-sm"
                      maxLength={MAX_LINK_CONTEXT * 2}
                      value={draft[key] ?? ''}
                      onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                      aria-describedby={`link-context-hint-${key}`}
                    />
                    <span id={`link-context-hint-${key}`} className="opacity-60">
                      {t('links.context.limit', { max: MAX_LINK_CONTEXT })}
                    </span>
                  </label>
                )}
                <button
                  type="button"
                  className="min-h-11 text-start underline"
                  onClick={() => onSaveContext(row, draft[key] ?? row.context ?? '')}
                >
                  {t('links.context.save')}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

interface OutgoingLinkBody {
  links: {
    sourceBlockId: string
    occurrence: number
    rawTarget: string
    targetPageId: string | null
    targetTitle: string | null
    embed: boolean
  }[]
}

/** The panel as the app mounts it: this page's links, typed and annotated in place. */
export function LinkTypesPanel({
  workspaceId = '',
  pageId = '',
  t,
}: {
  workspaceId?: string
  pageId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [links, setLinks] = useState<OutgoingLinkBody['links']>([])
  const [annotations, setAnnotations] = useState<LinkAnnotationsBody['annotations']>([])
  const [filter, setFilter] = useState<LinkType | 'all'>('all')
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  // Bumped on every saved type so the relations panel below reads the other side again.
  const [typeSaves, setTypeSaves] = useState(0)

  const load = useCallback(async () => {
    if (!workspaceId || !pageId) return
    try {
      const [linkBody, annotationBody] = await Promise.all([
        apiGet<OutgoingLinkBody>(`/api/pages/${encodeURIComponent(pageId)}/links`, { workspaceId }),
        apiGet<LinkAnnotationsBody>(`/api/pages/${encodeURIComponent(pageId)}/link-annotations`, {
          workspaceId,
        }),
      ])
      setLinks(linkBody.links)
      setAnnotations(annotationBody.annotations)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [pageId, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const save = async (row: TypedLinkRow, patch: { type?: LinkType; context?: string | null }) => {
    setError(null)
    setSaved(null)
    try {
      const body = await apiSend<{ annotation: LinkAnnotationsBody['annotations'][number] }>(
        `/api/pages/${encodeURIComponent(pageId)}/link-annotations?workspaceId=${encodeURIComponent(workspaceId)}`,
        'PATCH',
        {
          sourceBlockId: row.sourceBlockId,
          occurrence: row.occurrence,
          targetPageId: row.targetPageId,
          ...(patch.type === undefined ? {} : { type: patch.type }),
          ...(patch.context === undefined ? {} : { context: normalizeLinkContext(patch.context) }),
        },
      )
      setAnnotations((all) => [
        ...all.filter(
          (a) => !(a.sourceBlockId === row.sourceBlockId && a.occurrence === row.occurrence),
        ),
        body.annotation,
      ])
      setSaved(patch.type === undefined ? translate('links.context.saved') : null)
      if (patch.type !== undefined) setTypeSaves((n) => n + 1)
    } catch {
      setError(
        patch.type === undefined
          ? translate('links.context.failed')
          : translate('links.type.save-failed'),
      )
    }
  }

  if (failed)
    return (
      <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
        {translate('links.type.failed')}
      </p>
    )
  return (
    <>
      <LinkTypesView
        rows={mergeLinkRows(links, annotations)}
        filter={filter}
        onFilterChange={setFilter}
        onSetType={(row, type) => void save(row, { type })}
        onSaveContext={(row, context) => void save(row, { context })}
        saved={saved}
        error={error}
        t={translate}
      />
      <RelationsPanel
        workspaceId={workspaceId}
        pageId={pageId}
        refreshKey={typeSaves}
        t={translate}
      />
    </>
  )
}
