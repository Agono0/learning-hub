'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Pencil, Plus, Quote, Search, Star, Trash2 } from 'lucide-react'
import {
  QUOTE_TAGS,
  filterQuotes,
  quoteLanguageOf,
  quoteTagVocabulary,
  type QuoteLanguage,
} from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, EmptyState, IconButton, PageHeader, Skeleton } from '@/ui'
import { reportWriteFailure } from '@/lib/write-failure'
import { ChipPicker, type ChipPickerItem } from '@/components/ui/chip-picker'
import { SectionHeader } from '@/components/ui/section-header'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { useConfirm } from '@/components/ui/use-confirm'
import { ExcerptsPanel } from '@/components/ExcerptsPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface, MotionItem } from '@/motion'
import './quotes-lane-catalogs'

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

type LanguageFilter = 'all' | QuoteLanguage

/** The browser's own calendar day, so the quote of the day follows the user's day (QTS-506). */
function localDayKey(d = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

/** Arabic quotes get the Arabic language tag, so screen readers and fonts treat them as Arabic. */
const langTagOf = (q: { language?: string | null }) =>
  quoteLanguageOf(q) === 'ar' ? 'ar' : undefined

const EMPTY_ADD = { text: '', author: '', context: '', tags: '', language: 'en' }
const splitTags = (v: string) =>
  v
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

export default function QuotesPage() {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale || 'en')
  const [tag, setTag] = useState<string | 'all'>('all')
  const [language, setLanguage] = useState<LanguageFilter>('all')
  const [search, setSearch] = useState('')
  const [showFavorites, setShowFavorites] = useState(false)
  const [form, setForm] = useState(EMPTY_ADD)

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editForm, setEditForm] = useState(EMPTY_ADD)
  const { ask, confirmDialog } = useConfirm()
  const today = localDayKey()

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
        text: form.text,
        author: form.author,
        context: form.context.trim() || undefined,
        tags: splitTags(form.tags),
        language: form.language,
      }),
    onSuccess: () => {
      setForm(EMPTY_ADD)
      void qc.invalidateQueries({ queryKey: ['quotes'] })
    },
    // The form keeps its text: a quote that did not save must not be cleared away.
    onError: (err) => reportWriteFailure(err, 'failure.what.quote'),
  })

  const toggleFavorite = useMutation({
    mutationFn: (q: QuoteRow) =>
      apiSend('/api/quotes', 'PATCH', { id: q.id, favorite: !q.favorite }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['quotes'] }),
    onError: (err) => {
      // Refetching alone leaves the star looking flipped; say the change did not land.
      reportWriteFailure(err, 'failure.what.favourite')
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
        language: editForm.language,
      }),
    onSuccess: () => {
      setEditingId(null)
      void qc.invalidateQueries({ queryKey: ['quotes'] })
    },
    onError: (err) => {
      // The editor stays open with the person's text: a failed edit must not close it.
      reportWriteFailure(err, 'failure.what.edit')
    },
  })

  const setHidden = useMutation({
    mutationFn: (q: QuoteRow) => apiSend(`/api/quotes/${q.id}`, 'PUT', { hidden: !q.hidden }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['quotes'] }),
    onError: (err) => reportWriteFailure(err, 'failure.what.change'),
  })

  const removeQuote = useMutation({
    mutationFn: (q: QuoteRow) => apiSend(`/api/quotes/${q.id}`, 'DELETE'),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['quotes'] }),
    onError: (err) => reportWriteFailure(err, 'failure.what.deletion'),
  })

  const startEdit = (q: QuoteRow) => {
    setEditingId(q.id)
    setEditForm({
      text: q.text,
      author: q.author,
      context: q.context ?? '',
      tags: (q.tags ?? []).join(', '),
      language: quoteLanguageOf(q),
    })
    editQuote.reset()
  }

  const confirmDelete = async (q: QuoteRow) => {
    const ok = await ask({
      title: t('quotes.delete.title'),
      description: t('quotes.delete.description'),
      confirmLabel: t('quotes.delete.confirm'),
      destructive: true,
    })
    if (ok) removeQuote.mutate(q)
  }

  const languageItems: ChipPickerItem<LanguageFilter>[] = [
    { value: 'all', label: t('quotes.lang.all') },
    { value: 'en', label: t('quotes.lang.en') },
    { value: 'ar', label: t('quotes.lang.ar') },
    { value: 'other', label: t('quotes.lang.other') },
  ]

  // Chips: the curated tags first, then any other tag the library carries (QTS-202).
  const tagChips = useMemo(() => quoteTagVocabulary(all.data?.quotes ?? [], QUOTE_TAGS), [all.data])

  const filtered = useMemo(
    () =>
      filterQuotes(all.data?.quotes ?? [], {
        tag,
        search,
        favoritesOnly: showFavorites,
        language,
      }),
    [all.data, tag, search, showFavorites, language],
  )

  // GSAP reveal (per-page motion mandate): the daily-quote hero's lines rise in
  // on scroll — motionOK-gated; SSR/tests keep the static content.
  const heroRef = useGsapReveal<HTMLDivElement>()

  const addDisabled =
    addQuote.isPending || form.text.trim().length < 3 || form.author.trim().length < 2
  const editDisabled =
    editQuote.isPending || editForm.text.trim().length < 3 || editForm.author.trim().length < 2

  return (
    <MotionSurface id="quotes.page" as="div" className="space-y-5">
      <div dir={dir} className="space-y-5">
        <PageHeader
          icon={<Quote className="h-6 w-6 text-indigo-400" />}
          title={t('quotes.title')}
          subtitle={t('quotes.subtitle')}
        />

        {/* daily quote hero */}
        <div ref={heroRef} className="panel border-indigo-500/30 text-center">
          {daily.isLoading ? (
            <Skeleton className="mx-auto h-24 w-full max-w-md" />
          ) : daily.isError ? (
            <Callout tone="danger" title={t('quotes.daily.errorTitle')}>
              {(daily.error as Error | null)?.message ?? t('quotes.error.fallback')}
            </Callout>
          ) : daily.data?.quote ? (
            <>
              <p
                dir="auto"
                lang={langTagOf(daily.data.quote)}
                className="text-lg font-medium leading-relaxed text-strong"
              >
                {t('quotes.card.quote', { text: daily.data.quote.text })}
              </p>
              <p dir="auto" className="mt-3 text-sm text-indigo-300">
                {t('quotes.card.author', { author: daily.data.quote.author })}
              </p>
              {daily.data.quote.context && (
                <p
                  dir="auto"
                  lang={langTagOf(daily.data.quote)}
                  className="mt-1 text-xs text-tertiary"
                >
                  {daily.data.quote.context}
                </p>
              )}
              <p className="mt-2 text-xs uppercase tracking-widest text-faint">
                {t('quotes.daily.caption', { date: daily.data.date })}
              </p>
            </>
          ) : (
            <p className="text-sm text-tertiary">{t('quotes.daily.empty')}</p>
          )}
        </div>

        {/* add quote */}
        <div className="panel space-y-2">
          <SectionHeader icon={Plus} title={t('quotes.add.title')} />
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              className="input sm:col-span-2"
              dir="auto"
              aria-label={t('quotes.add.text')}
              placeholder={t('quotes.add.text')}
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
            />
            <input
              className="input"
              dir="auto"
              aria-label={t('quotes.add.author')}
              placeholder={t('quotes.add.author')}
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
            />
            <select
              className="input"
              aria-label={t('quotes.add.language')}
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            >
              <option value="en">{t('quotes.lang.en')}</option>
              <option value="ar">{t('quotes.lang.ar')}</option>
              <option value="other">{t('quotes.lang.other')}</option>
            </select>
            <input
              className="input"
              dir="auto"
              maxLength={140}
              aria-label={t('quotes.add.context')}
              placeholder={t('quotes.add.context')}
              value={form.context}
              onChange={(e) => setForm({ ...form, context: e.target.value })}
            />
            <input
              className="input sm:col-span-2"
              dir="auto"
              aria-label={t('quotes.add.tags')}
              placeholder={t('quotes.add.tags')}
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>
          {addQuote.isError && (
            <Callout tone="danger" title={t('quotes.add.errorTitle')}>
              {(addQuote.error as Error | null)?.message ?? t('quotes.error.fallback')}
            </Callout>
          )}
          <Button variant="primary" onClick={() => addQuote.mutate()} disabled={addDisabled}>
            {t('quotes.add.save')}
          </Button>
        </div>

        {/* filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-tertiary" />
            <input
              className="input w-56 ps-8"
              aria-label={t('quotes.search.label')}
              placeholder={t('quotes.search.placeholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            type="button"
            aria-pressed={showFavorites}
            className={`ms-auto inline-flex min-h-11 items-center rounded-full px-3 text-xs font-medium transition-colors [@media(pointer:coarse)]:min-h-11 ${
              showFavorites
                ? 'bg-amber-500/20 text-status-warning-text ring-2 ring-(--ac-strong)'
                : 'text-tertiary hover:text-body'
            }`}
            onClick={() => setShowFavorites((v) => !v)}
          >
            <Star className="me-1 inline h-3.5 w-3.5" /> {t('quotes.filter.favorites')}
          </button>
        </div>
        <ChipPicker
          label={t('quotes.filter.tags')}
          items={[
            { value: 'all', label: t('quotes.filter.all') },
            ...tagChips.map((c) => ({ value: c, label: c })),
          ]}
          value={tag}
          onChange={setTag}
        />
        <ChipPicker
          label={t('quotes.filter.languages')}
          items={languageItems}
          value={language}
          onChange={(next) => {
            // The picker reports a plain string; only a value that is one of the chips is a filter.
            const picked = languageItems.find((item) => item.value === next)
            if (picked) setLanguage(picked.value)
          }}
        />

        {toggleFavorite.isError && (
          <Callout tone="danger" title={t('quotes.favorite.errorTitle')}>
            {(toggleFavorite.error as Error | null)?.message ?? t('quotes.error.fallback')}
          </Callout>
        )}

        {(setHidden.isError || removeQuote.isError) && (
          <Callout tone="danger" title={t('quotes.change.errorTitle')}>
            {((setHidden.error ?? removeQuote.error) as Error | null)?.message ??
              t('quotes.error.fallback')}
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
          <Callout tone="danger" title={t('quotes.grid.errorTitle')}>
            {(all.error as Error | null)?.message ?? t('quotes.error.fallback')}
          </Callout>
        ) : (
          <MotionSurface id="quotes.page.list" className="grid gap-3 sm:grid-cols-2">
            {filtered.map((q) => (
              <MotionItem
                key={q.id}
                className={`panel flex flex-col justify-between gap-2 ${
                  q.hidden ? 'opacity-60' : ''
                }`}
              >
                {editingId === q.id ? (
                  <div className="space-y-2">
                    <input
                      className="input w-full"
                      dir="auto"
                      aria-label={t('quotes.edit.text')}
                      value={editForm.text}
                      onChange={(e) => setEditForm({ ...editForm, text: e.target.value })}
                    />
                    <input
                      className="input w-full"
                      dir="auto"
                      aria-label={t('quotes.edit.author')}
                      value={editForm.author}
                      onChange={(e) => setEditForm({ ...editForm, author: e.target.value })}
                    />
                    <select
                      className="input w-full"
                      aria-label={t('quotes.edit.language')}
                      value={editForm.language}
                      onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
                    >
                      <option value="en">{t('quotes.lang.en')}</option>
                      <option value="ar">{t('quotes.lang.ar')}</option>
                      <option value="other">{t('quotes.lang.other')}</option>
                    </select>
                    <input
                      className="input w-full"
                      dir="auto"
                      maxLength={140}
                      aria-label={t('quotes.edit.context')}
                      value={editForm.context}
                      onChange={(e) => setEditForm({ ...editForm, context: e.target.value })}
                    />
                    <input
                      className="input w-full"
                      dir="auto"
                      aria-label={t('quotes.edit.tags')}
                      value={editForm.tags}
                      onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                    />
                    {editQuote.isError && (
                      <Callout tone="danger" title={t('quotes.edit.errorTitle')}>
                        {(editQuote.error as Error | null)?.message ?? t('quotes.error.fallback')}
                      </Callout>
                    )}
                    <div className="flex gap-2">
                      <Button
                        variant="primary"
                        onClick={() => editQuote.mutate(q.id)}
                        disabled={editDisabled}
                      >
                        {t('quotes.edit.save')}
                      </Button>
                      <Button variant="ghost" onClick={() => setEditingId(null)}>
                        {t('quotes.edit.cancel')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p dir="auto" lang={langTagOf(q)} className="text-sm leading-relaxed text-body">
                      {t('quotes.card.quote', { text: q.text })}
                    </p>
                    <div>
                      <p dir="auto" className="text-xs text-indigo-300">
                        {t('quotes.card.author', { author: q.author })}
                        {q.isUserAdded ? ` ${t('quotes.card.yours')}` : ''}
                        {q.hidden ? ` · ${t('quotes.card.hidden')}` : ''}
                      </p>
                      {q.context && (
                        <p dir="auto" lang={langTagOf(q)} className="text-xs text-tertiary">
                          {q.context}
                        </p>
                      )}
                      <div className="mt-1 flex items-center justify-between">
                        <div className="flex flex-wrap gap-1">
                          {(q.tags ?? []).map((tg) => (
                            <span
                              key={tg}
                              className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs text-secondary dark:bg-(--hub-panel-2) dark:text-faint"
                            >
                              {tg}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center">
                          {q.isUserAdded && (
                            <IconButton label={t('quotes.card.edit')} onClick={() => startEdit(q)}>
                              <Pencil className="h-4 w-4 text-faint" />
                            </IconButton>
                          )}
                          <IconButton
                            label={q.hidden ? t('quotes.card.show') : t('quotes.card.hide')}
                            onClick={() => setHidden.mutate(q)}
                          >
                            {q.hidden ? (
                              <Eye className="h-4 w-4 text-faint" />
                            ) : (
                              <EyeOff className="h-4 w-4 text-faint" />
                            )}
                          </IconButton>
                          {q.isUserAdded && (
                            <IconButton
                              label={t('quotes.card.delete')}
                              onClick={() => void confirmDelete(q)}
                            >
                              <Trash2 className="h-4 w-4 text-faint" />
                            </IconButton>
                          )}
                          <IconButton
                            label={t('quotes.favorite.label')}
                            aria-pressed={q.favorite}
                            onClick={() => toggleFavorite.mutate(q)}
                          >
                            <Star
                              className={`h-4 w-4 ${q.favorite ? 'fill-amber-400 text-status-warning-text' : 'text-faint'}`}
                            />
                          </IconButton>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </MotionItem>
            ))}
            {all.data && filtered.length === 0 && (
              <div className="sm:col-span-2">
                <EmptyState
                  icon={<Quote className="h-6 w-6" aria-hidden />}
                  title={t('quotes.empty.title')}
                >
                  {t('quotes.empty.body')}
                </EmptyState>
              </div>
            )}
          </MotionSurface>
        )}
        {confirmDialog}
        <ExcerptsPanel />
      </div>
    </MotionSurface>
  )
}
