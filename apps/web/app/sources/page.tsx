'use client'

/**
 * /sources — the source library (spec 17.29, REF-001 and REF-003). Every book, article, web page
 * and document the captures come from: searchable, sortable by author, year or title, with
 * possible duplicates flagged (same URL key or same title+author+year). A source is added and
 * edited in the inline form with the core's validation (title, year, URL, DOI, ISBN check digit);
 * deleting one tombstones it and never touches its captures. The bibliography export renders the
 * whole library as APA, MLA, BibTeX or RIS, ready to copy. Reads and writes go through
 * /api/capture/sources.
 */
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import { useCachedRead } from '@/lib/offline-reads'
import { StaleDataNotice } from '@/components/ui/stale-data-notice'
import { useStoredSetting } from '@/lib/settings-store'
import {
  Button,
  Callout,
  EmptyState,
  PageHeader,
  SelectField,
  TextArea,
  TextField,
  useToast,
} from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useConfirm } from '@/components/ui/use-confirm'
// Registers this surface's lane catalogs in the route's own module graph: without it the keys
// below are words in the served HTML but render as keys again once the client hydrates, until
// `ensureAllLanes` resolves (#3797).
import './sources-lane-catalogs'
import { localizedFailureText } from '@/lib/localized-failure'
import { sourceHref } from '@/lib/source-link'

type SourceKind = 'web' | 'book' | 'article' | 'document'
interface Source {
  id: number
  kind: SourceKind
  title: string
  authors: string[]
  year: number | null
  url: string | null
  publisher: string | null
  container: string | null
  doi: string | null
  isbn: string | null
  pages: string | null
  captureIds: number[]
}
interface DuplicateGroup {
  key: string
  reason: string
  ids: number[]
}

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

const KINDS: SourceKind[] = ['web', 'book', 'article', 'document']
const STYLES = ['apa', 'mla', 'bibtex', 'ris'] as const

const emptyForm = {
  kind: 'web' as SourceKind,
  title: '',
  authors: '',
  year: '',
  url: '',
  publisher: '',
  container: '',
  doi: '',
  isbn: '',
  pages: '',
}
type Form = typeof emptyForm

export default function SourcesPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { toast } = useToast()
  const { ask, confirmDialog } = useConfirm()

  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'author' | 'year' | 'title'>('title')
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState<Form>(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [attachFor, setAttachFor] = useState<number | null>(null)
  const [attachIds, setAttachIds] = useState('')
  const [style, setStyle] = useState<(typeof STYLES)[number]>('apa')
  const [bibliography, setBibliography] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // The list reads through the offline-aware cache (ODN-008): a failed call shows the last good
  // answer with its age above the list, instead of an empty screen or a silent old list.
  const sourcesRead = useCachedRead<{ sources: Source[]; duplicates?: DuplicateGroup[] }>(
    '/api/capture/sources',
    {
      sort,
      dupes: '1',
      ...(q.trim() ? { q: q.trim() } : {}),
    },
  )
  const sources = 'data' in sourcesRead ? sourcesRead.data.sources : []
  const duplicates = 'data' in sourcesRead ? (sourcesRead.data.duplicates ?? []) : []
  const dupeIds = new Set(duplicates.flatMap((g) => g.ids))

  const refresh = () => sourcesRead.reload()
  const fail = (e: unknown) =>
    setError(localizedFailureText('write', e, t('s4.el.failure.what.change'), t))

  const payload = () => ({
    kind: form.kind,
    title: form.title,
    authors: form.authors
      .split('\n')
      .map((a) => a.trim())
      .filter(Boolean),
    year: form.year.trim() ? Number(form.year) : null,
    url: form.url.trim() || null,
    publisher: form.publisher.trim() || null,
    container: form.container.trim() || null,
    doi: form.doi.trim() || null,
    isbn: form.isbn.trim() || null,
    pages: form.pages.trim() || null,
  })

  const save = useMutation({
    mutationFn: () =>
      editing === null
        ? apiSend('/api/capture/sources', 'POST', payload())
        : apiSend(`/api/capture/sources/${editing}`, 'PATCH', payload()),
    onSuccess: () => {
      toast({ title: t('capsrc.saved') })
      setShowForm(false)
      setEditing(null)
      setForm(emptyForm)
      setError(null)
      refresh()
    },
    onError: fail,
  })

  // A source delete is a tombstone (REF-001): the row stays, so the toast can offer the undo that
  // clears it instead of the person having to remember what the row said (#5067).
  const restore = useMutation({
    mutationFn: (id: number) => apiSend(`/api/capture/sources/${id}/restore`, 'POST'),
    onSuccess: () => {
      toast({ title: t('capsrc.restored'), tone: 'success' })
      refresh()
    },
    onError: fail,
  })

  const remove = useMutation({
    mutationFn: (id: number) => apiSend(`/api/capture/sources/${id}`, 'DELETE'),
    onSuccess: (_data, id) => {
      toast({
        title: t('capsrc.deleted'),
        action: { label: t('capsrc.undo'), onSelect: () => restore.mutate(id) },
      })
      refresh()
    },
    onError: fail,
  })

  // The control names the row it deletes and asks first: a one-click delete in a library the person
  // spent a term building is the kind of loss an alpha cannot answer for (#5067).
  const confirmRemove = async (s: Source) => {
    const ok = await ask({
      title: t('capsrc.deleteTitle', { title: s.title }),
      description: t('capsrc.deleteBody'),
      confirmLabel: t('capsrc.delete'),
      cancelLabel: t('capsrc.cancel'),
      destructive: true,
    })
    if (ok) remove.mutate(s.id)
  }

  const attach = useMutation({
    mutationFn: (id: number) =>
      apiSend(`/api/capture/sources/${id}/attach`, 'POST', {
        captureIds: attachIds
          .split(/[،,]/)
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n > 0),
      }),
    onSuccess: () => {
      toast({ title: t('capsrc.attached') })
      setAttachFor(null)
      setAttachIds('')
      refresh()
    },
    onError: fail,
  })

  const startEdit = (s: Source) => {
    setEditing(s.id)
    setForm({
      kind: s.kind,
      title: s.title,
      authors: s.authors.join('\n'),
      year: s.year === null ? '' : String(s.year),
      url: s.url ?? '',
      publisher: s.publisher ?? '',
      container: s.container ?? '',
      doi: s.doi ?? '',
      isbn: s.isbn ?? '',
      pages: s.pages ?? '',
    })
    setShowForm(true)
  }

  const kindLabel = (k: SourceKind) =>
    k === 'book'
      ? t('capsrc.kindBook')
      : k === 'article'
        ? t('capsrc.kindArticle')
        : k === 'document'
          ? t('capsrc.kindDocument')
          : t('capsrc.kindWeb')

  const loadBibliography = async () => {
    const r = await apiGet<{ text: string }>('/api/capture/sources/bibliography', { style })
    setBibliography(r.text)
  }
  const copyBibliography = async () => {
    if (bibliography === null) return
    try {
      await navigator.clipboard.writeText(bibliography)
      toast({ title: t('capsrc.copied') })
    } catch {
      toast({ title: bibliography.slice(0, 200) })
    }
  }

  return (
    <div dir={dir} className="mx-auto max-w-3xl space-y-4 p-4">
      <PageHeader title={t('capsrc.title')} subtitle={t('capsrc.subtitle')} />

      {error && <Callout tone="danger">{error}</Callout>}

      <div className={`flex flex-wrap items-end gap-2 p-3 ${GLASS}`}>
        <TextField
          label={t('capsrc.search')}
          dir="auto"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <SelectField
          label={t('capsrc.sort')}
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="title">{t('capsrc.sortTitle')}</option>
          <option value="author">{t('capsrc.sortAuthor')}</option>
          <option value="year">{t('capsrc.sortYear')}</option>
        </SelectField>
        <span className="flex-1" />
        <Button
          type="button"
          onClick={() => {
            setEditing(null)
            setForm(emptyForm)
            setShowForm(!showForm)
          }}
        >
          {t('capsrc.add')}
        </Button>
      </div>

      {duplicates.length > 0 && (
        <Callout tone="warning">{t('capsrc.dupes', { n: dupeIds.size })}</Callout>
      )}

      {showForm && (
        <form
          className={`space-y-3 p-4 ${GLASS}`}
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t('capsrc.kind')}
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value as SourceKind })}
            >
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {kindLabel(k)}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('capsrc.fieldTitle')}
              dir="auto"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <TextField
              label={t('capsrc.year')}
              dir="ltr"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
            />
            <TextField
              label={t('capsrc.url')}
              dir="ltr"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
            <TextField
              label={t('capsrc.publisher')}
              dir="auto"
              value={form.publisher}
              onChange={(e) => setForm({ ...form, publisher: e.target.value })}
            />
            <TextField
              label={t('capsrc.container')}
              dir="auto"
              value={form.container}
              onChange={(e) => setForm({ ...form, container: e.target.value })}
            />
            <TextField
              label={t('capsrc.doi')}
              dir="ltr"
              value={form.doi}
              onChange={(e) => setForm({ ...form, doi: e.target.value })}
            />
            <TextField
              label={t('capsrc.isbn')}
              dir="ltr"
              value={form.isbn}
              onChange={(e) => setForm({ ...form, isbn: e.target.value })}
            />
            <TextField
              label={t('capsrc.pages')}
              dir="ltr"
              value={form.pages}
              onChange={(e) => setForm({ ...form, pages: e.target.value })}
            />
          </div>
          <TextArea
            label={t('capsrc.authors')}
            dir="auto"
            rows={2}
            value={form.authors}
            onChange={(e) => setForm({ ...form, authors: e.target.value })}
          />
          <div className="flex gap-2">
            <Button type="submit">{t('capsrc.save')}</Button>
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setShowForm(false)
                setEditing(null)
              }}
            >
              {t('capsrc.cancel')}
            </Button>
          </div>
        </form>
      )}

      <StaleDataNotice state={sourcesRead} />
      {sourcesRead.status === 'loading' ? (
        <p role="status" className="text-sm text-tertiary">
          {t('capsrc.loading')}
        </p>
      ) : sourcesRead.status === 'failed' ? (
        <Callout tone="danger">
          <span>{t('capsrc.loadError')}</span>{' '}
          <Button variant="ghost" type="button" onClick={() => sourcesRead.reload()}>
            {t('capsrc.retry')}
          </Button>
        </Callout>
      ) : sources.length === 0 && q.trim() ? (
        <EmptyState title={t('capsrc.noMatch', { q: q.trim() })}>
          <Button variant="ghost" type="button" onClick={() => setQ('')}>
            {t('capsrc.clearSearch')}
          </Button>
        </EmptyState>
      ) : sources.length === 0 ? (
        <EmptyState title={t('capsrc.empty')} />
      ) : (
        <ul data-testid="sources-list" className="m-0 list-none space-y-2 p-0">
          {sources.map((s) => (
            <li key={s.id} className={`space-y-1 p-3 ${GLASS}`}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium" dir="auto">
                    {s.title}
                    {s.year ? t('capsrc.yearSuffix', { year: s.year }) : ''}
                  </p>
                  <p className="text-xs text-tertiary" dir="auto">
                    {kindLabel(s.kind)}
                    {s.authors.length > 0 ? ` · ${s.authors.join(', ')}` : ''}
                    {s.publisher ? ` · ${s.publisher}` : ''}
                    {s.doi ? ` · doi:${s.doi}` : ''}
                    {s.isbn ? ` · isbn:${s.isbn}` : ''}
                    {s.captureIds.length > 0
                      ? ` · ${t('capsrc.captureCount', { n: s.captureIds.length })}`
                      : ''}
                  </p>
                  {sourceHref(s.url) && (
                    <a
                      href={sourceHref(s.url) ?? undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-xs underline"
                      dir="ltr"
                    >
                      {s.url}
                    </a>
                  )}
                  {dupeIds.has(s.id) && (
                    <p className="text-xs text-status-warning-text">{t('capsrc.dupes', { n: 1 })}</p>
                  )}
                </div>
                <Button variant="ghost" type="button" onClick={() => startEdit(s)}>
                  {t('capsrc.edit')}
                </Button>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setAttachFor(attachFor === s.id ? null : s.id)}
                >
                  {t('capsrc.attach')}
                </Button>
                <Button
                  variant="ghost"
                  className="text-rose-500"
                  type="button"
                  onClick={() => void confirmRemove(s)}
                >
                  {t('capsrc.delete')}
                </Button>
              </div>
              {attachFor === s.id && (
                <div className="flex flex-wrap items-end gap-2">
                  <TextField
                    label={t('capsrc.attachIds')}
                    dir="ltr"
                    value={attachIds}
                    onChange={(e) => setAttachIds(e.target.value)}
                  />
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={!attachIds.trim()}
                    onClick={() => attach.mutate(s.id)}
                  >
                    {t('capsrc.attach')}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <section className={`space-y-2 p-4 ${GLASS}`}>
        <h2 className="text-sm font-medium">{t('capsrc.bibliography')}</h2>
        <div className="flex flex-wrap items-end gap-2">
          <SelectField
            label={t('capsrc.style')}
            value={style}
            onChange={(e) => setStyle(e.target.value as typeof style)}
          >
            {STYLES.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </SelectField>
          <Button variant="ghost" type="button" onClick={() => void loadBibliography()}>
            {t('capsrc.bibliography')}
          </Button>
          {bibliography !== null && (
            <Button variant="ghost" type="button" onClick={() => void copyBibliography()}>
              {t('capsrc.copy')}
            </Button>
          )}
        </div>
        {bibliography !== null && (
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap text-xs" dir="auto">
            {bibliography}
          </pre>
        )}
      </section>
      {confirmDialog}
    </div>
  )
}
