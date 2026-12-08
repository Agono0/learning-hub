'use client'

/**
 * Site block list editor (spec 37, LOK-101 extension).
 *
 * The list a person keeps to stay away from certain sites. Outside a Max Focus
 * session this list is what blocks; inside one, the session allowlist is the
 * only authority and this editor says so rather than pretending otherwise.
 *
 * Copy comes from the catalog in both locales, so the panel mirrors in Arabic
 * without a direction check. Domain text is wrapped in a bdi and set ltr: a
 * hostname is not translated and must not reorder inside an Arabic sentence.
 */
import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Globe, Plus, Trash2 } from 'lucide-react'
import { BLOCKLIST_LIMITS } from '@learning-hub/core/focus-lock/blocklist'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { ConfirmDialog } from '@/ui/ConfirmDialog'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

interface BlockRow {
  id: number
  pattern: string
  scope: 'host' | 'suffix'
  note: string | null
  createdAt: string
}

interface BlockHit {
  host: string
  pattern: string | null
  hits: number
}

interface BlockListResponse {
  ok: boolean
  entries: BlockRow[]
  hits: BlockHit[]
  conflicts: { entry: { pattern: string }; allowedBy: string }[]
}

/** Maps the server's error codes onto catalog keys. */
const ERROR_KEYS: Record<string, string> = {
  duplicate: 'focus.block.add.duplicate',
  credentials: 'focus.block.add.credentials',
  invalid: 'focus.block.add.invalid',
  'too-long': 'focus.block.add.tooLong',
  'list-full': 'focus.block.add.listFull',
  empty: 'focus.block.add.invalid',
}

export function SiteBlockList() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [pattern, setPattern] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pendingRemoval, setPendingRemoval] = useState<{ id: number; pattern: string } | null>(null)

  const list = useQuery({
    queryKey: ['focus-blocklist'],
    queryFn: () => apiGet<BlockListResponse>('/api/focus/blocklist'),
  })

  const refresh = () => void qc.invalidateQueries({ queryKey: ['focus-blocklist'] })

  const add = useMutation({
    mutationFn: () =>
      apiSend<{ ok: boolean; error?: string }>('/api/focus/blocklist', 'POST', {
        pattern,
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    onSuccess: (res) => {
      if (!res.ok) {
        setError(t(ERROR_KEYS[res.error ?? 'invalid'] ?? 'focus.block.add.failed'))
        return
      }
      setError(null)
      setPattern('')
      setNote('')
      refresh()
    },
    onError: () => setError(t('focus.block.add.failed')),
  })

  const remove = useMutation({
    mutationFn: (id: number) => apiSend<{ ok: boolean }>(`/api/focus/blocklist/${id}`, 'DELETE'),
    onSuccess: refresh,
    onError: () => setError(t('focus.block.add.failed')),
  })

  const entries = list.data?.entries ?? []
  // Built once per payload. The panel re-renders on every keystroke in the add form, and this map
  // was rebuilt from the whole hit list on each of them; `list.data.hits` is the only input.
  const hits = useMemo(
    () => new Map((list.data?.hits ?? []).map((h) => [h.pattern ?? h.host, h.hits])),
    [list.data?.hits],
  )
  const conflicts = list.data?.conflicts ?? []
  const atLimit = entries.length >= BLOCKLIST_LIMITS.maxEntries

  return (
    <GlassPanel
      as="section"
      radius={18}
      className="space-y-3 text-xs p-4"
      aria-labelledby="site-block-title"
    >
      <header className="flex items-center gap-2">
        <Ban className="h-4 w-4 text-rose-400" aria-hidden="true" />
        <h2 id="site-block-title" className="font-semibold text-strong">
          {t('focus.block.title')}
        </h2>
      </header>
      <p className="text-tertiary leading-relaxed">{t('focus.block.subtitle')}</p>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!pattern.trim() || atLimit) return
          add.mutate()
        }}
      >
        <label className="flex min-w-40 flex-1 flex-col gap-1">
          <span className="text-tertiary">{t('focus.block.add')}</span>
          <input
            value={pattern}
            onChange={(event) => setPattern(event.target.value)}
            placeholder={t('focus.block.add.placeholder')}
            dir="ltr"
            className="rounded-md border border-neutral-200 dark:border-white/10 bg-black/30 px-2 py-1.5 text-xs text-strong"
            aria-label={t('focus.block.add')}
          />
        </label>
        <label className="flex min-w-32 flex-1 flex-col gap-1">
          <span className="text-tertiary">{t('focus.block.add.note')}</span>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={BLOCKLIST_LIMITS.noteMaxLength}
            className="rounded-md border border-neutral-200 dark:border-white/10 bg-black/30 px-2 py-1.5 text-xs text-strong"
            aria-label={t('focus.block.add.note')}
          />
        </label>
        <button
          type="submit"
          disabled={add.isPending || !pattern.trim() || atLimit}
          className="inline-flex items-center gap-1.5 rounded-md bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 [@media(pointer:coarse)]:min-h-11"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.block.add.save')}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-status-danger-text">
          {error}
        </p>
      )}
      {atLimit && (
        <p className="text-tertiary">
          {t('focus.block.limit', { count: BLOCKLIST_LIMITS.maxEntries })}
        </p>
      )}
      {conflicts.length > 0 && (
        <p role="status" className="text-amber-300">
          {t('focus.block.conflict')}
        </p>
      )}

      {list.isError ? (
        // A read that failed is not an empty list. The empty branch used to answer a 500 with
        // "No blocked sites yet", which told the reader their list was empty when nothing had
        // been read at all (#3723).
        <LoadFailure error={list.error} what={t('focus.block.title')} onRetry={refresh} />
      ) : entries.length === 0 ? (
        <div className="rounded-md border border-dashed border-neutral-200 dark:border-white/10 p-3">
          <p className="font-medium text-strong">{t('focus.block.empty.title')}</p>
          <p className="text-tertiary">{t('focus.block.empty.body')}</p>
        </div>
      ) : (
        <ul className="divide-y divide-neutral-200 dark:divide-white/5">
          {entries.map((row) => {
            const count = hits.get(row.pattern) ?? 0
            return (
              <li key={row.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-medium text-strong">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-tertiary" aria-hidden="true" />
                    <bdi dir="ltr">{row.pattern}</bdi>
                  </p>
                  <p className="text-tertiary">
                    {row.scope === 'host'
                      ? t('focus.block.row.hostOnly')
                      : t('focus.block.row.subdomains')}
                    {' · '}
                    {count > 0
                      ? `${t('focus.block.row.hits')}: ${count}`
                      : t('focus.block.row.neverHit')}
                    {row.note ? ` · ${row.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingRemoval({ id: row.id, pattern: row.pattern })}
                  disabled={remove.isPending}
                  aria-label={`${t('focus.block.remove')} ${row.pattern}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-neutral-200 dark:border-white/10 px-2 py-1 text-tertiary hover:text-rose-300 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('focus.block.remove')}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pendingRemoval !== null}
        title={t('focus.block.remove.confirm')}
        description={pendingRemoval?.pattern}
        confirmLabel={t('focus.block.remove')}
        cancelLabel={t('focus.confirm.cancel')}
        destructive
        pending={remove.isPending}
        onConfirm={() => {
          if (pendingRemoval) remove.mutate(pendingRemoval.id)
          setPendingRemoval(null)
        }}
        onCancel={() => setPendingRemoval(null)}
      />
    </GlassPanel>
  )
}

export default SiteBlockList
