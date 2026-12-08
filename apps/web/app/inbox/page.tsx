'use client'

/**
 * /inbox — triage the quick captures that arrive from the HUD, the extension and the CLI (ITG-001 to
 * ITG-005). Each capture can be accepted into a note or a card (the deck is always chosen here, there is
 * no default), deferred up to 30 days, or discarded. A discard can be undone right away, and stays
 * restorable from the Discarded tab.
 */
import { classifyError } from '@learning-hub/core/errors'
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Inbox as InboxIcon } from 'lucide-react'
import { matchesCaptureItem, type ParsedQuery } from '@learning-hub/core/capture/filter-syntax'
import type { CaptureUndoAction } from '@learning-hub/core/capture/inbox-undo'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import {
  Button,
  Callout,
  PageHeader,
  SelectField,
  Skeleton,
  TextArea,
  TextField,
  useToast,
} from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { LoadFailure } from '@/ui/LoadFailure'
import { reportWriteFailure } from '@/lib/write-failure'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { InboxEmpty } from '@/components/capture/InboxEmpty'
import { SnapshotRetentionPanel } from '@/components/conversion/SnapshotRetentionPanel'
import {
  ConversionBadge,
  ConversionReport,
  type ItemConversion,
} from '@/components/capture/ConversionReport'
import { ProvenanceRow } from '@/components/capture/ProvenanceRow'
import { PrivateBadge } from '@/components/capture/PrivateBadge'
import { QuickCapturePanel, captureEntryFromUrl } from '@/components/capture/QuickCapturePanel'
import { InboxFilterBar } from '@/components/capture/inbox/InboxFilterBar'
import { TriageKeys } from '@/components/capture/inbox/TriageKeys'
import { UndoBar } from '@/components/capture/inbox/UndoBar'
import { CaptureAttachments } from '@/components/capture/inbox/CaptureAttachments'
import { captureMode, type CaptureEntry } from '@learning-hub/core/capture/lock-capture'
import { inboxEmptyState, type InboxCounts } from '@learning-hub/core/capture/inbox-empty'
import { bulkSummary } from '@learning-hub/core/capture/bulk'
import { aliasDeckFor } from '@/lib/alias-deck'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import { writeFailureText } from '@/lib/write-failure'

type State = 'new' | 'deferred' | 'accepted' | 'discarded'

interface Item {
  id: number
  text: string
  sourceUrl: string | null
  sourceTitle: string | null
  tags: string[]
  folder?: string | null
  createdAt: string
  state: State
  deferredUntil: string | null
  acceptedRef: string | null
  /** CNV-001: what the page lost when it became this item's text, null for a capture typed by hand. */
  conversion: ItemConversion | null
  /** CAP-27: clipped from a private window; shown with a badge and kept out of exports by default. */
  privateContext?: boolean
  provenance?: {
    surface: string
    sourceApp: string | null
    senderAddress: string | null
    capturedAt: string
  } | null
}

interface DeckOption {
  id: number
  name: string
}

/** The caller's local calendar date, so a deferral returns on the user's day and not on the UTC day. */
/** The reader's own IANA zone, so a count of what was cleared today is about their day. */
function readerZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

function localDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function CaptureRow({
  item,
  decks,
  decksError = null,
  onRetryDecks,
  onChanged,
  onDiscarded,
  selectable = false,
  selected = false,
  onToggle,
}: {
  item: Item
  decks: DeckOption[]
  /** Set when the decks read failed: an empty list then means "did not load", not "no decks" (#2396). */
  decksError?: unknown
  onRetryDecks?: () => void
  onChanged: () => void
  onDiscarded: (id: number) => void
  /** True on the tabs where a batch makes sense: New and Deferred (ITG-006). */
  selectable?: boolean
  selected?: boolean
  onToggle?: (id: number, next: boolean) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { toast } = useToast()
  const [mode, setMode] = useState<'none' | 'card' | 'defer'>('none')
  const [deckId, setDeckId] = useState('')
  const aliasDeck = aliasDeckFor(item, decks)
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [date, setDate] = useState(localDate(1))
  const [error, setError] = useState<string | null>(null)

  const run = useMutation({
    mutationFn: async (action: {
      kind: 'accept' | 'defer' | 'discard' | 'restore'
      body: Record<string, unknown>
    }) => {
      // One literal path per action: the route-safety scan resolves each call against the registered routes.
      const body = { today: localDate(), ...action.body }
      switch (action.kind) {
        case 'accept':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/accept`, 'POST', body)
        case 'defer':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/defer`, 'POST', body)
        case 'discard':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/discard`, 'POST', body)
        case 'restore':
          return apiSend<{ item: Item }>(`/api/capture/items/${item.id}/restore`, 'POST', body)
      }
    },
    onSuccess: (_r, action) => {
      setError(null)
      setMode('none')
      if (action.kind === 'discard') onDiscarded(item.id)
      else if (action.kind === 'accept')
        toast({ title: t('s6m.inbox.toastAccepted'), tone: 'success' })
      else if (action.kind === 'defer')
        toast({ title: t('s6m.inbox.toastDeferred'), tone: 'success' })
      onChanged()
    },
    onError: (e) => setError(writeFailureText(e, 'failure.what.capture')),
  })

  const open = item.state === 'new' || item.state === 'deferred'

  return (
    <li className="card space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-700">
      <div className="flex items-start gap-2">
        {selectable && (
          <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={selected}
              onChange={(e) => onToggle?.(item.id, e.target.checked)}
              aria-label={t('s6m.inbox.selectCapture', { text: item.text.slice(0, 60) })}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-neutral-400"
            />
          </label>
        )}
        {/* The badge sits with the title it describes, wrapping under it when the line is full. */}
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-1">
          <p dir="auto" className="min-w-0 whitespace-pre-wrap break-words text-sm">
            {item.text}
          </p>
          <ConversionBadge conversion={item.conversion} />
          <PrivateBadge privateContext={item.privateContext} />
        </div>
      </div>
      <p className="text-xs text-tertiary">
        {item.sourceTitle ?? item.sourceUrl ?? t('s6m.inbox.quickCapture')}
        {item.deferredUntil ? ` · ${t('s6m.inbox.backOn', { date: item.deferredUntil })}` : ''}
        {item.acceptedRef ? ` · ${item.acceptedRef.replace(':', ' #')}` : ''}
      </p>
      <ProvenanceRow provenance={item.provenance} />
      <CaptureAttachments captureId={item.id} />
      <ConversionReport id={item.id} conversion={item.conversion} />
      {error && <Callout tone="warning">{error}</Callout>}
      {open && mode === 'none' && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            loading={run.isPending}
            onClick={() => run.mutate({ kind: 'accept', body: { destination: 'note' } })}
          >
            {t('s6m.inbox.acceptNote')}
          </Button>
          <Button variant="secondary" onClick={() => setMode('card')}>
            {t('s6m.inbox.acceptCard')}
          </Button>
          <Button variant="ghost" onClick={() => setMode('defer')}>
            {t('s6m.inbox.defer')}
          </Button>
          <Button variant="ghost" onClick={() => run.mutate({ kind: 'discard', body: {} })}>
            {t('s6m.inbox.discard')}
          </Button>
        </div>
      )}
      {open && mode === 'card' && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            const chosen = deckId !== '' ? deckId : aliasDeck !== null ? String(aliasDeck.id) : ''
            if (!chosen) return setError(t('s6m.inbox.chooseDeckFirst'))
            run.mutate({
              kind: 'accept',
              body: { destination: 'card', deckId: Number(chosen), front, back },
            })
          }}
        >
          {decksError !== null && (
            <LocalizedLoadFailure
              error={decksError}
              what={t('failure.what.deckList')}
              onRetry={onRetryDecks}
            />
          )}
          <SelectField
            label={t('s6m.inbox.deck')}
            value={deckId === '' && aliasDeck !== null ? String(aliasDeck.id) : deckId}
            onChange={(e) => setDeckId(e.target.value)}
          >
            <option value="">{t('s6m.inbox.chooseDeck')}</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </SelectField>
          <TextArea
            label={t('s6m.inbox.front')}
            value={front}
            onChange={(e) => setFront(e.target.value)}
          />
          <TextArea
            label={t('s6m.inbox.back')}
            value={back}
            onChange={(e) => setBack(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={run.isPending}>
              {t('s6m.inbox.createCard')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setMode('none')}>
              {t('s6m.inbox.cancel')}
            </Button>
          </div>
        </form>
      )}
      {open && mode === 'defer' && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            run.mutate({ kind: 'defer', body: { date } })
          }}
        >
          <TextField
            type="date"
            label={t('s6m.inbox.bringBackOn')}
            hint={t('s6m.inbox.bringBackHint', { days: 30 })}
            min={localDate(1)}
            max={localDate(30)}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={run.isPending}>
              {t('s6m.inbox.defer')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setMode('none')}>
              {t('s6m.inbox.cancel')}
            </Button>
          </div>
        </form>
      )}
      {item.state === 'discarded' && (
        <Button
          variant="secondary"
          loading={run.isPending}
          onClick={() => run.mutate({ kind: 'restore', body: {} })}
        >
          {t('s6m.inbox.restore')}
        </Button>
      )}
    </li>
  )
}

export default function InboxPage() {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [tab, setTab] = useState<State>('new')
  // The entry point this page was opened from (QCP-007): a lock screen action or a widget opens the
  // same box, and neither may show what is already captured.
  const [entry, setEntry] = useState<CaptureEntry>('app')
  useEffect(() => setEntry(captureEntryFromUrl(window.location.search)), [])
  const showsExisting = captureMode(entry, true).showsExistingContent
  /** The destructive action waiting to be undone (QCP-012); the bar decides what undo can do. */
  const [undoAction, setUndoAction] = useState<CaptureUndoAction | null>(null)
  /** The parsed filter (QRY-002); null when the bar is empty. */
  const [filter, setFilter] = useState<ParsedQuery | null>(null)
  /** Ids picked for a batch (ITG-006); cleared whenever the tab changes or a batch runs. */
  const [selected, setSelected] = useState<Set<number>>(() => new Set())
  const { toast } = useToast()

  const items = useQuery<{ items: Item[]; counts?: InboxCounts }>({
    queryKey: ['capture-items', tab],
    queryFn: () =>
      apiGet<{ items: Item[]; counts?: InboxCounts }>(
        `/api/capture/items?state=${tab}&today=${localDate()}&tz=${encodeURIComponent(readerZone())}`,
      ),
  })
  // ITG-007 rule 2: the empty state names the next deferred item and its day, so the deferred list is
  // read even when another tab is showing.
  const deferredQ = useQuery<{ items: Item[] }>({
    queryKey: ['capture-inbox-deferred-next'],
    queryFn: () =>
      apiGet<{ items: Item[] }>(
        `/api/capture/items?state=deferred&today=${localDate()}&tz=${encodeURIComponent(readerZone())}`,
      ),
  })
  // ITG-007 rule 2's answer, worked out once per deferred payload: the sort used to run on every
  // render - every filter keystroke, every selection, every poll of the items query - to read one row.
  const nextDeferred = useMemo(() => {
    const rows = [...(deferredQ.data?.items ?? [])].sort((a, b) =>
      (a.deferredUntil ?? '').localeCompare(b.deferredUntil ?? ''),
    )
    const next = rows[0]
    return next ? { title: next.text, date: next.deferredUntil ?? '' } : null
  }, [deferredQ.data?.items])

  const decks = useQuery<{ decks: DeckOption[] }>({
    queryKey: ['decks'],
    queryFn: () => apiGet<{ decks: DeckOption[] }>('/api/decks'),
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['capture-items'] })
  // The filter narrows what the tab already holds (QRY-002); it never asks the server for less.
  // Both inputs are stable between renders unless the query returned or the bar changed.
  const rows = useMemo(
    () =>
      (items.data?.items ?? []).filter(
        (item) => filter === null || matchesCaptureItem(item, filter),
      ),
    [items.data?.items, filter],
  )
  const filterActive =
    filter !== null &&
    (filter.terms.length > 0 || filter.phrases.length > 0 || filter.filters.length > 0)

  const bulk = useMutation({
    mutationFn: (vars: { action: 'discard' | 'defer'; date?: string }) =>
      apiSend<{
        action: 'discard' | 'defer'
        applied: number[]
        failed: { id: number; error: string }[]
      }>('/api/capture/items/bulk', 'POST', {
        ids: [...selected],
        action: vars.action,
        date: vars.date,
        today: localDate(),
      }),
    onSuccess: (res) => {
      // The count comes from what the server applied, never from what was selected.
      toast({
        title: bulkSummary(res.action, res.applied.length, res.failed.length),
        tone: res.failed.length > 0 ? 'warning' : 'success',
      })
      setSelected(new Set())
      refresh()
    },
    onError: (e: Error) => toast({ title: classifyError(e).recovery, tone: 'danger' }),
  })

  // One item, discarded from the keyboard, through the same route the row's own button uses.
  const discardOne = useMutation({
    mutationFn: (id: number) =>
      apiSend(`/api/capture/items/${id}/discard`, 'POST', { today: localDate() }),
    onSuccess: (_r, id) => {
      setUndoAction({ kind: 'delete', itemId: String(id), at: Date.now() })
      refresh()
    },
    onError: (e: Error) => toast({ title: classifyError(e).recovery, tone: 'danger' }),
  })

  const undo = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.restore'),
    mutationFn: (id: number) =>
      apiSend(`/api/capture/items/${id}/restore`, 'POST', { today: localDate() }),
    onSuccess: () => {
      setUndoAction(null)
      refresh()
    },
  })

  return (
    <MotionSurface id="inbox.page" as="div" className="mx-auto max-w-4xl space-y-5 pb-8">
      <PageHeader
        title={t('s6m.inbox.title')}
        subtitle={t('s6m.inbox.subtitle')}
        icon={<InboxIcon className="h-5 w-5" />}
      />
      <QuickCapturePanel entry={entry} lockScreenSupported onSaved={refresh} />
      {/* SNAP-1: the cleaned source a conversion may keep, its countdown and its delete-now action. */}
      <SnapshotRetentionPanel />
      {!showsExisting ? null : (
        <>
          <Tabs<State>
            label={t('s6m.inbox.stateLabel')}
            value={tab}
            onChange={(next) => {
              setSelected(new Set())
              setTab(next)
            }}
            items={[
              { key: 'new', label: t('s6m.inbox.tabNew') },
              { key: 'deferred', label: t('s6m.inbox.tabDeferred') },
              { key: 'accepted', label: t('s6m.inbox.tabAccepted') },
              { key: 'discarded', label: t('s6m.inbox.tabDiscarded') },
            ]}
          />
          {undoAction !== null && (
            <UndoBar
              action={undoAction}
              onUndo={(id) => undo.mutate(id)}
              onOpenTrash={() => {
                setSelected(new Set())
                setTab('discarded')
              }}
            />
          )}
          <InboxFilterBar onParsed={setFilter} />
          <TriageKeys
            rows={rows.map((row) => ({ id: String(row.id), createdAt: Date.parse(row.createdAt) }))}
            onFocus={(id) => setSelected(new Set([Number(id)]))}
            onDiscard={(id) => discardOne.mutate(Number(id))}
            enabled={tab === 'new'}
          />
          {selected.size > 0 && (
            <Callout tone="neutral">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">{t('s6m.inbox.selected', { count: selected.size })}</span>
                <Button
                  variant="secondary"
                  loading={bulk.isPending}
                  onClick={() => bulk.mutate({ action: 'defer', date: localDate(1) })}
                >
                  {t('s6m.inbox.deferTomorrow')}
                </Button>
                <Button
                  variant="ghost"
                  loading={bulk.isPending}
                  onClick={() => bulk.mutate({ action: 'discard' })}
                >
                  {t('s6m.inbox.discard')}
                </Button>
                <Button variant="ghost" onClick={() => setSelected(new Set())}>
                  {t('s6m.inbox.clear')}
                </Button>
              </div>
            </Callout>
          )}
          {items.isLoading ? (
            <Skeleton className="h-32" />
          ) : items.isError ? (
            // An inbox that failed to load is not an empty inbox.
            <LoadFailure
              error={items.error}
              what="failure.what.inbox"
              onRetry={() => void items.refetch()}
            />
          ) : items.data && rows.length > 0 ? (
            <ul className="space-y-3">
              {rows.map((item) => (
                <CaptureRow
                  key={item.id}
                  item={item}
                  decks={decks.data?.decks ?? []}
                  decksError={decks.isError ? decks.error : null}
                  onRetryDecks={() => void decks.refetch()}
                  onChanged={refresh}
                  onDiscarded={(id) =>
                    setUndoAction({ kind: 'delete', itemId: String(id), at: Date.now() })
                  }
                  selectable={tab === 'new' || tab === 'deferred'}
                  selected={selected.has(item.id)}
                  onToggle={(id, next) =>
                    setSelected((prev) => {
                      const copy = new Set(prev)
                      if (next) copy.add(id)
                      else copy.delete(id)
                      return copy
                    })
                  }
                />
              ))}
            </ul>
          ) : (
            <InboxEmpty
              t={t}
              state={inboxEmptyState({
                loading: false,
                filterActive,
                counts: items.data?.counts ?? {
                  new: 0,
                  accepted: 0,
                  deferred: 0,
                  discarded: 0,
                  clearedToday: 0,
                },
                nextDeferred,
              })}
            />
          )}
        </>
      )}
    </MotionSurface>
  )
}
