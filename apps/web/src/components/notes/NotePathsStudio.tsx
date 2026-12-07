'use client'

/**
 * Notes > Paths (spec KNW-561, KNW-249/250 link display).
 *
 * A note's title is its path: `Exams/Quant/Percentages` is a note inside a
 * namespace, and a namespace nothing claims is still a place a reader can go.
 * Nothing in the app showed that structure, so a title that could not be a path
 * failed silently and a namespace had no way to be seen. This screen lists the
 * workspace's notes by namespace, names every title that cannot be a path, and
 * shows what a link to a target reads like in each display mode.
 *
 * It reads the same page list the notes list reads, so the states it shows are
 * the ones the reader can actually see: a target that is in the list is `ok`, a
 * target that is not is `missing`. A target the reader may not see is reported
 * as missing rather than named, because the screen cannot tell the two apart
 * without saying that a note they cannot open exists.
 */
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  NotePathError,
  listNamespace,
  parentNotePath,
  parseNotePath,
  renameNotePath,
  type NamespaceNote,
  type NamespaceSort,
} from '@learning-hub/core/knowledge/paths'
import { targetView } from '@learning-hub/core/knowledge/link-states'
import {
  DISPLAY_MODES,
  defaultDisplay,
  displayModeLabelKey,
  displayText,
  setCustomText,
  setMode,
  toMarkdown,
  type DisplayMode,
} from '@learning-hub/core/knowledge/link-display'
import { apiGet } from '@/lib/transport'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, EmptyState, PageHeader, Panel, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './notes-lane-catalogs'

interface PageRow {
  id: string
  title: string
  updatedAt?: string | null
}

/** Titles that cannot be a path, with the reason, so a broken one is named rather than skipped. */
export function pathProblems(
  notes: readonly NamespaceNote[],
): Array<{ title: string; problem: string }> {
  const out: Array<{ title: string; problem: string }> = []
  for (const note of notes) {
    try {
      parseNotePath(note.title)
    } catch (error) {
      if (error instanceof NotePathError) out.push({ title: note.title, problem: error.problem })
    }
  }
  return out
}

/**
 * What a link to `target` shows this reader. The state comes from the page list
 * they can see: present is `ok`, absent is `missing`. A note they may not open is
 * reported as missing rather than as private, because this list cannot tell the
 * two apart without saying that a note they cannot open exists.
 */
export function linkPreview(notes: readonly NamespaceNote[], target: string, privateLabel: string) {
  const found = notes.find((note) => note.title === target)
  return targetView({
    state: found ? 'ok' : 'missing',
    requestedText: target,
    title: found?.title ?? target,
    privateLabel,
  })
}

export function NotePathsStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaceId, setWorkspaceId] = useState('')
  const [workspaceReady, setWorkspaceReady] = useState(false)

  // `/api/pages` refuses any request without a workspace id (`pageScope`, pages/route.ts:81), so
  // this list never arrived and the screen said "The notes could not be loaded" on every load
  // (#3004). The id comes from the house resolver the sites and glossary screens use: the
  // remembered workspace when it is one the account can see, else the first visible one.
  useEffect(() => {
    let alive = true
    void loadActiveWorkspaceId()
      .then((id) => {
        if (alive) {
          setWorkspaceId(id)
          setWorkspaceReady(true)
        }
      })
      .catch(() => {
        if (alive) {
          setWorkspaceId('')
          setWorkspaceReady(true)
        }
      })
    return () => {
      alive = false
    }
  }, [])

  const pagesQ = useQuery({
    queryKey: ['pages', workspaceId],
    queryFn: () =>
      apiGet<{ pages: PageRow[] }>(`/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`),
    enabled: workspaceId !== '',
  })
  const pages = pagesQ.data?.pages ?? []

  const [namespace, setNamespace] = useState('')
  const [sort, setSort] = useState<NamespaceSort>('title')
  const [target, setTarget] = useState('')
  const [display, setDisplay] = useState(defaultDisplay)
  const [customDraft, setCustomDraft] = useState('')
  const [renameDraft, setRenameDraft] = useState('')

  const notes: NamespaceNote[] = useMemo(
    () =>
      pages.map((page) => ({
        title: page.title,
        updatedAt: page.updatedAt ? new Date(page.updatedAt).getTime() : null,
      })),
    [pages],
  )

  /** Titles that cannot be a path, with the reason, so a broken one is named. */
  const broken = useMemo(() => pathProblems(notes), [notes])

  // The listing parses every title, so a title that cannot be a path is left out
  // of it and shown in the broken list instead - otherwise one bad title would
  // take the whole screen down rather than being named.
  const listable = useMemo(() => {
    const brokenTitles = new Set(broken.map((item) => item.title))
    return notes.filter((note) => !brokenTitles.has(note.title))
  }, [notes, broken])

  const listing = useMemo(
    () => listNamespace(namespace, listable, sort),
    [namespace, listable, sort],
  )

  const targetNote = notes.find((note) => note.title === target)
  const view = linkPreview(notes, target, t('link.state.private'))
  const linkTarget = {
    targetId: pages.find((page) => page.title === target)?.id ?? '',
    title: targetNote?.title ?? target,
    summary: '',
    icon: '',
  }
  const rename = useMemo(() => {
    if (renameDraft.trim() === '' || target === '') return null
    try {
      return { ok: true as const, path: renameNotePath(target, renameDraft) }
    } catch (error) {
      return {
        ok: false as const,
        problem: error instanceof NotePathError ? error.problem : 'unknown',
      }
    }
  }, [renameDraft, target])

  const customResult = customDraft === '' ? null : setCustomText(display, customDraft)

  return (
    <div className="space-y-4">
      <PageHeader title={t('notes.paths.title')} subtitle={t('notes.paths.subtitle')} />

      {pagesQ.isError && <Callout tone="warning">{t('notes.paths.loadFailed')}</Callout>}
      {pagesQ.isLoading && <p className="text-sm text-tertiary">{t('notes.paths.loading')}</p>}

      {broken.length > 0 && (
        <Panel className="space-y-2 p-4" data-testid="broken-paths">
          <h2 className="text-sm font-semibold">{t('notes.paths.brokenTitle')}</h2>
          <p className="text-xs text-tertiary">{t('notes.paths.brokenHint')}</p>
          <ul className="space-y-1 text-sm">
            {broken.map((item) => (
              <li key={item.title} dir="auto">
                <span className="font-mono text-xs">{item.title}</span>{' '}
                <span className="text-tertiary">{t(`notes.paths.problem.${item.problem}`)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {workspaceReady && workspaceId === '' ? (
        <Panel className="space-y-3 p-4" data-testid="no-notes-yet">
          <EmptyState
            title={t('notes.paths.noNotesYet')}
            description={t('notes.paths.noNotesHint')}
            action={
              <a href="/p" className="text-sm font-medium text-ac-text">
                {t('notes.paths.createNote')}
              </a>
            }
          />
        </Panel>
      ) : (
        <Panel className="space-y-3 p-4" data-testid="namespace-listing">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              {namespace === ''
                ? t('notes.paths.rootNamespace')
                : t('notes.paths.namespace', { path: namespace })}
            </h2>
            <div className="flex gap-2">
              {(['title', 'updated'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={sort === option}
                  onClick={() => setSort(option)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    sort === option
                      ? 'border-hub-accent text-ac-text'
                      : 'border-hub-border text-secondary'
                  }`}
                >
                  {t(`notes.paths.sort.${option}`)}
                </button>
              ))}
            </div>
          </div>

          {namespace !== '' && (
            <button
              type="button"
              onClick={() => setNamespace(parentNotePath(namespace) ?? '')}
              className="text-xs text-ac-text"
            >
              {t('notes.paths.up')}
            </button>
          )}

          {listing.virtual && (
            <p className="text-xs text-tertiary" data-testid="virtual">
              {t('notes.paths.virtual')}
            </p>
          )}

          {/* A read that failed is not an empty folder: `pages` is `[]` when the query rejects, so
              the empty state used to say "nothing here yet" about notes that were never read. */}
          {pagesQ.isError ? (
            <LocalizedLoadFailure
              error={pagesQ.error}
              what={t('notes.paths.title')}
              onRetry={() => void pagesQ.refetch()}
            />
          ) : listing.direct.length === 0 && listing.deeper.length === 0 ? (
            <EmptyState title={t('notes.paths.empty')} />
          ) : (
            <ul className="space-y-1 text-sm" data-testid="direct">
              {listing.direct.map((note) => (
                <li key={note.title}>
                  <button
                    type="button"
                    className="text-start"
                    onClick={() => setNamespace(note.title)}
                    dir="auto"
                  >
                    {note.title.split('/').pop()}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {listing.deeper.length > 0 && (
            <p className="text-xs text-tertiary" data-testid="deeper">
              {t('notes.paths.deeper', { count: listing.deeper.length })}
            </p>
          )}
        </Panel>
      )}

      <Panel className="space-y-3 p-4" data-testid="link-preview">
        <h2 className="text-sm font-semibold">{t('notes.paths.linkTitle')}</h2>
        {target !== '' && (
          <p className="text-xs text-tertiary" data-testid="preview-of">
            {t('notes.paths.previewOf', { page: targetNote?.title ?? target })}
          </p>
        )}
        <TextField
          id="notes-paths-target"
          label={t('notes.paths.targetLabel')}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        />
        <div className="flex flex-wrap gap-2" data-testid="display-modes">
          {DISPLAY_MODES.map((mode: DisplayMode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={display.mode === mode}
              onClick={() => setDisplay(setMode(display, mode))}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                display.mode === mode
                  ? 'border-hub-accent text-ac-text'
                  : 'border-hub-border text-secondary'
              }`}
            >
              {t(displayModeLabelKey(mode))}
            </button>
          ))}
        </div>
        {target === '' && (
          <p className="text-xs text-tertiary" data-testid="link-preview-hint">
            {t('notes.paths.needTarget')}
          </p>
        )}
        {target !== '' && (
          <>
            <p className="text-sm" data-testid="target-state">
              {t(`notes.paths.state.${view.state}`)}
            </p>
            <TextField
              id="notes-paths-custom"
              label={t('notes.paths.customLabel')}
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
            />
            {customResult && !customResult.ok && (
              <p className="text-xs text-danger-text" data-testid="custom-refused">
                {t(`notes.paths.custom.${customResult.reason ?? 'empty'}`)}
              </p>
            )}
            <p className="text-sm" data-testid="display-text">
              {displayText(display, linkTarget)}
            </p>
            <p className="font-mono text-xs text-tertiary" data-testid="display-markdown">
              {toMarkdown(display, linkTarget)}
            </p>
          </>
        )}

        <TextField
          id="notes-paths-rename"
          label={t('notes.paths.renameLabel')}
          value={renameDraft}
          onChange={(e) => setRenameDraft(e.target.value)}
        />
        {rename && (
          <p className="text-xs" data-testid="rename-preview">
            {rename.ok
              ? t('notes.paths.renameOk', { path: rename.path })
              : t(`notes.paths.problem.${rename.problem}`)}
          </p>
        )}
      </Panel>
    </div>
  )
}
