'use client'

/**
 * Page, panes and marks (spec 18/23 BMK-001, 18/52 ANN, 18/50 RAX-002/003).
 *
 * The layout decisions the reader makes about the page in front of them: which panes exist and in what
 * order, whether a wide screen splits or tabs, whether a two-page spread is shown, where the marks sit,
 * and what a screen reader is told about a formula or a block of code.
 *
 * A mark is stored as a text anchor with a share of the document beside it, so a bookmark made before a
 * reflow still lands on the same words, and the panel says so when it had to fall back to the share. A
 * reply is only offered on a shared document, because a private document has nobody to reply to. Every
 * pane keeps its landmark role in both directions: the reading order of the panes mirrors, the roles do
 * not.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { Button, Panel, SelectField, Slider, TextArea, TextField, Toggle } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { formatAppNumber } from '@/lib/format'
import { createAnchor, type TextAnchor } from '@learning-hub/core/anchors'
import {
  focusAfterClose,
  readerPanes,
  type PaneCloseReason,
} from '@learning-hub/core/reading/panes'
import {
  SPLIT_MIN_WIDTH,
  anchorNoteToSelection,
  notesForPages,
  paneSide,
  readSplitPref,
  splitMode,
  writeSplitPref,
  type PaneNote,
  type PaneSide,
  type SplitPref,
} from '@learning-hub/core/reading/split'
import {
  MAX_ZOOM,
  MIN_ZOOM,
  currentPageInSpread,
  pagesInSpread,
  pairPages,
  spreadMode,
  spreadZoom,
  toggleSpread,
  type SpreadMode,
} from '@learning-hub/core/reading/spread'
import {
  cornerFor,
  excerptOf,
  makeBookmark,
  resolveBookmarkPosition,
  sortBookmarks,
  toggleBookmark,
  type Bookmark,
} from '@learning-hub/core/reading/bookmarks'
import {
  BOOKMARK_COLORS,
  BOOKMARK_NAME_MAX,
  colorLabelKey,
  defaultBookmarkName,
  normalizeBookmarkName,
  rememberColor,
  rememberedColor,
  searchBookmarks,
  type BookmarkColor,
} from '@learning-hub/core/reading/bookmark-meta'
import {
  REPLY_MAX,
  addReply,
  canDelete,
  deleteReply,
  editReply,
  threadsAvailable,
  visibleReplies,
  type Reply,
} from '@learning-hub/core/reading/comments'
import {
  openThread,
  openThreadCount,
  reopenThread,
  resolveThread,
  visibleThreads,
  type ThreadState,
} from '@learning-hub/core/reading/threads'
import { codeLabel, formulaLabel } from '@learning-hub/core/reading/announce'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

const MARKS_KEY = 'reading.studio.bookmarks'
const COLOR_KEY = 'reading.studio.bookmark-colors'
const SPLIT_KEY = 'reading.studio.split'
const REPLIES_KEY = 'reading.studio.replies'
const THREADS_KEY = 'reading.studio.threads'

const ACTOR = { id: 'local', name: 'Reader' }

function loadJson<T>(key: string, fallback: T): T {
  const raw = readDeviceStorage(key)
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown): void {
  writeDeviceStorage(key, JSON.stringify(value))
}

export function LayoutPanel({
  sourceId,
  direction,
  page,
  widthPx,
  deviceId,
  shared,
  className,
}: {
  sourceId: number
  direction: 'ltr' | 'rtl'
  page: number
  widthPx: number
  deviceId: string
  /** Whether the document is shared, which is what makes a reply possible at all. */
  shared: boolean
  className?: string
}) {
  const { t } = useReadingTranslator()
  const [splitPrefs, setSplitPrefs] = useState<SplitPref[]>([])
  const [contentsOpen, setContentsOpen] = useState(true)
  const [closeReason, setCloseReason] = useState<PaneCloseReason>('toggle')
  const [spread, setSpread] = useState<SpreadMode>('single')
  const [coverOffset, setCoverOffset] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [colors, setColors] = useState<Record<number, string>>({})
  const [color, setColor] = useState<BookmarkColor>('blue')
  const [name, setName] = useState('')
  const [query, setQuery] = useState('')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [replies, setReplies] = useState<Reply[]>([])
  const [threads, setThreads] = useState<ThreadState[]>([])
  const [replyDraft, setReplyDraft] = useState('')
  const [showResolved, setShowResolved] = useState(false)
  const [doc, setDoc] = useState('')
  const [announcements, setAnnouncements] = useState<{ id: string; label: string }[]>([])
  const [notes, setNotes] = useState<PaneNote[]>([])

  useEffect(() => {
    setSplitPrefs(loadJson<SplitPref[]>(SPLIT_KEY, []))
    setBookmarks(loadJson<Bookmark[]>(MARKS_KEY, []))
    setColors(loadJson<Record<number, string>>(COLOR_KEY, {}))
    setReplies(loadJson<Reply[]>(REPLIES_KEY, []))
    setThreads(loadJson<ThreadState[]>(THREADS_KEY, []))
    const root =
      typeof document === 'undefined' ? null : document.querySelector('[data-reader-page]')
    if (root !== null) {
      setDoc((root.textContent ?? '').replace(/\s+/g, ' ').trim())
      const found: { id: string; label: string }[] = []
      root.querySelectorAll('[data-formula]').forEach((node, index) => {
        const raw = (node.getAttribute('data-formula') ?? node.textContent ?? '').trim()
        const readable = (node.getAttribute('data-formula-readable') ?? '').trim()
        found.push({ id: `formula-${index}`, label: formulaLabel(readable, raw) })
      })
      root.querySelectorAll('pre').forEach((node, index) => {
        const language = node.getAttribute('data-language')
        found.push({ id: `code-${index}`, label: codeLabel(node.textContent ?? '', language) })
      })
      setAnnouncements(found)
    }
    const stored = rememberedColor(loadJson<Record<number, string>>(COLOR_KEY, {}), sourceId)
    if (stored !== null) setColor(stored)
    setSpread(spreadMode(widthPx) === 'spread' ? 'spread' : 'single')
  }, [sourceId, widthPx])

  const split = splitMode(widthPx)
  const side = paneSide(direction, readSplitPref(splitPrefs, deviceId)?.side ?? null)
  const panes = readerPanes(direction)
  const pair = pairPages(page, { coverOffset, rtl: direction === 'rtl' })
  const inSpread = pagesInSpread(pair)
  const current = currentPageInSpread(page, pair) ?? page
  const outline = useMemo(() => buildOutline(doc), [doc])
  const percent = doc === '' ? 0 : Math.min(1, Math.max(0, page / Math.max(1, page)))

  const chooseSide = (next: PaneSide) => {
    const updated = writeSplitPref(splitPrefs, { deviceId, mode: split, side: next })
    setSplitPrefs(updated)
    save(SPLIT_KEY, updated)
  }

  const selection = () => readSelection()
  const pageShare = () => {
    const picked = selection()
    if (picked === null || doc === '') return percent
    return Math.min(1, picked.start / Math.max(1, doc.length))
  }

  const addMark = () => {
    const picked = selection()
    const anchor: TextAnchor | null =
      picked === null || doc === '' ? null : createAnchor(doc, picked.start, picked.end)
    if (anchor === null) return
    const made = makeBookmark({
      sourceId,
      anchor,
      percent: pageShare(),
      color,
      name: normalizeBookmarkName(name) ?? defaultBookmarkName(outline, pageShare()),
      createdAt: new Date().toISOString(),
    })
    if (!made.ok) return
    const next = toggleBookmark(bookmarks, made.bookmark)
    setBookmarks(next.bookmarks)
    save(MARKS_KEY, next.bookmarks)
    setColors(rememberColor(colors, sourceId, color))
    save(COLOR_KEY, rememberColor(colors, sourceId, color))
    setName('')
  }

  const removeMark = (mark: Bookmark) => {
    const next = toggleBookmark(bookmarks, mark)
    setBookmarks(next.bookmarks)
    save(MARKS_KEY, next.bookmarks)
  }

  const shown = searchBookmarks(
    sortBookmarks(bookmarks.filter((mark) => mark.deletedAt == null)),
    query,
  )
  const selected = bookmarks.find((mark) => mark.key === selectedKey) ?? null
  const threadFor = (annotationId: string) =>
    threads.find((state) => state.annotationId === annotationId) ?? openThread(annotationId)

  const postReply = () => {
    if (selected === null) return
    const added = addReply(replies, {
      id: `r-${Date.now()}`,
      annotationId: selected.key,
      authorId: ACTOR.id,
      authorName: ACTOR.name,
      text: replyDraft,
      createdAt: new Date().toISOString(),
      shared,
    })
    if (!added.ok) return
    setReplies(added.replies)
    save(REPLIES_KEY, added.replies)
    setReplyDraft('')
    // Answering a resolved thread reopens it.
    const reopened = reopenThread(threadFor(selected.key))
    const nextThreads = [
      ...threads.filter((state) => state.annotationId !== selected.key),
      reopened.next,
    ]
    setThreads(nextThreads)
    save(THREADS_KEY, nextThreads)
  }

  return (
    <Panel className={className} title={t('l6d.layout.title')} data-testid="layout-panel">
      <section aria-label={t('l6d.layout.panes')} className="space-y-1">
        <h3 className="text-sm font-medium">{t('l6d.layout.panes')}</h3>
        <ul className="space-y-1 text-sm">
          {panes.map((pane) => (
            <li key={pane.id} className="flex items-center justify-between gap-2">
              <span>
                {t(pane.labelKey)} <span className="text-tertiary">({pane.landmark})</span>
              </span>
              {pane.id === 'contents' ? (
                <Toggle
                  label={t('l6d.layout.contentsOpen')}
                  checked={contentsOpen}
                  onChange={(next) => {
                    setContentsOpen(next)
                    setCloseReason(next ? 'toggle' : 'toggle')
                  }}
                />
              ) : null}
            </li>
          ))}
        </ul>
        <p className="text-xs text-tertiary">
          {t('l6d.layout.closeFocus', {
            target: t(`l6d.layout.focus.${focusAfterClose(closeReason)}`),
          })}
        </p>
        <SelectField
          label={t('l6d.layout.splitMode')}
          value={split}
          onChange={() => undefined}
          hint={t('l6d.layout.splitHint', { min: SPLIT_MIN_WIDTH, width: Math.round(widthPx) })}
          className="w-56"
        >
          <option value="split">{t('l6.split.mode.split')}</option>
          <option value="tabs">{t('l6.split.mode.tabs')}</option>
        </SelectField>
        <SelectField
          label={t('l6d.layout.paneSide')}
          value={side}
          onChange={(event) => chooseSide(event.target.value as PaneSide)}
          className="w-40"
        >
          <option value="left">{t('l6d.layout.sideLeft')}</option>
          <option value="right">{t('l6d.layout.sideRight')}</option>
        </SelectField>
        <p className="text-xs text-tertiary">
          {t('l6d.layout.notesHere', {
            n: notesForPages(notes, inSpread).length,
            pages: inSpread.join(', '),
          })}
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            const picked = selection()
            if (picked === null) return
            const base: PaneNote = { id: `pn-${Date.now()}`, page, text: '' }
            const anchored = anchorNoteToSelection(base, {
              start: picked.start,
              end: picked.end,
              quote: picked.text,
            })
            const next = [...notes, anchored]
            setNotes(next)
          }}
        >
          {t('l6d.layout.anchorNote')}
        </Button>
      </section>

      <section aria-label={t('l6d.layout.spread')} className="space-y-1">
        <h3 className="text-sm font-medium">{t('l6d.layout.spread')}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setSpread(toggleSpread(spread))}>
            {spread === 'spread' ? t('l6.spread.single') : t('l6.spread.double')}
          </Button>
          <Toggle
            label={t('l6d.layout.coverOffset')}
            checked={coverOffset}
            onChange={setCoverOffset}
          />
        </div>
        <p className="text-xs text-tertiary">
          {t('l6d.layout.pair', {
            left: pair.left === null ? '-' : String(pair.left),
            right: pair.right === null ? '-' : String(pair.right),
            page: String(current),
          })}
        </p>
        <Slider
          label={t('l6d.layout.zoom')}
          value={zoom}
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.1}
          onChange={(next) => setZoom(spreadZoom(next))}
          format={(value) => `${formatAppNumber(Math.round(value * 100))}%`}
        />
      </section>

      <section aria-label={t('l6d.layout.marks')} className="space-y-1">
        <h3 className="text-sm font-medium">
          {t('l6d.layout.marks')} ({formatAppNumber(shown.length)})
        </h3>
        <TextField
          label={t('l6.bookmark.name')}
          value={name}
          maxLength={BOOKMARK_NAME_MAX}
          onChange={(event) => setName(event.target.value)}
        />
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={t('l6.bookmark.color')}
        >
          {BOOKMARK_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === color}
              onClick={() => setColor(option)}
              className={`min-h-11 rounded border px-2 text-xs ${option === color ? 'ring-2' : ''}`}
            >
              {t(colorLabelKey(option))}
            </button>
          ))}
        </div>
        <p className="text-xs text-tertiary">{t(`l6x.corner.sentence.${cornerFor(direction)}`)}</p>
        <Button size="sm" onClick={addMark} disabled={doc === ''}>
          {t('l6.bookmark.add')}
        </Button>
        <TextField
          label={t('l6d.layout.searchMarks')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
          {shown.map((mark) => {
            const position = doc === '' ? null : resolveBookmarkPosition(doc, mark)
            return (
              <li key={mark.key} className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  className="min-h-11 flex-1 text-start"
                  aria-pressed={mark.key === selectedKey}
                  onClick={() => setSelectedKey(mark.key)}
                >
                  <span className="font-medium" dir="auto">
                    {mark.name ?? excerptOf(mark.excerpt)}
                  </span>
                  <span className="text-tertiary">
                    {' '}
                    {t(colorLabelKey(mark.color))} ·{' '}
                    {formatAppNumber(Math.round(mark.percent * 100))}%
                    {position?.kind === 'estimated' ? ` · ${t('l6.bookmark.estimated')}` : ''}
                  </span>
                </button>
                <Button size="sm" variant="ghost" onClick={() => removeMark(mark)}>
                  {t('l6.bookmark.remove')}
                </Button>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-label={t('l6d.layout.threads')} className="space-y-1">
        <h3 className="text-sm font-medium">
          {t('l6d.layout.threads')} ({formatAppNumber(openThreadCount(threads))})
        </h3>
        <Toggle
          label={t('l6d.layout.showResolved')}
          checked={showResolved}
          onChange={setShowResolved}
        />
        <ul className="space-y-1 text-sm">
          {visibleThreads(threads, { showResolved }).map((state) => (
            <li key={state.annotationId} className="flex items-center justify-between gap-2">
              <span dir="auto">
                {bookmarks.find((mark) => mark.key === state.annotationId)?.name ??
                  state.annotationId}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const moved =
                    state.resolvedAt === null
                      ? resolveThread(state, ACTOR.id, new Date().toISOString())
                      : reopenThread(state)
                  const next = [
                    ...threads.filter((other) => other.annotationId !== state.annotationId),
                    moved.next,
                  ]
                  setThreads(next)
                  save(THREADS_KEY, next)
                }}
              >
                {state.resolvedAt === null ? t('l6d.layout.resolve') : t('l6d.layout.reopen')}
              </Button>
            </li>
          ))}
        </ul>

        {selected !== null ? (
          <>
            <p className="text-xs text-tertiary" dir="auto">
              {t('l6d.layout.repliesOn', { mark: selected.name ?? excerptOf(selected.excerpt) })}
            </p>
            {!threadsAvailable(shared) ? (
              <p className="text-xs text-tertiary">{t('l6.comments.private')}</p>
            ) : (
              <>
                <TextArea
                  label={t('l6d.layout.reply')}
                  value={replyDraft}
                  maxLength={REPLY_MAX}
                  rows={2}
                  onChange={(event) => setReplyDraft(event.target.value)}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={postReply}
                  disabled={replyDraft.trim() === ''}
                >
                  {t('l6d.layout.postReply')}
                </Button>
              </>
            )}
            <ul className="space-y-1 text-sm">
              {visibleReplies(replies, [])
                .filter((reply) => reply.annotationId === selected.key && reply.deletedAt === null)
                .map((reply) => (
                  <li key={reply.id} className="flex items-start justify-between gap-2" dir="auto">
                    <span>
                      <span className="font-medium">{reply.authorName}</span> {reply.text}
                      {reply.editedAt !== null ? (
                        <span className="text-tertiary"> ({t('l6d.layout.edited')})</span>
                      ) : null}
                    </span>
                    {canDelete(reply, ACTOR.id, ACTOR.id) ? (
                      <span className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const next = editReply(
                              replies,
                              reply.id,
                              reply.text,
                              new Date().toISOString(),
                            )
                            setReplies(next)
                            save(REPLIES_KEY, next)
                          }}
                        >
                          {t('l6d.layout.edit')}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const result = deleteReply(replies, reply.id, {
                              actorId: ACTOR.id,
                              documentOwnerId: ACTOR.id,
                              at: new Date().toISOString(),
                            })
                            if (!result.ok) return
                            setReplies(result.replies)
                            save(REPLIES_KEY, result.replies)
                          }}
                        >
                          {t('l6d.layout.delete')}
                        </Button>
                      </span>
                    ) : null}
                  </li>
                ))}
            </ul>
          </>
        ) : (
          <p className="text-xs text-tertiary">{t('l6d.layout.pickMark')}</p>
        )}
      </section>

      <section aria-label={t('l6d.layout.announce')} className="space-y-1">
        <h3 className="text-sm font-medium">{t('l6d.layout.announce')}</h3>
        {announcements.length === 0 ? (
          <p className="text-xs text-tertiary">{t('l6d.layout.noAnnounce')}</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {announcements.map((item) => (
              <li
                key={item.id}
                dir="auto"
                className="rounded border border-neutral-200 px-2 py-1 dark:border-(--hub-border)"
              >
                {item.label}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Panel>
  )
}

interface Picked {
  text: string
  start: number
  end: number
}

function readSelection(): Picked | null {
  if (typeof window === 'undefined') return null
  const picked = window.getSelection()
  if (picked === null || picked.rangeCount === 0 || picked.isCollapsed) return null
  const root = document.querySelector('[data-reader-page]')
  if (root === null) return null
  const range = picked.getRangeAt(0)
  if (!root.contains(range.commonAncestorContainer)) return null
  const raw = picked.toString().replace(/\s+/g, ' ').trim()
  if (raw === '') return null
  const before = range.cloneRange()
  before.selectNodeContents(root)
  before.setEnd(range.startContainer, range.startOffset)
  const start = before.toString().replace(/\s+/g, ' ').length
  return { text: raw, start, end: start + raw.length }
}

/** Headings of the page text, with their share of the document, for a bookmark's default name. */
function buildOutline(text: string): { title: string; percent: number }[] {
  if (text === '') return []
  return text
    .split(/(?<=[.!?])\s+/)
    .slice(0, 40)
    .map((sentence, index, all) => ({
      title: sentence.slice(0, 60),
      percent: all.length === 0 ? 0 : index / all.length,
    }))
}
