'use client'

/**
 * Reading lists: create, order, note, date (spec 18/50 RLE-001, RLE-002, RLE-003).
 *
 * A list is a title, an optional note and documents in an order the reader chose. Everything here is
 * local, because the spec gives a list no table and no API; the export panel is what carries a list
 * off the device. Documents come from the same shelf the studio reads, so adding one is picking a
 * title the reader already has rather than typing an id.
 *
 * Progress is the share of the list's documents that are finished, with pages as the second number,
 * drawn as ten cells of text so it survives a screen reader and a monochrome screen. A due day is a
 * day in the reader's own zone, and today is never late.
 */
import React, { useMemo, useState } from 'react'
import { formatAppNumber } from '@/lib/format'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Button, EmptyState, Panel, SelectField, TextArea, TextField } from '@/ui'
import type { ReadingList } from '@learning-hub/core/lists/create'
import { dueFor, overdueText } from '@learning-hub/core/lists/due'
import { listProgress, progressText, type DocProgress } from '@learning-hub/core/lists/progress'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import { useLists } from './use-lists'
import { dueDayLabel } from './due-day'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

/** Pages are not stored on a source, so a page count is the reader's progress applied to an estimate. */
function progressOf(source: {
  id: string
  percent: number
  status: string
  wordCount: number
}): DocProgress {
  const pages = Math.max(1, Math.ceil(source.wordCount / 300))
  return {
    docId: source.id,
    finished: source.status === 'finished' || source.percent >= 100,
    pagesRead: Math.round((source.percent / 100) * pages),
    pages,
  }
}

export function ListsPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const lists = useLists()
  const { sources } = useStudioSources()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [picker, setPicker] = useState('')

  const byId = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources])
  const selected: ReadingList | null =
    lists.state.lists.find((list) => list.id === selectedId) ?? lists.state.lists[0] ?? null

  const progress = useMemo(() => {
    if (selected === null) return null
    return listProgress(
      selected,
      selected.items.map((item) => {
        const source = byId.get(item.docId)
        return source === undefined
          ? { docId: item.docId, finished: false, pagesRead: 0, pages: 0 }
          : progressOf(source)
      }),
    )
  }, [selected, byId])

  const late = useMemo(
    () => overdueText(lists.state.due, lists.today),
    [lists.state.due, lists.today],
  )
  const missing = useMemo(
    () => (selected === null ? [] : selected.items.filter((item) => !byId.has(item.docId))),
    [selected, byId],
  )
  const available = sources.filter(
    (source) => selected === null || !selected.items.some((item) => item.docId === source.id),
  )

  return (
    <Panel className={className} data-testid="lists-panel">
      <p className="text-xs text-tertiary">{t('l6u.lists.intro')}</p>

      {late !== null ? (
        <p className="text-xs text-status-warning-text" role="status">
          {t(late.key, { count: late.count, dayKey: dueDayLabel(late.dayKey) })}
        </p>
      ) : null}

      <section aria-label={t('l6u.lists.create')} className="space-y-2">
        <h3 className="text-sm font-medium">{t('l6u.lists.create')}</h3>
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label={t('l6u.lists.name')}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="min-w-40 flex-1"
          />
          <Button
            disabled={title.trim() === ''}
            onClick={() => {
              const id = lists.create(title, notes)
              setTitle('')
              setNotes('')
              if (id !== null) setSelectedId(id)
            }}
          >
            {t('l6u.lists.createAction')}
          </Button>
        </div>
        <TextField
          label={t('l6u.lists.note')}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          hint={t('l6u.lists.noteHint')}
        />
      </section>

      {lists.state.lists.length === 0 ? (
        <EmptyState title={t('l6u.lists.emptyList')} description={t('l6u.lists.emptyListNote')} />
      ) : (
        <>
          <SelectField
            label={t('l6u.lists.which')}
            value={selected?.id ?? ''}
            onChange={(event) => setSelectedId(event.target.value)}
            className="w-full sm:w-64"
          >
            {lists.state.lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.title} ({formatAppNumber(list.items.length)})
              </option>
            ))}
          </SelectField>

          {selected !== null ? (
            <section aria-label={selected.title} className="space-y-2" data-testid="list-editor">
              <div className="flex flex-wrap items-start gap-2">
                <TextField
                  label={t('l6u.lists.name')}
                  value={selected.title}
                  onChange={(event) =>
                    lists.rename(selected.id, event.target.value, selected.notes)
                  }
                  className="min-w-40 flex-1"
                />
                <TextField
                  label={t('l6u.lists.dueDay')}
                  type="date"
                  value={dueFor(lists.state.due, selected.id, '') ?? ''}
                  onChange={(event) =>
                    lists.setDay(
                      selected.id,
                      null,
                      event.target.value === '' ? null : event.target.value,
                    )
                  }
                  className="w-44"
                />
                <Button variant="ghost" className="mt-6" onClick={() => lists.remove(selected.id)}>
                  {t('l6u.lists.delete')}
                </Button>
              </div>
              <p className="text-xs text-tertiary">{t('l6u.lists.dueHint')}</p>
              <TextArea
                label={t('l6u.lists.note')}
                value={selected.notes}
                rows={2}
                onChange={(event) => lists.rename(selected.id, selected.title, event.target.value)}
              />

              {progress !== null ? (
                <p className="text-xs text-tertiary" data-testid="list-progress">
                  {t(progressText(progress).key, {
                    finished: progressText(progress).finished,
                    counted: progressText(progress).counted,
                  })}{' '}
                  · {progress.bar} {formatAppNumber(progress.percent)}% ·{' '}
                  {t('l6u.lists.pages', { read: progress.pagesRead, total: progress.pages })}
                </p>
              ) : null}

              <ul className="space-y-1">
                {selected.items.map((item, index) => {
                  const source = byId.get(item.docId)
                  const day = dueFor(lists.state.due, selected.id, item.docId)
                  return (
                    <li
                      key={item.docId}
                      className="grid gap-1 rounded-lg border border-neutral-200 px-2 py-1.5 text-sm dark:border-(--hub-border)"
                    >
                      <span className="truncate" title={source?.title ?? item.docId}>
                        {index + 1}. {source?.title ?? t('l6u.lists.missingDoc')}
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <input
                          className="input min-w-0 basis-full sm:flex-1"
                          value={item.note}
                          placeholder={t('l6u.lists.itemNote')}
                          aria-label={`${t('l6u.lists.itemNote')}: ${source?.title ?? item.docId}`}
                          onChange={(event) =>
                            lists.note(selected.id, item.docId, event.target.value)
                          }
                        />
                        <TemporalInput
                          className="input w-32"
                          type="date"
                          value={day ?? ''}
                          aria-label={`${t('l6u.lists.dueDay')}: ${source?.title ?? item.docId}`}
                          onChange={(event) =>
                            lists.setDay(
                              selected.id,
                              item.docId,
                              event.target.value === '' ? null : event.target.value,
                            )
                          }
                        />
                        <span className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={t('l6u.lists.up')}
                            disabled={index === 0}
                            onClick={() => lists.move(selected.id, item.docId, index - 1)}
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={t('l6u.lists.down')}
                            disabled={index === selected.items.length - 1}
                            onClick={() => lists.move(selected.id, item.docId, index + 1)}
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => lists.take(selected.id, item.docId)}
                          >
                            {t('l6u.lists.remove')}
                          </Button>
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>

              {selected.items.length === 0 ? (
                <p className="text-xs text-tertiary">{t('l6u.lists.emptyItems')}</p>
              ) : null}
              {missing.length > 0 ? (
                <p className="text-xs text-tertiary">
                  {t('l6u.lists.missingCount', { count: missing.length })}
                </p>
              ) : null}

              <div className="flex flex-wrap items-end gap-2">
                <SelectField
                  label={t('l6u.lists.addFromShelf')}
                  value={picker}
                  onChange={(event) => setPicker(event.target.value)}
                  className="min-w-40 flex-1"
                >
                  <option value="">{t('l6u.lists.pickDoc')}</option>
                  {available.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.title}
                    </option>
                  ))}
                </SelectField>
                <Button
                  disabled={picker === ''}
                  onClick={() => {
                    lists.add(selected.id, picker)
                    setPicker('')
                  }}
                >
                  {t('l6u.lists.add')}
                </Button>
              </div>
            </section>
          ) : null}
        </>
      )}
    </Panel>
  )
}
