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
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import {
  buildReadingStateFile,
  parseReadingStateFile,
  type ReadingStateFile,
} from '@/components/reading/reading-state-file'
import { useLists, type ListsApi } from './use-lists'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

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

  const send = () => {
    if (preview === null) return
    if (typeof navigator !== 'undefined' && navigator.clipboard !== undefined) {
      void navigator.clipboard.writeText(preview.text)
    }
    if (typeof document !== 'undefined') {
      const blob = new Blob([preview.text], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = listFilename(selected!, format === 'text' ? 'txt' : 'md')
      anchor.click()
      URL.revokeObjectURL(url)
    }
    setConfirming(false)
    setDone(t('l6u.export.done'))
  }

  return (
    <Panel className={className} title={t('l6u.export.title')} data-testid="list-export-panel">
      <p className="text-xs text-tertiary">{t('l6u.export.intro')}</p>

      <ListStateFileSection lists={lists} />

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
            className="max-h-48 overflow-auto rounded-lg border border-black/10 p-2 dark:border-(--hub-border) text-xs whitespace-pre-wrap break-words"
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
              <Button size="sm" onClick={send}>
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

const TABS_KEY = 'reading.multidoc.tabs.v1'
const PAIRS_KEY = 'reading.multidoc.pairs.v1'

function countTabs(raw: unknown): number {
  if (typeof raw !== 'object' || raw === null) return 0
  const tabs = (raw as { tabs?: unknown }).tabs
  return Array.isArray(tabs) ? tabs.length : 0
}

/**
 * The whole device state as one file, and the way back in (slice S15, READ-5).
 *
 * The Markdown above is a list a person reads; it cannot be read back, because an order, a due day and
 * a saved view are not words in a document. This section carries the state itself - every list, its
 * items, the due days, the views, the pins and the skips, plus the split view's open tabs and kept
 * pairs - so a reader can move to another device without rebuilding any of it. Nothing is overwritten
 * until the file has parsed and the reader has said yes to what it holds.
 */
export function ListStateFileSection({ lists }: { lists: ListsApi }) {
  const { t } = useReadingTranslator()
  const [ready, setReady] = useState<ReadingStateFile | null>(null)
  const [failed, setFailed] = useState(false)
  const [imported, setImported] = useState(false)

  const download = () => {
    const text = buildReadingStateFile({
      lists: lists.state,
      tabs: readDeviceStorage(TABS_KEY),
      pairs: readDeviceStorage(PAIRS_KEY),
    })
    if (typeof document === 'undefined') return
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'reading-state.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const pick = async (file: File | undefined) => {
    setImported(false)
    setReady(null)
    setFailed(false)
    if (file === undefined) return
    const result = parseReadingStateFile(await file.text())
    if (!result.ok) {
      setFailed(true)
      return
    }
    setReady(result.file)
  }

  const replace = () => {
    if (ready === null) return
    lists.replaceAll(ready.lists)
    if (ready.tabs !== null) writeDeviceStorage(TABS_KEY, JSON.stringify(ready.tabs))
    if (ready.pairs !== null) writeDeviceStorage(PAIRS_KEY, JSON.stringify(ready.pairs))
    setReady(null)
    setImported(true)
  }

  return (
    <section className="mt-3 space-y-2 border-t border-black/10 pt-3 dark:border-(--hub-border)" data-testid="list-state-file">
      <p className="text-sm font-medium">{t('l6u.state.title')}</p>
      <p className="text-xs text-tertiary">{t('l6u.state.intro')}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={download}>
          {t('l6u.state.download')}
        </Button>
        <input
          type="file"
          accept="application/json,.json"
          aria-label={t('l6u.state.import')}
          className="min-h-11 text-xs"
          onChange={(event) => void pick(event.target.files?.[0])}
        />
      </div>
      {failed ? (
        <p role="alert" className="text-xs text-danger-text">
          {t('l6u.state.failed')}
        </p>
      ) : null}
      {ready !== null ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="status" className="text-xs text-status-warning-text">
            {t('l6u.state.ready', {
              lists: ready.lists.lists.length,
              views: ready.lists.views.length,
              tabs: countTabs(ready.tabs),
            })}
          </p>
          <Button size="sm" onClick={replace}>
            {t('l6u.state.confirmAction')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setReady(null)}>
            {t('l6u.state.cancel')}
          </Button>
        </div>
      ) : null}
      {imported ? (
        <p role="status" className="text-xs text-tertiary">
          {t('l6u.state.done')}
        </p>
      ) : null}
    </section>
  )
}
