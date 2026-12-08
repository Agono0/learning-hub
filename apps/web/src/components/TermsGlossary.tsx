'use client'

/**
 * The glossary (spec 18.57, TXM-001 to TXM-008): the standalone /terms surface. It reads the
 * workspace's terms with TXM-008's filters and counts, and it says what it is doing in every state
 * a reader can land in: loading, no terms at all, no terms matching the filters, a failed read, and
 * a saved change. A term is added with the reader's own definition; a second add of the same
 * spelling comes back as the term already there, with its definition kept.
 *
 * Section 6 slice I adds the three views the rules already had and no screen read:
 * - `terms`: the flat list, with each definition's known terms underlined (TXM-002), a card per term
 *   (TXM-005), and the CSV round trip (TXM-007).
 * - `course`: one course's glossary merged across its documents (TXM-004).
 * - `lookup`: a word looked up in the workspace's own dictionary, or the fallback sentence when
 *   there is none (TXM-003).
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Plus, Search, Tag, Trash2, Upload, X } from 'lucide-react'
import { findTermMatches, type GlossaryEntry } from '@learning-hub/core/terms'
import { apiDownload, apiGet, apiSend } from '@/lib/transport'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, PageHeader, Panel, Skeleton } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useConfirm } from '@/components/ui/use-confirm'
import {
  CourseGlossaryView,
  HighlightedText,
  LookupView,
  type LookupAnswer,
} from './terms/terms-views'

interface TermRow {
  id: string
  term: string
  definition: string
  documentId: string | null
  courseId: string | null
  tags: string[]
  links: string[]
  updatedAt: string
}

interface TermsResponse {
  terms: TermRow[]
  counts: {
    byCourse: Record<string, number>
    byTag: Record<string, number>
    byDocument: Record<string, number>
  }
  filtered: boolean
}

interface CourseGlossaryResponse {
  courseId: string
  entries: GlossaryEntry[]
  conflicts: GlossaryEntry[]
}

interface CardResponse {
  deckName: string
  created: { termId: string; cardId: number }[]
  skippedExisting: string[]
  skippedInvalid: string[]
}

interface ImportResponse {
  rows: number
  added: number
  existing: number
  errors: { row: number; reason: string }[]
}

/** A stored term as the pure highlight rule wants it: the rule reads the id and the spelling. */
const asTerm = (row: TermRow) => ({
  id: row.id,
  term: row.term,
  definition: row.definition,
  documentId: row.documentId,
  courseId: row.courseId,
  tags: row.tags,
  anchor: null,
  links: row.links,
  createdAt: row.updatedAt,
  updatedAt: row.updatedAt,
})

export function TermsGlossary() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { ask, confirmDialog } = useConfirm()

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [tab, setTab] = useState<'terms' | 'course' | 'lookup'>('terms')
  const [data, setData] = useState<TermsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [documentId, setDocumentId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [tag, setTag] = useState('')
  const [draftTerm, setDraftTerm] = useState('')
  const [draftDefinition, setDraftDefinition] = useState('')
  const [glossary, setGlossary] = useState<CourseGlossaryResponse | null>(null)
  const [glossaryCourse, setGlossaryCourse] = useState('')
  const [glossaryError, setGlossaryError] = useState<string | null>(null)
  const [lookupWord, setLookupWord] = useState('')
  const [lookup, setLookup] = useState<LookupAnswer | null>(null)
  const [busy, setBusy] = useState(false)

  const [workspaceChecked, setWorkspaceChecked] = useState(false)

  // The workspace comes from the house resolver, the one the sites and automations screens already
  // use (`lib/active-workspace.ts`): the remembered workspace when it is one the account can see,
  // otherwise the first visible one. Reading `pages-active-workspace` alone dead-ended here, since
  // nothing in the app writes that key, so a reader with a workspace was shown "no workspace"
  // (#2430).
  useEffect(() => {
    let alive = true
    void loadActiveWorkspaceId()
      .then((id) => {
        if (alive) setWorkspaceId(id || null)
      })
      .catch(() => {
        if (alive) setWorkspaceId(null)
      })
      .finally(() => {
        if (alive) setWorkspaceChecked(true)
      })
    return () => {
      alive = false
    }
  }, [])

  const filtered = Boolean(text || documentId || courseId || tag)

  const load = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    setError(null)
    try {
      const query: Record<string, string | undefined> = { workspaceId }
      if (text) query.text = text
      if (documentId) query.documentId = documentId
      if (courseId) query.courseId = courseId
      if (tag) query.tag = tag
      setData(await apiGet<TermsResponse>('/api/terms', query))
    } catch {
      setError(t('terms.error'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, text, documentId, courseId, tag, t])

  useEffect(() => {
    void load()
  }, [load])

  const documents = useMemo(
    () => Object.entries(data?.counts?.byDocument ?? {}).sort((a, b) => a[0].localeCompare(b[0])),
    [data],
  )
  const courses = useMemo(
    () => Object.entries(data?.counts?.byCourse ?? {}).sort((a, b) => a[0].localeCompare(b[0])),
    [data],
  )
  const tags = useMemo(
    () => Object.entries(data?.counts?.byTag ?? {}).sort((a, b) => a[0].localeCompare(b[0])),
    [data],
  )

  const add = useCallback(async () => {
    if (!workspaceId || !draftTerm.trim()) return
    try {
      const saved = await apiSend<{ term: TermRow; added: boolean }>(
        `/api/terms?workspaceId=${workspaceId}`,
        'POST',
        {
          action: 'add',
          term: draftTerm.trim(),
          definition: draftDefinition.trim(),
          documentId: documentId || null,
          courseId: courseId || null,
        },
      )
      setDraftTerm('')
      setDraftDefinition('')
      setNotice(saved.added ? t('terms.added') : t('terms.exists'))
      await load()
    } catch {
      setError(t('terms.error'))
    }
  }, [workspaceId, draftTerm, draftDefinition, documentId, courseId, t, load])

  const remove = useCallback(
    async (id: string) => {
      if (!workspaceId) return
      try {
        await apiSend(`/api/terms?workspaceId=${workspaceId}`, 'POST', { action: 'delete', id })
        setNotice(t('terms.deleted'))
        await load()
      } catch {
        setError(t('terms.error'))
      }
    },
    [workspaceId, t, load],
  )

  /** TXM-005: one term becomes one review card, and a second press adds nothing twice. */
  const makeCard = useCallback(
    async (id: string) => {
      if (!workspaceId) return
      setBusy(true)
      setError(null)
      try {
        const result = await apiSend<CardResponse>(
          `/api/terms?workspaceId=${workspaceId}`,
          'POST',
          {
            action: 'card',
            ids: [id],
          },
        )
        if (result.created.length > 0) {
          setNotice(t('terms.card.made', { count: result.created.length, deck: result.deckName }))
        } else if (result.skippedExisting.length > 0) {
          setNotice(t('terms.card.exists'))
        } else {
          setNotice(t('terms.card.refused'))
        }
      } catch {
        setError(t('terms.card.error'))
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, t],
  )

  /** TXM-007: the whole glossary as a file, and a file back in. */
  const exportCsv = useCallback(async () => {
    if (!workspaceId) return
    try {
      await apiDownload(`/api/terms?export=csv&workspaceId=${workspaceId}`, 'glossary.csv')
    } catch {
      setError(t('terms.error'))
    }
  }, [workspaceId, t])

  const importCsv = useCallback(
    async (file: File) => {
      if (!workspaceId) return
      setBusy(true)
      setError(null)
      try {
        const csv = await file.text()
        const result = await apiSend<ImportResponse>(
          `/api/terms?workspaceId=${workspaceId}`,
          'POST',
          {
            action: 'import',
            csv,
            courseId: courseId || null,
            documentId: documentId || null,
          },
        )
        setNotice(
          t('terms.csv.imported', {
            added: result.added,
            existing: result.existing,
            errors: result.errors.length,
          }),
        )
        await load()
      } catch {
        setError(t('terms.error'))
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, courseId, documentId, t, load],
  )

  /** TXM-004: the merged glossary of one course, read only when the tab asks for it. */
  const loadGlossary = useCallback(
    async (course: string) => {
      if (!workspaceId || !course) return
      setGlossaryError(null)
      try {
        setGlossary(
          await apiGet<CourseGlossaryResponse>('/api/terms', {
            workspaceId,
            view: 'course',
            courseId: course,
          }),
        )
      } catch {
        setGlossaryError(t('terms.error'))
      }
    },
    [workspaceId, t],
  )

  /** TXM-003: a word, looked up in the workspace's own dictionary. */
  const lookUp = useCallback(async () => {
    if (!workspaceId || !lookupWord.trim()) return
    setError(null)
    try {
      setLookup(
        await apiGet<LookupAnswer>('/api/terms', {
          workspaceId,
          lookup: lookupWord.trim(),
          language: locale ?? 'en',
        }),
      )
    } catch {
      setError(t('terms.error'))
    }
  }, [workspaceId, lookupWord, locale, t])

  const clearFilters = useCallback(() => {
    setText('')
    setDocumentId('')
    setCourseId('')
    setTag('')
  }, [])

  const rows = data?.terms ?? []
  const knownTerms = useMemo(() => rows.map(asTerm), [rows])

  // No workspace selected: say so. load() returns before it clears `loading` in that case, so
  // without this the skeleton would stay up for good.
  if (workspaceChecked && !workspaceId) {
    return (
      <Callout tone="info" title={t('s4.terms.no-workspace')}>
        <p className="text-sm">{t('s4.terms.no-workspace.hint')}</p>
      </Callout>
    )
  }

  if (loading && !data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <p className="text-sm text-neutral-500">{t('terms.loading')}</p>
      </div>
    )
  }

  if (error && !data) {
    return (
      <Callout tone="danger" title={t('terms.error')}>
        <Button variant="secondary" onClick={() => void load()}>
          {t('terms.retry')}
        </Button>
      </Callout>
    )
  }

  const count = rows.length

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('terms.title')}
        subtitle={t('terms.subtitle')}
        actions={<Badge>{count === 1 ? t('terms.count.one') : t('terms.count', { count })}</Badge>}
      />

      <Tabs
        items={[
          { key: 'terms', label: t('terms.tab.terms') },
          { key: 'course', label: t('terms.tab.course') },
          { key: 'lookup', label: t('terms.tab.lookup') },
        ]}
        value={tab}
        onChange={setTab}
        label={t('terms.tabs.label')}
      />

      {notice ? <Callout tone="success">{notice}</Callout> : null}
      {error ? (
        <Callout tone="danger" title={t('terms.error')}>
          <Button variant="secondary" onClick={() => void load()}>
            {t('terms.retry')}
          </Button>
        </Callout>
      ) : null}

      {tab === 'terms' ? (
        <>
          <Panel className="space-y-3">
            <label className="flex items-center gap-2">
              <Search aria-hidden className="size-4 text-neutral-400" />
              <input
                aria-label={t('terms.search')}
                className="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800 dark:bg-neutral-900"
                placeholder={t('terms.search.placeholder')}
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label={t('terms.filter.document')}
                className="rounded-md border border-neutral-200 px-2 py-1 text-sm dark:border-neutral-800 dark:bg-neutral-900"
                value={documentId}
                onChange={(event) => setDocumentId(event.target.value)}
              >
                <option value="">{t('terms.filter.document')}</option>
                {documents.map(([id, n]) => (
                  <option key={id} value={id}>
                    {id} ({n})
                  </option>
                ))}
              </select>
              <select
                aria-label={t('terms.filter.course')}
                className="rounded-md border border-neutral-200 px-2 py-1 text-sm dark:border-neutral-800 dark:bg-neutral-900"
                value={courseId}
                onChange={(event) => setCourseId(event.target.value)}
              >
                <option value="">{t('terms.filter.course')}</option>
                {courses.map(([id, n]) => (
                  <option key={id} value={id}>
                    {id} ({n})
                  </option>
                ))}
              </select>
              <select
                aria-label={t('terms.filter.tag')}
                className="rounded-md border border-neutral-200 px-2 py-1 text-sm dark:border-neutral-800 dark:bg-neutral-900"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
              >
                <option value="">{t('terms.filter.tag')}</option>
                {tags.map(([name, n]) => (
                  <option key={name} value={name}>
                    {name} ({n})
                  </option>
                ))}
              </select>
              {filtered ? (
                <Button variant="ghost" onClick={clearFilters}>
                  <X aria-hidden className="size-4" /> {t('terms.clear-filters')}
                </Button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => void exportCsv()}>
                <Download aria-hidden className="size-4" /> {t('terms.csv.export')}
              </Button>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800">
                <Upload aria-hidden className="size-4" />
                <span>{t('terms.csv.import')}</span>
                <input
                  type="file"
                  accept="text/csv,.csv"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void importCsv(file)
                    event.target.value = ''
                  }}
                />
              </label>
            </div>
            <p className="text-xs text-neutral-500">{t('terms.csv.import.hint')}</p>
          </Panel>

          <Panel className="space-y-2">
            <h2 className="text-sm font-medium">{t('terms.add')}</h2>
            <input
              aria-label={t('terms.add.term')}
              className="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800 dark:bg-neutral-900"
              placeholder={t('terms.add.term')}
              value={draftTerm}
              onChange={(event) => setDraftTerm(event.target.value)}
            />
            <textarea
              aria-label={t('terms.add.definition')}
              className="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800 dark:bg-neutral-900"
              placeholder={t('terms.add.definition')}
              rows={2}
              value={draftDefinition}
              onChange={(event) => setDraftDefinition(event.target.value)}
            />
            <Button onClick={() => void add()} disabled={!draftTerm.trim()}>
              <Plus aria-hidden className="size-4" /> {t('terms.add.save')}
            </Button>
          </Panel>

          {count === 0 ? (
            <EmptyState
              title={filtered ? t('terms.filtered-empty') : t('terms.empty')}
              description={filtered ? t('terms.filtered-empty.hint') : t('terms.empty.hint')}
              action={
                filtered ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    {t('terms.clear-filters')}
                  </Button>
                ) : null
              }
            />
          ) : (
            <ul className="space-y-2">
              {rows.map((term) => {
                const others = knownTerms.filter((known) => known.id !== term.id)
                return (
                  <li key={term.id}>
                    <Panel className="space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-medium">{term.term}</h3>
                          <p className="text-sm text-neutral-600 dark:text-neutral-300">
                            {term.definition ? (
                              <HighlightedText
                                text={term.definition}
                                terms={others}
                                matches={findTermMatches(term.definition, others)}
                                onPick={(id) => {
                                  const picked = rows.find((row) => row.id === id)
                                  if (picked) setText(picked.term)
                                }}
                              />
                            ) : (
                              t('terms.definition.none')
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            variant="ghost"
                            disabled={busy || !term.definition.trim()}
                            onClick={() => void makeCard(term.id)}
                          >
                            <Plus aria-hidden className="size-4" />
                            <span className="sr-only">{t('terms.card.make')}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => {
                              void (async () => {
                                // A delete drops the term and every link that points at it, and the
                                // server has no undo, so it asks first with the app's own confirm.
                                const ok = await ask({
                                  title: t('terms.delete.confirmTitle'),
                                  description: t('terms.delete.confirmBody'),
                                  confirmLabel: t('terms.delete.confirmAction'),
                                  destructive: true,
                                })
                                if (ok) await remove(term.id)
                              })()
                            }}
                          >
                            <Trash2 aria-hidden className="size-4" />
                            <span className="sr-only">{t('terms.delete')}</span>
                          </Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                        {term.documentId ? <span>{term.documentId}</span> : null}
                        {term.courseId ? <span>{term.courseId}</span> : null}
                        {term.tags.length > 0 ? (
                          term.tags.map((name) => (
                            <Badge key={name}>
                              <Tag aria-hidden className="size-3" /> {name}
                            </Badge>
                          ))
                        ) : (
                          <span>{t('terms.tags.none')}</span>
                        )}
                      </div>
                    </Panel>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      ) : null}

      {tab === 'course' ? (
        <Panel className="space-y-3">
          <label className="flex flex-wrap items-center gap-2">
            <span className="text-sm">{t('terms.course.pick')}</span>
            <select
              aria-label={t('terms.course.pick')}
              className="rounded-md border border-neutral-200 px-2 py-1 text-sm dark:border-neutral-800 dark:bg-neutral-900"
              value={glossaryCourse}
              onChange={(event) => {
                setGlossaryCourse(event.target.value)
                void loadGlossary(event.target.value)
              }}
            >
              <option value="">{t('terms.course.pick')}</option>
              {courses.map(([id, n]) => (
                <option key={id} value={id}>
                  {id} ({n})
                </option>
              ))}
            </select>
          </label>
          {glossaryError ? <Callout tone="danger" title={glossaryError} /> : null}
          {glossary ? (
            <CourseGlossaryView
              entries={glossary.entries}
              conflicts={glossary.conflicts.length}
              terms={knownTerms}
              labels={{
                count: (entries, conflicts) =>
                  t('terms.course.count', { count: entries, conflicts }),
                conflict: t('terms.course.conflict'),
                sources: t('terms.course.sources'),
                empty: t('terms.course.empty'),
                emptyHint: t('terms.course.empty.hint'),
              }}
              onPick={(id) => {
                const picked = rows.find((row) => row.id === id)
                if (picked) {
                  setText(picked.term)
                  setTab('terms')
                }
              }}
            />
          ) : null}
        </Panel>
      ) : null}

      {tab === 'lookup' ? (
        <Panel className="space-y-3">
          <h2 className="text-sm font-medium">{t('terms.lookup.title')}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label={t('terms.lookup.placeholder')}
              className="min-w-48 flex-1 rounded-md border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800 dark:bg-neutral-900"
              placeholder={t('terms.lookup.placeholder')}
              value={lookupWord}
              onChange={(event) => setLookupWord(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void lookUp()
              }}
            />
            <Button onClick={() => void lookUp()} disabled={!lookupWord.trim()}>
              {t('terms.lookup.action')}
            </Button>
          </div>
          {lookup ? (
            <LookupView
              answer={lookup}
              labels={{
                title: t('terms.lookup.title'),
                fallback: t('terms.lookup.fallback'),
                none: t('terms.lookup.none'),
                found: t('terms.lookup.found'),
              }}
            />
          ) : null}
        </Panel>
      ) : null}
      {confirmDialog}
    </div>
  )
}
