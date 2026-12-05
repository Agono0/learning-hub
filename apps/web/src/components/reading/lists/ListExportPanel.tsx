'use client'

/**
 * Export and share a list (spec 18/50 RLE-006).
 *
 * What leaves the device is the list: its title, its note, and each document with the line the
 * reader wrote about it in this list. Private annotations are never in the file, because a list is
 * shared and an annotation is not. The file name comes from the title and survives an Arabic title.
 *
 * Sharing is a confirmation first: the panel shows the exact text and the file name, and nothing is
 * copied or downloaded until the reader says yes.
 */
import React, { useMemo, useState } from 'react'
import { Button, Panel, SelectField, Toggle } from '@/ui'
import {
  listFilename,
  listToMarkdown,
  shareNeedsConfirm,
  sharePreview,
} from '@learning-hub/core/lists/export'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import { useLists } from './use-lists'
import { useReadingTranslator } from '@/components/reading/reading-locale'

export function ListExportPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const lists = useLists()
  const { sources } = useStudioSources()
  // A shared list is read by someone without the library, so the file carries titles, not ids.
  const titleOf = useMemo(() => {
    const byId = new Map(sources.map((source) => [source.id, source.title]))
    return (docId: string) => byId.get(docId)
  }, [sources])
  const [listId, setListId] = useState('')
  const [format, setFormat] = useState<'markdown' | 'text'>('markdown')
  const [includeNotes, setIncludeNotes] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const selected =
    lists.state.lists.find((list) => list.id === listId) ?? lists.state.lists[0] ?? null
  const preview = useMemo(
    () =>
      selected === null
        ? null
        : sharePreview(selected, { format, includeItemNotes: includeNotes, titles: titleOf }),
    [selected, format, includeNotes, titleOf],
  )
  const text =
    selected === null
      ? ''
      : listToMarkdown(selected, { format, includeItemNotes: includeNotes, titles: titleOf })

  const send = async () => {
    if (preview === null) return
    // The copy starts inside the click, and its outcome is read below, so the line the reader gets
    // says only what happened: a refused or missing clipboard is not reported as a copy.
    const copy =
      typeof navigator !== 'undefined' && navigator.clipboard !== undefined
        ? navigator.clipboard.writeText(preview.text).then(
            () => true,
            () => false,
          )
        : Promise.resolve(false)
    if (typeof document !== 'undefined') {
      const blob = new Blob([preview.text], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = listFilename(selected!, format === 'text' ? 'txt' : 'md')
      anchor.click()
      // Let the browser start reading the blob before it is released.
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
    const copied = await copy
    setConfirming(false)
    setDone(t(copied ? 'l6u.export.done' : 'l6u.export.downloadedOnly'))
  }

  return (
    <Panel className={className} title={t('l6u.export.title')} data-testid="list-export-panel">
      <p className="text-xs text-tertiary">{t('l6u.export.intro')}</p>

      {lists.state.lists.length === 0 ? (
        <p className="text-sm text-tertiary">{t('l6u.export.empty')}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <SelectField
              label={t('l6u.lists.which')}
              value={selected?.id ?? ''}
              onChange={(event) => {
                setListId(event.target.value)
                setDone(null)
              }}
              className="min-w-40 flex-1"
            >
              {lists.state.lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.title}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('l6u.export.format')}
              value={format}
              onChange={(event) => setFormat(event.target.value as 'markdown' | 'text')}
              className="w-40"
            >
              <option value="markdown">{t('l6u.export.markdown')}</option>
              <option value="text">{t('l6u.export.plain')}</option>
            </SelectField>
          </div>
          <Toggle
            label={t('l6u.export.includeNotes')}
            description={t('l6u.export.includeNotesHint')}
            checked={includeNotes}
            onChange={setIncludeNotes}
          />
          <pre
            className="max-h-48 overflow-auto rounded-lg border border-neutral-200 p-2 text-xs whitespace-pre-wrap break-words dark:border-(--hub-border)"
            dir="auto"
          >
            {text}
          </pre>
          <p className="text-xs text-tertiary">
            {preview === null
              ? ''
              : t('l6u.export.preview', {
                  count: preview.count,
                  filename: preview.filename,
                })}
          </p>
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-status-warning-text" role="status">
                {t('l6u.export.confirm')}
              </p>
              <Button size="sm" onClick={() => void send()}>
                {t('l6u.export.confirmAction')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                {t('l6u.export.cancel')}
              </Button>
            </div>
          ) : (
            <Button
              disabled={selected === null || !shareNeedsConfirm(selected)}
              onClick={() => {
                setDone(null)
                setConfirming(true)
              }}
            >
              {t('l6u.export.share')}
            </Button>
          )}
          {done !== null ? (
            <p className="text-xs text-tertiary" role="status">
              {done}
            </p>
          ) : null}
        </>
      )}
    </Panel>
  )
}
