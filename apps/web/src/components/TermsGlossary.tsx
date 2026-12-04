'use client'

/**
 * The glossary (spec 18.57, TXM-001 to TXM-008): the standalone /terms surface. It reads the
 * workspace's terms with TXM-008's filters and counts, and it says what it is doing in every state
 * a reader can land in: loading, no terms at all, no terms matching the filters, a failed read, and
 * a saved change. A term is added with the reader's own definition; a second add of the same
 * spelling comes back as the term already there, with its definition kept.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, Tag, Trash2, X } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, LoadFailure, PageHeader, Panel, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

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

const WORKSPACE_KEY = 'pages-active-workspace'

export function TermsGlossary() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  // undefined until localStorage has been read; null when no workspace is selected.
  const [workspaceId, setWorkspaceId] = useState<string | null | undefined>(undefined)
  const [data, setData] = useState<TermsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [failure, setFailure] = useState<unknown>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [documentId, setDocumentId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [tag, setTag] = useState('')
  const [draftTerm, setDraftTerm] = useState('')
  const [draftDefinition, setDraftDefinition] = useState('')

  useEffect(() => {
    setWorkspaceId(window.localStorage.getItem(WORKSPACE_KEY) || null)
  }, [])

  const filtered = Boolean(text || documentId || courseId || tag)

  const load = useCallback(async () => {
    if (!workspaceId) {
      if (workspaceId === null) setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    setFailure(null)
    try {
      const query: Record<string, string | undefined> = { workspaceId }
      if (text) query.text = text
      if (documentId) query.documentId = documentId
      if (courseId) query.courseId = courseId
      if (tag) query.tag = tag
      setData(await apiGet<TermsResponse>('/api/terms', query))
    } catch (caught) {
      setFailure(caught)
      setError(t('terms.error'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, text, documentId, courseId, tag, t])

  useEffect(() => {
    void load()
  }, [load])

  const documents = useMemo(
    () => Object.entries(data?.counts.byDocument ?? {}).sort((a, b) => a[0].localeCompare(b[0])),
    [data],
  )
  const courses = useMemo(
    () => Object.entries(data?.counts.byCourse ?? {}).sort((a, b) => a[0].localeCompare(b[0])),
    [data],
  )
  const tags = useMemo(
    () => Object.entries(data?.counts.byTag ?? {}).sort((a, b) => a[0].localeCompare(b[0])),
    [data],
  )

  const add = useCallback(async () => {
    if (!workspaceId || !draftTerm.trim()) return
    try {
      const saved = await apiSend<{ term: TermRow; added: boolean }>('/api/terms', 'POST', {
        action: 'add',
        term: draftTerm.trim(),
        definition: draftDefinition.trim(),
        documentId: documentId || null,
        courseId: courseId || null,
      })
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
        await apiSend('/api/terms', 'POST', { action: 'delete', id })
        setNotice(t('terms.deleted'))
        await load()
      } catch {
        setError(t('terms.error'))
      }
    },
    [workspaceId, t, load],
  )

  const clearFilters = useCallback(() => {
    setText('')
    setDocumentId('')
    setCourseId('')
    setTag('')
  }, [])

  if (workspaceId === undefined || (loading && !data)) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <p className="text-sm text-neutral-500">{t('terms.loading')}</p>
      </div>
    )
  }

  if (workspaceId === null) {
    return (
      <EmptyState
        title={t('s4.terms.no-workspace')}
        description={t('s4.terms.no-workspace.hint')}
      />
    )
  }

  if (error) {
    return <LoadFailure error={failure} what={t('s4.terms.what')} onRetry={() => void load()} />
  }

  const terms = data?.terms ?? []
  const count = terms.length

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('terms.title')}
        subtitle={t('terms.subtitle')}
        actions={<Badge>{count === 1 ? t('terms.count.one') : t('terms.count', { count })}</Badge>}
      />

      {notice ? <Callout tone="success">{notice}</Callout> : null}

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
          {terms.map((term) => (
            <li key={term.id}>
              <Panel className="space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-medium">{term.term}</h3>
                    <p className="text-sm text-neutral-600 dark:text-neutral-300">
                      {term.definition || t('terms.definition.none')}
                    </p>
                  </div>
                  <Button variant="ghost" onClick={() => void remove(term.id)}>
                    <Trash2 aria-hidden className="size-4" />
                    <span className="sr-only">{t('terms.delete')}</span>
                  </Button>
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
          ))}
        </ul>
      )}
    </div>
  )
}
