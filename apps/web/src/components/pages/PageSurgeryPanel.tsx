'use client'
import React, { useState } from 'react'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { PASSAGE_TEXT_MAX } from '@learning-hub/core/knowledge/passage'
import type { Translate } from './SuggestionPanel'

/**
 * Note surgery on one page (spec 05.49 and 05.50, KNW-620 to KNW-631): merge this page into another,
 * split it by headings, extract a selection, or copy a passage link.
 *
 * Every rule lives in `@learning-hub/core/knowledge/{merge,split,passage}` and every write goes
 * through `/api/pages/[id]/surgery`, the same endpoint the note search panel uses. This component
 * only collects the choice, shows the preview the route planned, and says what happened. It never
 * decides what a merge does to a link, which headings a split takes, or when a selection is too long.
 */
interface Hit {
  id: string
  title: string
}

interface MergePreview {
  ok: boolean
  code?: string
  combinedText?: string
  propertyConflicts?: { key: string; target: string; source: string }[]
  report?: {
    linksRewritten: number
    linksAliased: number
    propertyConflicts: number
    tagsAdded: number
    aliasesAdded: number
  }
}

export function PageSurgeryPanel({
  workspaceId,
  pageId,
  onDone,
  getSelection,
  readOnly = false,
  t,
}: {
  workspaceId: string
  pageId: string
  onDone?: () => void
  /** The text selected in the page body, as offsets in its Markdown, or null when nothing is. */
  getSelection?: () => { start: number; end: number } | null
  readOnly?: boolean
  t: Translate
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [sourceId, setSourceId] = useState('')
  const [preview, setPreview] = useState<MergePreview | null>(null)
  const [keepStub, setKeepStub] = useState(false)
  const [level, setLevel] = useState<1 | 2 | 3>(2)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [extractMode, setExtractMode] = useState<'link' | 'embed'>('link')
  const [passage, setPassage] = useState<{ wiki: string; url: string } | null>(null)

  const search = async (text: string) => {
    setQuery(text)
    if (text.trim() === '') {
      setHits([])
      return
    }
    const found = await apiGet<{ hits: Hit[] }>(
      `/api/note-search?workspaceId=${encodeURIComponent(workspaceId)}&q=${encodeURIComponent(text)}&limit=10`,
    )
    setHits(found.hits.filter((hit) => hit.id !== pageId))
  }

  const previewMerge = async (id: string) => {
    setSourceId(id)
    setStatus(null)
    setPreview(
      await apiGet<MergePreview>(
        `/api/pages/${encodeURIComponent(pageId)}/surgery?workspaceId=${encodeURIComponent(workspaceId)}&action=merge-preview&sourceId=${encodeURIComponent(id)}`,
      ),
    )
  }

  const run = async (body: Record<string, unknown>, doneKey: string) => {
    setBusy(true)
    setStatus(null)
    try {
      const result = await apiSend<{
        ok: boolean
        code?: string
        params?: Record<string, string | number>
        created?: { title: string } | { title: string }[]
      }>(
        `/api/pages/${encodeURIComponent(pageId)}/surgery?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        body,
      )
      if (!result.ok) {
        setStatus(
          t(`s6d.${String(body.action)}.refused.${result.code ?? 'unknown'}`, result.params),
        )
        return
      }
      const created = Array.isArray(result.created)
        ? result.created
        : result.created
          ? [result.created]
          : []
      setStatus(t(doneKey, { title: created[0]?.title ?? '', count: created.length }))
      onDone?.()
    } catch (err) {
      // A refusal from the core (an empty or too long selection) arrives as a 409 with its code.
      const code = err instanceof HubApiError ? err.code : undefined
      setStatus(
        code && body.action === 'extract'
          ? t(`s6d.extract.refused.${code}`)
          : t('s6d.surgery.failed'),
      )
    } finally {
      setBusy(false)
    }
  }

  /** The current selection, or a line saying there is none. */
  const selection = (): { start: number; end: number } | null => {
    const picked = getSelection?.() ?? null
    if (!picked || picked.end <= picked.start) {
      setStatus(t('s6d.extract.noSelection'))
      return null
    }
    return picked
  }

  const extract = async () => {
    const picked = selection()
    if (!picked) return
    await run(
      { action: 'extract', start: picked.start, end: picked.end, mode: extractMode },
      's6d.extract.done',
    )
  }

  const copyPassage = async () => {
    const picked = selection()
    if (!picked) return
    setBusy(true)
    setStatus(null)
    setPassage(null)
    try {
      const result = await apiSend<{ ok: boolean; wiki: string; url: string }>(
        `/api/pages/${encodeURIComponent(pageId)}/surgery?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { action: 'passage', start: picked.start, end: picked.end, base: window.location.origin },
      )
      setPassage({ wiki: result.wiki, url: result.url })
      try {
        await navigator.clipboard.writeText(result.url)
        setStatus(t('s6am.passage.copied'))
      } catch {
        setStatus(t('s6am.passage.copyBlocked'))
      }
    } catch (err) {
      const code = err instanceof HubApiError ? err.code : undefined
      setStatus(
        code === 'empty' || code === 'cross-block' || code === 'too-long' || code === 'no-note'
          ? t(`s6am.passage.refused.${code}`, { count: PASSAGE_TEXT_MAX })
          : t('s6d.surgery.failed'),
      )
    } finally {
      setBusy(false)
    }
  }

  if (!open)
    return (
      <button
        type="button"
        className="inline-flex min-h-11 items-center text-xs underline"
        onClick={() => setOpen(true)}
      >
        {t('s6d.surgery.open')}
      </button>
    )

  return (
    <section
      className="rounded border border-neutral-300 p-3 text-sm dark:border-neutral-700"
      aria-label={t('s6d.surgery.open')}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-medium">{t('s6d.merge.title')}</h3>
        <button
          type="button"
          className="inline-flex min-h-11 items-center text-xs underline"
          onClick={() => setOpen(false)}
        >
          {t('s6d.surgery.close')}
        </button>
      </div>

      <label className="block text-xs" htmlFor="surgery-target">
        {t('s6d.merge.target')}
      </label>
      <input
        id="surgery-target"
        className="mb-1 w-full rounded border border-neutral-300 px-2 py-1 dark:border-neutral-700"
        value={query}
        onChange={(event) => void search(event.target.value)}
        dir="auto"
      />
      {hits.length > 0 && (
        <ul className="mb-2 max-h-40 overflow-auto text-xs">
          {hits.map((hit) => (
            <li key={hit.id}>
              <button
                type="button"
                className="underline"
                aria-pressed={sourceId === hit.id}
                onClick={() => void previewMerge(hit.id)}
              >
                {hit.title}
              </button>
            </li>
          ))}
        </ul>
      )}

      {preview && !preview.ok && (
        <p role="alert" className="text-xs">
          {t(`s6d.merge.refused.${preview.code ?? 'same-note'}`)}
        </p>
      )}

      {preview?.ok && (
        <div className="mb-2 space-y-1 text-xs">
          <p>{t('s6d.merge.conflicts', { count: preview.report?.propertyConflicts ?? 0 })}</p>
          {(preview.propertyConflicts ?? []).map((conflict) => (
            <p key={conflict.key}>
              {t('s6d.merge.conflictRow', {
                key: conflict.key,
                target: conflict.target,
                source: conflict.source,
              })}
            </p>
          ))}
          <p>{t('s6d.merge.combined', { count: preview.report?.linksRewritten ?? 0 })}</p>
          <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={keepStub}
              onChange={(event) => setKeepStub(event.target.checked)}
            />
            {t('s6d.merge.keepStub')}
          </label>
          <button
            type="button"
            disabled={busy || sourceId === ''}
            className="rounded border border-neutral-300 px-2 py-1 disabled:opacity-50 dark:border-neutral-700"
            onClick={() => void run({ action: 'merge', sourceId, keepStub }, 's6d.merge.done')}
          >
            {t('s6d.merge.commit')}
          </button>
        </div>
      )}

      <div className="mt-3 border-t border-neutral-300 pt-2 text-xs dark:border-neutral-700">
        <h4 className="mb-1 font-medium">{t('s6d.split.title')}</h4>
        <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="radio"
            name="split-level"
            checked={level === 1}
            onChange={() => setLevel(1)}
          />
          {t('s6d.split.level', { level: 1 })}
        </label>
        <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="radio"
            name="split-level"
            checked={level === 2}
            onChange={() => setLevel(2)}
          />
          {t('s6d.split.level', { level: 2 })}
        </label>
        <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="radio"
            name="split-level"
            checked={level === 3}
            onChange={() => setLevel(3)}
          />
          {t('s6d.split.level', { level: 3 })}
        </label>
        <button
          type="button"
          disabled={busy}
          className="mt-1 rounded border border-neutral-300 px-2 py-1 disabled:opacity-50 dark:border-neutral-700"
          onClick={() => void run({ action: 'split', level }, 's6d.split.done')}
        >
          {t('s6d.split.commit')}
        </button>
      </div>

      <div className="mt-3 border-t border-neutral-300 pt-2 text-xs dark:border-neutral-700">
        <h4 className="mb-1 font-medium">{t('s6d.extract.title')}</h4>
        <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="radio"
            name="extract-mode"
            checked={extractMode === 'link'}
            onChange={() => setExtractMode('link')}
          />
          {t('s6d.extract.mode.link')}
        </label>
        <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="radio"
            name="extract-mode"
            checked={extractMode === 'embed'}
            onChange={() => setExtractMode('embed')}
          />
          {t('s6d.extract.mode.embed')}
        </label>
        <button
          type="button"
          disabled={busy || readOnly}
          className="mt-1 rounded border border-neutral-300 px-2 py-1 disabled:opacity-50 dark:border-neutral-700"
          onClick={() => void extract()}
        >
          {t('s6d.extract.commit')}
        </button>
      </div>

      <div className="mt-3 border-t border-neutral-300 pt-2 text-xs dark:border-neutral-700">
        <h4 className="mb-1 font-medium">{t('s6am.passage.title')}</h4>
        <button
          type="button"
          disabled={busy}
          className="rounded border border-neutral-300 px-2 py-1 disabled:opacity-50 dark:border-neutral-700"
          onClick={() => void copyPassage()}
        >
          {t('s6d.passage.copy')}
        </button>
        {passage && (
          <p className="mt-1 break-all" dir="auto">
            {t('s6am.passage.wiki', { wiki: passage.wiki })}
          </p>
        )}
      </div>

      {status && (
        <p role="status" className="mt-2 text-xs">
          {status}
        </p>
      )}
    </section>
  )
}
