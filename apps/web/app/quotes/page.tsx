'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Pencil, Plus, Quote, Search, Star, Trash2 } from 'lucide-react'
import { QUOTE_TAGS, quoteTagVocabulary } from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, Callout, EmptyState, IconButton, PageHeader, Skeleton, useToast } from '@/ui'
import { writeFailureNotice } from '@/lib/write-failure'
import { ClayIn, Stagger, StaggerItem } from '@/lib/motion'
import { ChipPicker } from '@/components/ui/chip-picker'
import { SectionHeader } from '@/components/ui/section-header'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { useConfirm } from '@/components/ui/use-confirm'

interface QuoteRow {
  id: number
  text: string
  author: string
  context: string | null
  tags: string[]
  favorite: boolean
  isUserAdded: boolean
  hidden?: boolean
  language?: string
}

/** The browser's own calendar day, so the quote of the day follows the user's day (QTS-506). */
function localDayKey(d = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

const EMPTY_EDIT = { text: '', author: '', context: '', tags: '' }
const splitTags = (v: string) =>
  v
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

export default function QuotesPage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const reportWriteFailure = (err: unknown, what: string) => {
    const notice = writeFailureNotice(err, {
      what,
      online: typeof navigator === 'undefined' ? true : navigator.onLine,
    })
    toast({ title: notice.title, description: notice.description, tone: notice.tone })
  }
  const [tag, setTag] = useState<string | 'all'>('all')
  const [search, setSearch] = useState('')
  const [showFavorites, setShowFavorites] = useState(false)
  const [form, setForm] = useState({ text: '', author: '', context: '', tags: '' })

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editForm, setEditForm] = useState(EMPTY_EDIT)
  const [focusId, setFocusId] = useState<number | null>(null)
  const { ask, confirmDialog } = useConfirm()
  const today = localDayKey()

  // Global search opens /quotes?id=<n>; find that card and highlight it (QTS-602).
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('id')
    const n = raw ? Number(raw) : NaN
    if (Number.isInteger(n) && n > 0) setFocusId(n)
  }, [])

  const daily = useQuery({
    queryKey: ['quotes', 'daily', today],
    queryFn: () =>
      apiGet<{ quote: QuoteRow | null; date: string; filtered?: boolean }>(
        `/api/quotes?mode=daily&date=${today}`,
      ),
  })
  const all = useQuery({
    queryKey: ['quotes', 'all'],
    queryFn: () => apiGet<{ quotes: QuoteRow[] }>('/api/quotes?mode=all'),
  })

  const addQuote = useMutation({
    mutationFn: () =>
      apiSend('/api/quotes', 'POST', {
        ...form,
        tags: splitTags(form.tags),
      }),
    onSuccess: () => {
      setForm({ text: '', author: '', context: '', tags: '' })
      void qc.invalidateQueries({ queryKey: ['quotes'] })
    },
    onError: (err) => {
      // The form keeps its text: a quote that did not save must not be cleared away.
      const notice = writeFailureNotice(err, {
        what: 'your quote',
        online: typeof navigator === 'undefined' ? true : navigator.onLine,
      })
      toast({ title: notice.title, description: notice.description, tone: notice.tone })
    },
  })

  const toggleFavorite = useMutation({
    mutationFn: (q: QuoteRow) =>
      apiSend('/api/quotes', 'PATCH', { id: q.id, favorite: !q.favorite }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['quotes'] }),
    onError: (err) => {
      // Refetching alone leaves the star looking flipped; say the change did not land.
      const notice = writeFailureNotice(err, {
        what: 'that favourite',
        online: typeof navigator === 'undefined' ? true : navigator.onLine,
      })
      toast({ title: notice.title, description: notice.description, tone: notice.tone })
      void qc.invalidateQueries({ queryKey: ['quotes'] })
    },
  })

  const editQuote = useMutation({
    mutationFn: (id: number) =>
      apiSend(`/api/quotes/${id}`, 'PUT', {
        text: editForm.text,
        author: editForm.author,
        context: editForm.context.trim() || null,
        tags: splitTags(editForm.tags),
      }),
    onSuccess: () => {
      setEditingId(null)
      void qc.invalidateQueries({ queryKey: ['quotes'] })
    },
    onError: (err) => {
      // The editor stays open with the person's text: a failed edit must not close it.
      reportWriteFailure(err, 'your edit')
    },
  })

  const setHidden = useMutation({
    mutationFn: (q: QuoteRow) => apiSend(`/api/quotes/${q.id}`, 'PUT', { hidden: !q.hidden }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['quotes'] }),
    onError: (err) => reportWriteFailure(err, 'that change'),
  })

  const removeQuote = useMutation({
    mutationFn: (q: QuoteRow) => apiSend(`/api/quotes/${q.id}`, 'DELETE'),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['quotes'] }),
    onError: (err) => reportWriteFailure(err, 'that deletion'),
  })

  const startEdit = (q: QuoteRow) => {
    setEditingId(q.id)
    setEditForm({
      text: q.text,
      author: q.author,
      context: q.context ?? '',
      tags: (q.tags ?? []).join(', '),
    })
    editQuote.reset()
  }

  const confirmDelete = async (q: QuoteRow) => {
    const ok = await ask({
      title: 'Delete this quote?',
      description: 'It is removed from the library and from any goal it is pinned to.',
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (ok) removeQuote.mutate(q)
  }

  // Chips: the curated tags first, then any other tag the library carries (QTS-202).
  const tagChips = useMemo(() => quoteTagVocabulary(all.data?.quotes ?? [], QUOTE_TAGS), [all.data])

  useEffect(() => {
    if (focusId === null || !all.data) return
    document.getElementById(`quote-${focusId}`)?.scrollIntoView({ block: 'center' })
  }, [focusId, all.data])

  const filtered = useMemo(() => {
    const rows = all.data?.quotes ?? []
    return rows.filter((q) => {
      if (showFavorites && !q.favorite) return false
      if (tag !== 'all' && !(q.tags ?? []).includes(tag)) return false
      if (search && !`${q.text} ${q.author}`.toLowerCase().includes(search.toLowerCase()))
        return false
      return true
    })
  }, [all.data, tag, search, showFavorites])

  // GSAP reveal (per-page motion mandate): the daily-quote hero's lines rise in
  // on scroll — motionOK-gated; SSR/tests keep the static content.
  const heroRef = useGsapReveal<HTMLDivElement>()

  return (
    <ClayIn as="div" className="space-y-5">
      <PageHeader
        icon={<Quote className="h-6 w-6 text-indigo-400" />}
        title="Quotes"
        subtitle="One a day, with the history of who said it and why it survived."
      />

      {/* daily quote hero */}
      <div ref={heroRef} className="panel border-indigo-500/30 text-center">
        {daily.isLoading ? (
          <Skeleton className="mx-auto h-24 w-full max-w-md" />
        ) : daily.isError ? (
          <Callout tone="danger" title="Couldn't load today's quote">
            {(daily.error as Error | null)?.message ?? 'Please try again in a moment.'}
          </Callout>
        ) : daily.data?.quote ? (
          <>
            <p dir="auto" className="text-lg font-medium leading-relaxed text-strong">
              “{daily.data.quote.text}”
            </p>
            <p dir="auto" className="mt-3 text-sm text-indigo-300">
              — {daily.data.quote.author}
            </p>
            {daily.data.quote.context && (
              <p dir="auto" className="mt-1 text-xs text-tertiary">
                {daily.data.quote.context}
              </p>
            )}
            <p className="mt-2 text-xs uppercase tracking-widest text-faint">
              quote of the day · {daily.data.date} · stable all day
            </p>
          </>
        ) : (
          <p className="text-sm text-tertiary">
            No quotes yet — run <code>npm run db:seed</code> or add one below.
          </p>
        )}
      </div>

      {/* add quote */}
      <div className="panel space-y-2">
        <SectionHeader icon={Plus} title="Add your own" />
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className="input sm:col-span-2"
            dir="auto"
            placeholder="The quote"
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
          />
          <input
            className="input"
            dir="auto"
            placeholder="Author"
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
          />
          <input
            className="input"
            dir="auto"
            maxLength={280}
            placeholder="Context (where/when/why)"
            value={form.context}
            onChange={(e) => setForm({ ...form, context: e.target.value })}
          />
          <input
            className="input sm:col-span-2"
            dir="auto"
            placeholder="Tags (comma-separated: focus, discipline…)"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
          />
        </div>
        {addQuote.isError && (
          <Callout tone="danger" title="Couldn't save the quote">
            {(addQuote.error as Error | null)?.message ?? 'Please try again.'}
          </Callout>
        )}
        <Button
          variant="primary"
          onClick={() => addQuote.mutate()}
          disabled={
            addQuote.isPending || form.text.trim().length < 3 || form.author.trim().length < 2
          }
        >
          Save quote
        </Button>
      </div>

      {/* filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-tertiary" />
          <input
            className="input w-56 pl-8"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          type="button"
          aria-pressed={showFavorites}
          className={`ml-auto inline-flex min-h-11 items-center rounded-full px-3 text-xs font-medium transition-colors [@media(pointer:coarse)]:min-h-11 ${
            showFavorites
              ? 'bg-amber-500/20 text-status-warning-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:text-body'
          }`}
          onClick={() => setShowFavorites((v) => !v)}
        >
          <Star className="mr-1 inline h-3.5 w-3.5" /> favorites
        </button>
      </div>
      <ChipPicker
        label="Filter quotes by tag"
        items={[{ value: 'all', label: 'All' }, ...tagChips.map((t) => ({ value: t, label: t }))]}
        value={tag}
        onChange={setTag}
      />

      {toggleFavorite.isError && (
        <Callout tone="danger" title="Couldn't update the favourite">
          {(toggleFavorite.error as Error | null)?.message ?? 'Please try again.'}
        </Callout>
      )}

      {(setHidden.isError || removeQuote.isError) && (
        <Callout tone="danger" title="Couldn't change the quote">
          {((setHidden.error ?? removeQuote.error) as Error | null)?.message ?? 'Please try again.'}
        </Callout>
      )}

      {/* library grid */}
      {all.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : all.isError ? (
        <Callout tone="danger" title="Couldn't load your quote library">
          {(all.error as Error | null)?.message ?? 'Please try again in a moment.'}
        </Callout>
      ) : (
        <Stagger className="grid gap-3 sm:grid-cols-2">
          {filtered.map((q) => (
            <StaggerItem
              key={q.id}
              className={`panel flex flex-col justify-between gap-2 ${
                q.hidden ? 'opacity-60' : ''
              } ${focusId === q.id ? 'ring-2 ring-(--ac-strong)' : ''}`}
            >
              <span id={`quote-${q.id}`} />
              {editingId === q.id ? (
                <div className="space-y-2">
                  <input
                    className="input w-full"
                    dir="auto"
                    aria-label="Quote text"
                    value={editForm.text}
                    onChange={(e) => setEditForm({ ...editForm, text: e.target.value })}
                  />
                  <input
                    className="input w-full"
                    dir="auto"
                    aria-label="Author"
                    value={editForm.author}
                    onChange={(e) => setEditForm({ ...editForm, author: e.target.value })}
                  />
                  <input
                    className="input w-full"
                    dir="auto"
                    maxLength={280}
                    aria-label="Context"
                    value={editForm.context}
                    onChange={(e) => setEditForm({ ...editForm, context: e.target.value })}
                  />
                  <input
                    className="input w-full"
                    dir="auto"
                    aria-label="Tags, comma-separated"
                    value={editForm.tags}
                    onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                  />
                  {editQuote.isError && (
                    <Callout tone="danger" title="Couldn't save the changes">
                      {(editQuote.error as Error | null)?.message ?? 'Please try again.'}
                    </Callout>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      onClick={() => editQuote.mutate(q.id)}
                      disabled={
                        editQuote.isPending ||
                        editForm.text.trim().length < 3 ||
                        editForm.author.trim().length < 2
                      }
                    >
                      Save
                    </Button>
                    <Button variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p dir="auto" className="text-sm leading-relaxed text-body">
                    “{q.text}”
                  </p>
                  <div>
                    <p dir="auto" className="text-xs text-indigo-300">
                      — {q.author}
                      {q.isUserAdded ? ' (yours)' : ''}
                      {q.hidden ? ' · hidden from the daily pick' : ''}
                    </p>
                    {q.context && (
                      <p dir="auto" className="text-xs text-tertiary">
                        {q.context}
                      </p>
                    )}
                    <div className="mt-1 flex items-center justify-between">
                      <div className="flex flex-wrap gap-1">
                        {(q.tags ?? []).map((t) => (
                          <span
                            key={t}
                            className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs text-secondary dark:bg-(--hub-panel-2) dark:text-faint"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center">
                        {q.isUserAdded && (
                          <IconButton label="Edit quote" onClick={() => startEdit(q)}>
                            <Pencil className="h-4 w-4 text-faint" />
                          </IconButton>
                        )}
                        <IconButton
                          label={q.hidden ? 'Show in the daily pick' : 'Hide from the daily pick'}
                          onClick={() => setHidden.mutate(q)}
                        >
                          {q.hidden ? (
                            <Eye className="h-4 w-4 text-faint" />
                          ) : (
                            <EyeOff className="h-4 w-4 text-faint" />
                          )}
                        </IconButton>
                        {q.isUserAdded && (
                          <IconButton label="Delete quote" onClick={() => void confirmDelete(q)}>
                            <Trash2 className="h-4 w-4 text-faint" />
                          </IconButton>
                        )}
                        <IconButton label="favorite" onClick={() => toggleFavorite.mutate(q)}>
                          <Star
                            className={`h-4 w-4 ${q.favorite ? 'fill-amber-400 text-status-warning-text' : 'text-faint'}`}
                          />
                        </IconButton>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </StaggerItem>
          ))}
          {all.data && filtered.length === 0 && (
            <div className="sm:col-span-2">
              <EmptyState icon={<Quote className="h-6 w-6" aria-hidden />} title="Nothing matches">
                No quotes match the current filters — clear the search, tag or favorites toggle.
              </EmptyState>
            </div>
          )}
        </Stagger>
      )}
      {confirmDialog}
    </ClayIn>
  )
}
