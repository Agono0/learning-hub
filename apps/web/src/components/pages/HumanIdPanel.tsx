'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  's6aj.humanId.title': 'Page id',
  's6aj.humanId.thisPage': 'This page’s id',
  's6aj.humanId.noId': 'This page has no readable id yet.',
  's6aj.humanId.format': 'Id format for new pages',
  's6aj.humanId.prefix': 'Prefix and number (ZK-0042)',
  's6aj.humanId.timestamp': 'Timestamp (12 digits)',
  's6aj.humanId.prefixLabel': 'Prefix, 1 to {max} letters',
  's6aj.humanId.save': 'Save',
  's6aj.humanId.saved': 'Saved',
  's6aj.humanId.mixed': 'This workspace already holds both kinds; existing ids keep their format.',
  's6aj.humanId.none': 'No format chosen yet, so pages keep their long ids.',
  's6aj.humanId.failed': 'The id format could not be saved.',
}
const t0: Translate = (key) => FALLBACK[key] ?? key

export interface HumanIdPayload {
  format: { kind: 'prefix'; prefix: string } | { kind: 'timestamp' } | null
  counter: number
  inUse: number
  next: string | null
}

/** The page's readable id, and the workspace's format picker for the owner. */
export function HumanIdView({
  humanId,
  config,
  canEdit,
  onSave,
  saved,
  mixed,
  t = t0,
}: {
  humanId: string | null
  config: HumanIdPayload | null
  canEdit: boolean
  onSave?: (format: { kind: 'prefix'; prefix: string } | { kind: 'timestamp' }) => void
  saved?: boolean
  mixed?: boolean
  t?: Translate
}) {
  const [kind, setKind] = useState<'prefix' | 'timestamp'>(config?.format?.kind ?? 'prefix')
  const [prefix, setPrefix] = useState(
    config?.format?.kind === 'prefix' ? config.format.prefix : 'ZK',
  )
  return (
    <section
      data-testid="human-id-panel"
      aria-label={t('s6aj.humanId.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('s6aj.humanId.title')}
      </h2>
      <p className="mt-2 text-xs">
        {t('s6aj.humanId.thisPage')}:{' '}
        {humanId ? (
          <code data-testid="human-id-value" dir="ltr">
            {humanId}
          </code>
        ) : (
          <span className="opacity-60">{t('s6aj.humanId.noId')}</span>
        )}
      </p>
      {config && (
        <div className="mt-3 text-xs">
          <p className="opacity-70">{t('s6aj.humanId.format')}</p>
          {config.format === null && <p className="mt-1 opacity-60">{t('s6aj.humanId.none')}</p>}
          {config.next && (
            <p className="mt-1 opacity-70">{t('s6aj.humanId.next', { id: config.next })}</p>
          )}
          {mixed && <p className="mt-1 text-status-warning-text">{t('s6aj.humanId.mixed')}</p>}
          {canEdit && onSave && (
            <form
              className="mt-2 flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                onSave(kind === 'prefix' ? { kind: 'prefix', prefix } : { kind: 'timestamp' })
              }}
            >
              <label className="flex items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="radio"
                  name="human-id-kind"
                  checked={kind === 'prefix'}
                  onChange={() => setKind('prefix')}
                />
                {t('s6aj.humanId.prefix')}
              </label>
              <label className="flex items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="radio"
                  name="human-id-kind"
                  checked={kind === 'timestamp'}
                  onChange={() => setKind('timestamp')}
                />
                {t('s6aj.humanId.timestamp')}
              </label>
              {kind === 'prefix' && (
                <input
                  aria-label={t('s6aj.humanId.prefixLabel', { max: 6 })}
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  maxLength={6}
                  className="w-16 rounded border border-neutral-300 px-1.5 py-0.5 dark:border-neutral-600"
                />
              )}
              <button
                type="submit"
                className="rounded-lg border border-neutral-300 px-2.5 py-1 hover:bg-neutral-100 dark:border-neutral-600 dark:hover:bg-neutral-800"
              >
                {saved ? t('s6aj.humanId.saved') : t('s6aj.humanId.save')}
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  )
}

/** The panel as the app mounts it: the page's id plus the workspace config. */
export function HumanIdPanel({
  workspaceId,
  pageId,
  humanId,
  canEdit = false,
  t = t0,
}: {
  workspaceId: string
  pageId?: string
  /** The id already on the page object, when the caller holds it. */
  humanId?: string | null
  canEdit?: boolean
  t?: Translate
}) {
  const [config, setConfig] = useState<HumanIdPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const [saved, setSaved] = useState(false)
  const [mixed, setMixed] = useState(false)
  useEffect(() => {
    let live = true
    apiGet<HumanIdPayload>('/api/pages/human-id', { workspaceId })
      .then((res) => live && setConfig(res))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId])
  const save = useCallback(
    (format: { kind: 'prefix'; prefix: string } | { kind: 'timestamp' }) => {
      apiSend<{ mixed: boolean; format: HumanIdPayload['format'] }>(
        `/api/pages/human-id?workspaceId=${workspaceId}`,
        'PUT',
        { format },
      )
        .then((res) => {
          setMixed(res.mixed)
          setSaved(true)
          setConfig((c) => (c ? { ...c, format: res.format } : c))
          setTimeout(() => setSaved(false), 1500)
        })
        .catch(() => setFailed(true))
    },
    [workspaceId],
  )
  if (failed)
    return (
      <p role="alert" data-testid="human-id-failed" className="mt-4 text-xs text-danger-text">
        {t('s6aj.humanId.failed')}
      </p>
    )
  return (
    <HumanIdView
      humanId={humanId ?? null}
      config={config}
      canEdit={canEdit}
      onSave={save}
      saved={saved}
      mixed={mixed}
      t={t}
    />
  )
}
