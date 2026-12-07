'use client'

/**
 * Handwriting in search (HNG-004, LSR-005).
 *
 * A page becomes searchable only after recognition and only when the reader asked for it, so this
 * panel is where that permission is given. There is no recogniser on this device yet, and saying so
 * is part of the feature: the person can type what the page says, and those words win over any
 * recognised text, which is the rule the module already holds (`setManualText`).
 *
 * The text stays on this device, in this device's storage, next to the page it describes.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Callout, Panel, TextArea, TextField } from '@/ui'
import { emptyInkIndex } from '@learning-hub/core/search/ink'
import { indexInkPage, searchInk, type InkPageText } from '@/lib/ink-search-source'
import type { Translate } from '@/components/ink/InkPenSettings'

export const INK_TEXT_STORAGE_KEY = 'lh.ink.text.v1'

type Stored = Omit<InkPageText, 'at'> & { at: number }

function readAll(): Record<string, Stored> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(INK_TEXT_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, Stored>) : {}
  } catch {
    return {}
  }
}

function writeAll(all: Record<string, Stored>): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(INK_TEXT_STORAGE_KEY, JSON.stringify(all))
  } catch {
    // Storage can be blocked; the panel then says the text was not kept.
  }
}

export function HandwritingSearch({
  pageId,
  notebookId,
  t,
}: {
  pageId: string
  notebookId: string
  t: Translate
}) {
  const [page, setPage] = useState<InkPageText | null>(null)
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState<'saved' | 'cleared' | null>(null)

  useEffect(() => {
    const stored = readAll()[pageId]
    if (stored) {
      setPage(stored)
      setDraft(stored.manualText ?? '')
    }
  }, [pageId])

  const save = useCallback(
    (next: InkPageText | null) => {
      const all = readAll()
      if (next === null) delete all[pageId]
      else all[pageId] = next
      writeAll(all)
      setPage(next)
      setNotice(next === null ? 'cleared' : 'saved')
    },
    [pageId],
  )

  const onOptIn = (optedIn: boolean) => {
    save({
      pageId,
      notebookId,
      optedIn,
      manualText: draft.trim() === '' ? undefined : draft,
      at: Date.now(),
    })
  }

  const onSaveText = () => {
    const text = draft.trim()
    if (text === '') {
      save(null)
      return
    }
    save({ pageId, notebookId, optedIn: true, manualText: text, at: Date.now() })
  }

  const answer = useMemo(() => {
    if (!page || !page.optedIn || query.trim() === '') return null
    const index = indexInkPage(emptyInkIndex(), page)
    return searchInk(index, [page], query)
  }, [page, query])

  const searchable = page !== null && page.optedIn && (page.manualText ?? '').trim() !== ''

  return (
    <Panel title={t('l6.ink.handwriting.title')} description={t('l6.ink.handwriting.subtitle')}>
      <Callout tone="info">{t('l6.ink.handwriting.noRecogniser')}</Callout>
      <label className="flex min-h-11 items-center gap-2 text-sm text-secondary py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={page?.optedIn ?? false}
          onChange={(e) => onOptIn(e.target.checked)}
        />
        <span>{t('l6.ink.handwriting.optIn')}</span>
      </label>
      <p className="text-xs text-tertiary">{t('l6.ink.handwriting.optInHint')}</p>
      <TextArea
        label={t('l6.ink.handwriting.manual')}
        hint={t('l6.ink.handwriting.manualHint')}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
      />
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={onSaveText}>
          {t('l6.ink.handwriting.save')}
        </Button>
        {notice && (
          <span className="text-xs text-tertiary" role="status">
            {notice === 'saved' ? t('l6.ink.handwriting.saved') : t('l6.ink.handwriting.cleared')}
          </span>
        )}
      </div>
      <TextField
        label={t('l6.ink.handwriting.search')}
        placeholder={t('l6.ink.handwriting.placeholder')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div aria-live="polite" className="space-y-1 text-sm">
        {!searchable && <p className="text-tertiary">{t('l6.ink.handwriting.notIndexed')}</p>}
        {answer !== null && answer.hits.length === 0 && (
          <p className="text-tertiary">{t('l6.ink.handwriting.noMatches', { query })}</p>
        )}
        {answer?.hits.map((hit) => (
          <p key={hit.pageId} className="text-secondary">
            {hit.matchedIn === 'manual'
              ? t('l6.ink.handwriting.hit.manual')
              : t('l6.ink.handwriting.hit.ocr', { band: t(`l6.ink.handwriting.band.${hit.band}`) })}
          </p>
        ))}
      </div>
    </Panel>
  )
}
