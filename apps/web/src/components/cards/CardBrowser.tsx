'use client'
/**
 * The card browser and its bulk actions (spec 10.17 CBR-002, CBR-003).
 *
 * The screen is built around one rule: the number you are shown is the number that will change.
 * Every action opens a preview first, the preview's count comes from the same query the action will
 * run on, and the rows that are already in the target state are named separately instead of being
 * counted as work. After an apply the undo stays on screen until it is used or the server refuses it.
 */
import { nextOffset, previousOffset } from './pager'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Plus } from 'lucide-react'
import {
  CONFIRM_WORDS,
  type BrowserSort,
  type CardBulkAction,
} from '@learning-hub/core/browser/index'
import {
  MAX_SELECTED_ROWS,
  hiddenSelectedCount,
  selectVisibleRows,
  toggleRowSelection,
  type RowSelection,
} from '@/lib/database-selection'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { Button, Callout, PageHeader, SelectField, Sheet, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import './cards-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

/**
 * One cell inside a stacked row on a phone: its own line under the card's front, with its column
 * name above the value so a row never shows a bare "N" or "L" where a word belongs.
 */
const STACK_CELL =
  'max-sm:col-start-2 max-sm:before:block max-sm:before:text-xs max-sm:before:text-neutral-500 max-sm:before:content-[attr(data-label)]'

/**
 * The tick inside a row's checkbox, drawn because the box is `appearance-none`: a native box paints
 * itself in whatever colour scheme the browser was told about, and in dark that fills an unticked
 * box with grey, the same weight as a ticked one.
 */
const TICK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5 6.5 11.5 12.5 5' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")"

/**
 * The first three card names and a mark that there are more, so a confirm on a 390-wide screen says
 * which cards instead of only how many. The count is already in the headline; this line is the part
 * that was missing when the panel covered the rows it was describing.
 */
function nameList(names: string[]): string {
  const shown = names.slice(0, 3).join(' · ')
  return names.length > 3 ? `${shown} …` : shown
}

interface BrowserCard {
  id: number
  deckId: number
  tags: string[]
  suspended: boolean
  buryUntil: string | null
  state: number
  /** Null (or empty) on a card that has never been scheduled, which the table has to survive. */
  due: string | null
  reps: number
  lapses: number
  preview: string
}

interface BrowserPage {
  cards: BrowserCard[]
  total: number
  totalIsFloor: boolean
  pageSize: number
  offset: number
  warnings: string[]
  query: string
  described: string
}

interface DeckSummary {
  id: number
  name: string
}

interface BulkChangeState {
  deckId: number
  tags: string[]
  suspended: boolean
  buryUntil: string | null
}

interface BulkUndo {
  action: CardBulkAction
  at: string
  cards: { id: number; before: BulkChangeState; after: BulkChangeState }[]
}

interface PreviewResponse {
  fingerprint: string
  preview: {
    action: CardBulkAction
    total: number
    willChange: number
    unchanged: number
    skipped: number
    missing: number
    effect: string
    undoable: boolean
    needsTypedConfirm: boolean
    totalIsFloor: boolean
  }
  samples: { id: number; before: BulkChangeState; after: BulkChangeState }[]
}

interface ApplyResponse {
  applied: number
  unchanged: number
  skipped: { id: number; reason: string }[]
  missing: number[]
  undo: BulkUndo | null
  audited: boolean
}

interface UndoResponse {
  ok: boolean
  refused?: 'not-undoable' | 'reviewed-since' | 'nothing-to-undo'
  restored?: number
  skipped?: { id: number; reason: string }[]
}

type ActionDraft =
  | { action: 'suspend' | 'unsuspend' | 'delete' }
  | { action: 'bury'; until: string }
  | { action: 'move-deck'; deckId: number | null }
  | { action: 'add-tags' | 'remove-tags'; tag: string }

const PAGE_SIZE = 50

export function CardBrowser() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const confirmLocale = (locale ?? 'en').startsWith('ar') ? 'ar' : 'en'
  const queryClient = useQueryClient()

  const [deckId, setDeckId] = useState<number | null>(null)
  const [state, setState] = useState<number | null>(null)
  const [suspended, setSuspended] = useState<boolean | null>(null)
  const [tag, setTag] = useState('')
  const [q, setQ] = useState('')
  const [offset, setOffset] = useState(0)
  const [pageSize, setPageSize] = useState(PAGE_SIZE)
  const [selection, setSelection] = useState<RowSelection>({ ids: [], anchor: null })
  const [draft, setDraft] = useState<ActionDraft | null>(null)
  const [typed, setTyped] = useState('')
  const [fingerprint, setFingerprint] = useState<string | null>(null)
  // The server already parses `sort` and `dir` against a fixed allowlist and orders the candidates
  // there; this page simply never asked. Defaults match the server's: newest first.
  const [sort, setSort] = useState<BrowserSort>('created')
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')
  const [undo, setUndo] = useState<BulkUndo | null>(null)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null)
  // The pinned bar shows Suspend, Delete and one disclosure; the other five actions are behind it.
  // Open, it is the bar this page used to show always, at 322px of a 900px viewport.
  const [moreOpen, setMoreOpen] = useState(false)
  const moreId = useId()
  // Adding a card: the sheet's own fields, kept out of the filter state so opening the form never
  // changes what the list is showing.
  const [adding, setAdding] = useState(false)
  const [newDeckId, setNewDeckId] = useState<number | null>(null)
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [addIssues, setAddIssues] = useState<string[]>([])
  const draftRef = useRef<HTMLElement | null>(null)

  // A sorted view is linkable: the order is adopted from the address on arrival and written back
  // when it changes. Nothing else on this page is in the URL yet, so only the order goes in.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const incomingSort = params.get('sort')
    if (incomingSort === 'created' || incomingSort === 'due' || incomingSort === 'text')
      setSort(incomingSort)
    const incomingDir = params.get('dir')
    if (incomingDir === 'asc' || incomingDir === 'desc') setDir(incomingDir)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    // The default order is left out of the address, so an unsorted view keeps a clean URL.
    if (sort === 'created' && dir === 'desc') {
      params.delete('sort')
      params.delete('dir')
    } else {
      params.set('sort', sort)
      params.set('dir', dir)
    }
    const search = params.toString()
    window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname)
  }, [sort, dir])

  const filterParams = useMemo(
    () => ({
      deckId: deckId ?? undefined,
      state: state ?? undefined,
      suspended: suspended === null ? undefined : suspended ? 'true' : 'false',
      tags: tag.trim() || undefined,
      q: q.trim() || undefined,
      sort,
      dir,
      pageSize,
      offset,
    }),
    [deckId, state, suspended, tag, q, sort, dir, offset, pageSize],
  )

  const decks = useQuery({
    queryKey: ['decks'],
    queryFn: () => apiGet<{ decks: DeckSummary[] }>('/api/decks'),
  })

  /**
   * A deck list that did not load is not "no decks". The sheet says so for itself; the deck filter
   * and the Move picker are drawn from the same read and had only `?? []` between them and an empty
   * control, so a person whose read failed was shown a Move picker with nothing to move to and
   * nothing on screen saying why. One notice says it, and both controls wait for an answer instead
   * of drawing an empty list as the list.
   */
  const decksFailed = !decks.data && decks.isError

  const hasFilter =
    deckId !== null || state !== null || suspended !== null || tag.trim() !== '' || q.trim() !== ''

  const page = useQuery({
    queryKey: ['cards-browser', filterParams],
    queryFn: () => apiGet<BrowserPage>('/api/cards/browser', filterParams),
    enabled: hasFilter,
  })

  /** The query the actions run on: the filter as the server parses it, without paging. */
  const actionQuery = useMemo(
    () => ({
      deckId: deckId ?? undefined,
      state: state ?? undefined,
      suspended: suspended === null ? undefined : suspended,
      tags: tag.trim()
        ? tag
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : undefined,
      q: q.trim() || undefined,
    }),
    [deckId, state, suspended, tag, q],
  )

  const rows = page.data?.cards ?? []
  const visible = rows.map((row) => String(row.id))
  // The server clamps a page size it will not serve and echoes the one it used, so paging follows
  // the page that actually came back rather than the number the reader typed (#2796).
  const servedPageSize = page.data?.pageSize ?? pageSize
  // A floor total is a lower bound, so the end is only known when the answer is exact, or when a
  // page came back short.
  const hasNextPage = page.data
    ? page.data.totalIsFloor
      ? rows.length >= servedPageSize
      : page.data.total > nextOffset(offset, servedPageSize)
    : false
  /** Selected cards that are not on this page, so a selection is never silently bigger than it looks. */
  const hiddenSelected = hiddenSelectedCount(selection.ids, visible)
  // The confirm said "1 card" and named nothing, so at 390 a person tapping Suspend could not tell
  // which card it was about. These are the selected rows on this page, by the text the list shows.
  const selectedNames = rows
    .filter((row) => selection.ids.includes(String(row.id)))
    .map((row) => row.preview || `#${row.id}`)
  const canCreate = newDeckId !== null && front.trim() !== '' && back.trim() !== ''

  const preview = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.cardChange'),
    mutationFn: (action: ActionDraft) =>
      apiSend<PreviewResponse>('/api/cards/bulk', 'POST', {
        mode: 'preview',
        query: actionQuery,
        ids: selection.ids.length ? selection.ids.map(Number) : undefined,
        action: requestOf(action),
      }),
  })

  const apply = useMutation({
    mutationFn: (action: ActionDraft) =>
      apiSend<ApplyResponse>('/api/cards/bulk', 'POST', {
        mode: 'apply',
        query: actionQuery,
        ids: selection.ids.length ? selection.ids.map(Number) : undefined,
        action: requestOf(action),
        confirm: typed,
        locale: confirmLocale,
        expect: fingerprint ?? undefined,
      }),
    onSuccess: (result) => {
      setDraft(null)
      setTyped('')
      setUndo(result.undo)
      setNotice({ tone: 'ok', text: t('cards.browser.applied', { n: result.applied }) })
      setSelection({ ids: [], anchor: null })
      setMoreOpen(false)
      void queryClient.invalidateQueries({ queryKey: ['cards-browser'] })
    },
    onError: () => setNotice({ tone: 'warn', text: t('cards.browser.actionFailed') }),
  })

  const undoMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.cardChange'),
    mutationFn: (record: BulkUndo) =>
      apiSend<UndoResponse>('/api/cards/bulk', 'POST', { mode: 'undo', undo: record }),
    onSuccess: (result) => {
      if (result.refused) {
        setNotice({
          tone: 'warn',
          text: t(`cards.browser.undo.refused.${result.refused}`),
        })
        setUndo(null)
        return
      }
      const skipped = result.skipped?.length ?? 0
      setNotice({
        tone: skipped ? 'warn' : 'ok',
        text: skipped
          ? t('cards.browser.undo.skipped', { n: skipped })
          : t('cards.browser.undone', { n: result.restored ?? 0 }),
      })
      setUndo(null)
      void queryClient.invalidateQueries({ queryKey: ['cards-browser'] })
    },
  })

  /**
   * Adding a card from this page. The browser is where a person already is when they notice a card is
   * missing, so the create path lives here instead of sending them to /decks: the sheet asks for the
   * deck, the front and the back, which is the smallest card the app can store (a `basic` card), and
   * the list then shows the deck it landed in rather than leaving the person to go and look for it.
   */
  const create = useMutation({
    mutationFn: () =>
      apiSend<{ ok: boolean; card: { id: number; deckId: number } }>('/api/cards', 'POST', {
        deckId: newDeckId,
        type: 'basic',
        content: { basic: { front: front.trim(), back: back.trim() } },
        tags: [],
      }),
    onSuccess: (result) => {
      setAdding(false)
      setFront('')
      setBack('')
      setAddIssues([])
      setNotice({ tone: 'ok', text: t('cards.browser.addCard.added') })
      setOffset(0)
      setDeckId(result.card.deckId)
      void queryClient.invalidateQueries({ queryKey: ['cards-browser'] })
      void queryClient.invalidateQueries({ queryKey: ['decks'] })
    },
    onError: (err) => setAddIssues([writeFailureText(err, 'failure.what.card')]),
  })

  /** The seven bulk actions in one place: the bar runs them on the selection, the row on the filter. */
  function bulkActions(disabled: boolean) {
    return (
      // A fieldset disables every control inside it, including the three pickers that take no
      // `disabled` prop of their own; passing the flag to the three plain buttons left Bury, Move and
      // the two tag pickers looking live with nothing to act on.
      <fieldset
        disabled={disabled}
        className={`m-0 flex flex-wrap items-center gap-2 border-0 p-0 ${disabled ? 'opacity-50' : ''}`}
      >
        <button className="btn" disabled={disabled} onClick={() => choose({ action: 'suspend' })}>
          {t('cards.browser.action.suspend')}
        </button>
        <button className="btn" disabled={disabled} onClick={() => choose({ action: 'unsuspend' })}>
          {t('cards.browser.action.unsuspend')}
        </button>
        <BuryControl
          label={t('cards.browser.action.bury')}
          onPick={(until) => choose({ action: 'bury', until })}
        />
        <MoveControl
          label={t('cards.browser.action.move-deck')}
          decks={decks.data?.decks ?? []}
          disabled={decksFailed}
          onPick={(target) => choose({ action: 'move-deck', deckId: target })}
        />
        <TagControl
          label={t('cards.browser.action.add-tags')}
          onPick={(value) => choose({ action: 'add-tags', tag: value })}
        />
        <TagControl
          label={t('cards.browser.action.remove-tags')}
          onPick={(value) => choose({ action: 'remove-tags', tag: value })}
        />
        <button className="btn" disabled={disabled} onClick={() => choose({ action: 'delete' })}>
          {t('cards.browser.action.delete')}
        </button>
      </fieldset>
    )
  }

  /**
   * The pinned bar's own controls, on a selection. Suspend and Delete are the two a person reaches
   * for; Unsuspend, Bury, Move, Add tag and Remove tag are behind one disclosure. All seven actions
   * and three pickers were always open, which made the bar 322px tall at 390 - a third of the
   * viewport - and it covered the rows it was acting on. The actions are the same and each still
   * opens its own count-first preview; the disclosure only decides what is on screen.
   */
  function selectionActions() {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" onClick={() => choose({ action: 'suspend' })}>
            {t('cards.browser.action.suspend')}
          </button>
          {/* Suspend is reversible and Delete is not (bulk/route.ts:12, rule 7: the review history
              leaves with the cards), so they cannot be two identical filled pills a thumb apart.
              DESIGN.md §6 "danger" is unfilled on purpose: shape and the danger token carry the
              signal, and the one filled button on the screen stays the reversible one. */}
          <button className="btn btn-danger" onClick={() => choose({ action: 'delete' })}>
            {t('cards.browser.action.delete')}
          </button>
          <button
            className="btn-ghost"
            aria-expanded={moreOpen}
            aria-controls={moreId}
            onClick={() => setMoreOpen((open) => !open)}
          >
            {t('cards.browser.moreActions')}
            <ChevronDown className={`size-4 ${moreOpen ? 'rotate-180' : ''}`} aria-hidden />
          </button>
        </div>
        {moreOpen && (
          <fieldset id={moreId} className="m-0 flex flex-wrap items-center gap-2 border-0 p-0">
            <button className="btn" onClick={() => choose({ action: 'unsuspend' })}>
              {t('cards.browser.action.unsuspend')}
            </button>
            <BuryControl
              label={t('cards.browser.action.bury')}
              onPick={(until) => choose({ action: 'bury', until })}
            />
            <MoveControl
              label={t('cards.browser.action.move-deck')}
              decks={decks.data?.decks ?? []}
              disabled={decksFailed}
              onPick={(target) => choose({ action: 'move-deck', deckId: target })}
            />
            <TagControl
              label={t('cards.browser.action.add-tags')}
              onPick={(value) => choose({ action: 'add-tags', tag: value })}
            />
            <TagControl
              label={t('cards.browser.action.remove-tags')}
              onPick={(value) => choose({ action: 'remove-tags', tag: value })}
            />
          </fieldset>
        )}
      </div>
    )
  }

  /** Select every row on this page. Named for what it does: it is not "all matching". */
  function selectPage() {
    try {
      setSelection(selectVisibleRows(selection, visible, true))
    } catch {
      setNotice({ tone: 'warn', text: t('cards.browser.selectionLimit', { n: MAX_SELECTED_ROWS }) })
    }
  }

  function toggle(id: string, range: boolean) {
    try {
      setSelection((current) => toggleRowSelection(current, id, visible, range))
    } catch {
      // The shared selection model caps a selection at MAX_SELECTED_ROWS; say that, rather than
      // reporting the current count back as if it were the problem.
      setNotice({ tone: 'warn', text: t('cards.browser.selectionLimit', { n: MAX_SELECTED_ROWS }) })
    }
  }

  function choose(action: ActionDraft) {
    // Nothing selected and nothing matched: there is no scope for the action, and previewing it
    // would ask the server to count a query that matches nothing.
    if (selection.ids.length === 0 && (page.data?.total ?? 0) === 0) return
    setFingerprint(null)
    if (action.action === 'bury' && !action.until) return
    if (action.action === 'move-deck' && !action.deckId) return
    if ((action.action === 'add-tags' || action.action === 'remove-tags') && !action.tag.trim())
      return
    setDraft(action)
    setTyped('')
    preview.mutate(action, {
      onSuccess: (data) => setFingerprint(data.fingerprint),
    })
  }

  // The bar sits above the list, so the preview it opens lands below the table: bring it into view
  // rather than leaving the person to find what they just asked for.
  useEffect(() => {
    if (draft) draftRef.current?.scrollIntoView({ block: 'nearest' })
  }, [draft])

  /**
   * The preview panel, rendered in both scopes. The bulk bar shows it in place of the controls when
   * cards are selected; the filter scope renders it under the controls. It used to live inside the
   * bar only, which is gated on a selection, so choosing Delete with nothing selected asked the
   * server what it would destroy and then showed the person nothing: no count, no warning that the
   * delete cannot be undone, no confirm. Same panel, same three lines, both scopes.
   */
  function previewPanel() {
    if (!draft) return null
    return (
      <section ref={draftRef} className="panel space-y-3" aria-live="polite">
        <p>{t('cards.browser.effect.' + draft.action)}</p>
        {preview.isPending ? (
          <Skeleton className="h-10 w-full" />
        ) : preview.isError ? (
          <Callout tone="danger" title={t('cards.browser.actionFailed')} />
        ) : preview.data ? (
          <>
            <p className="text-lg font-medium">
              {preview.data.preview.willChange === 1 && selectedNames.length === 1
                ? t('cards.browser.preview.titleOne', { title: selectedNames[0]! })
                : t('cards.browser.preview.title', {
                    n: preview.data.preview.willChange,
                  })}
            </p>
            {selectedNames.length > 1 && (
              // Two lines, not one clipped one: at 390 a single line showed "Selected: What does the
              // mitochondrio…" on a two-card delete, so the second card's name never appeared on an
              // action that cannot be undone.
              <p className="line-clamp-2" title={selectedNames.join(' · ')}>
                {t('cards.browser.preview.names', { names: nameList(selectedNames) })}
              </p>
            )}
            {preview.data.preview.total !== preview.data.preview.willChange && (
              <p>
                {t('cards.browser.preview.coverage', {
                  changed: preview.data.preview.willChange,
                  total: preview.data.preview.total,
                })}
              </p>
            )}
            {preview.data.preview.unchanged > 0 && (
              <p>
                {t('cards.browser.preview.unchanged', {
                  n: preview.data.preview.unchanged,
                })}
              </p>
            )}
            {preview.data.preview.undoable === false && (
              <p className="text-status-warning-text">{t('cards.browser.preview.notUndoable')}</p>
            )}
            {preview.data.preview.skipped > 0 && (
              <p>
                {t('cards.browser.preview.skipped', {
                  n: preview.data.preview.skipped,
                })}
              </p>
            )}
            {preview.data.preview.missing > 0 && (
              <p>
                {t('cards.browser.preview.missing', {
                  n: preview.data.preview.missing,
                })}
              </p>
            )}
            {preview.data.preview.needsTypedConfirm && (
              <label className="flex flex-col gap-1 text-sm">
                <span>
                  {t('cards.browser.preview.typeWord', {
                    word: CONFIRM_WORDS[confirmLocale],
                  })}
                </span>
                <input
                  className="rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600"
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                />
              </label>
            )}
            <div className="flex gap-2">
              {/* Delete is not undoable (bulk/route.ts:12, rule 7: the review history
                  leaves with the cards), so its Apply carries the danger variant instead
                  of looking exactly like a save. */}
              <Button
                variant={draft.action === 'delete' ? 'danger' : 'primary'}
                disabled={
                  apply.isPending || (preview.data.preview.needsTypedConfirm && typed.trim() === '')
                }
                onClick={() => apply.mutate(draft)}
              >
                {t('cards.browser.preview.confirm')}
              </Button>
              <button className="btn-ghost" onClick={() => setDraft(null)}>
                {t('cards.browser.preview.cancel')}
              </button>
            </div>
          </>
        ) : null}
      </section>
    )
  }

  return (
    // The bottom padding is the fixed bars' room: with a selection the bar is pinned to the bottom of
    // the viewport, and the last row has to stay reachable above it rather than under it.
    <div className={`space-y-4 ${selection.ids.length > 0 ? 'pb-80' : 'pb-24'}`}>
      <PageHeader title={t('cards.browser.title')} subtitle={t('cards.browser.subtitle')} />

      <div className="panel flex flex-wrap items-end gap-3">
        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.deck')}</span>
          <select
            data-testid="cards-deck-filter"
            disabled={decksFailed}
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600 sm:w-auto"
            value={deckId ?? ''}
            onChange={(event) => {
              setOffset(0)
              setDeckId(event.target.value ? Number(event.target.value) : null)
            }}
          >
            <option value="">{t('cards.browser.allDecks')}</option>
            {(decks.data?.decks ?? []).map((deck) => (
              <option key={deck.id} value={deck.id}>
                {deck.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.state')}</span>
          <select
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600 sm:w-auto"
            value={state ?? ''}
            onChange={(event) => {
              setOffset(0)
              setState(event.target.value === '' ? null : Number(event.target.value))
            }}
          >
            <option value="">{t('cards.browser.anyState')}</option>
            {[0, 1, 2, 3].map((value) => (
              <option key={value} value={value}>
                {t(`cards.browser.state.${value}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.suspension')}</span>
          <select
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600 sm:w-auto"
            value={suspended === null ? '' : String(suspended)}
            onChange={(event) => {
              setOffset(0)
              setSuspended(event.target.value === '' ? null : event.target.value === 'true')
            }}
          >
            <option value="">{t('cards.browser.anySuspension')}</option>
            <option value="true">{t('cards.browser.suspendedOnly')}</option>
            <option value="false">{t('cards.browser.activeOnly')}</option>
          </select>
        </label>

        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.tag')}</span>
          <input
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600 sm:w-auto"
            value={tag}
            onChange={(event) => {
              setOffset(0)
              setTag(event.target.value)
            }}
          />
        </label>

        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.search')}</span>
          <input
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600 sm:w-auto"
            placeholder={t('cards.browser.searchPlaceholder')}
            value={q}
            onChange={(event) => {
              setOffset(0)
              setQ(event.target.value)
            }}
          />
        </label>

        {/* The order the server already supports and the page never asked for. The field list is the
            server's own allowlist, so a value the page can send is one the server will accept. */}
        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.sort')}</span>
          <select
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600 sm:w-auto"
            value={sort}
            onChange={(event) => {
              setOffset(0)
              setSort(event.target.value as BrowserSort)
            }}
          >
            <option value="created">{t('cards.browser.sort.created')}</option>
            <option value="due">{t('cards.browser.sort.due')}</option>
            <option value="text">{t('cards.browser.sort.text')}</option>
          </select>
        </label>
        <button
          className="btn-ghost"
          onClick={() => {
            setOffset(0)
            setDir(dir === 'asc' ? 'desc' : 'asc')
          }}
          aria-label={t('cards.browser.sort.dir')}
        >
          {dir === 'asc' ? t('cards.browser.sort.asc') : t('cards.browser.sort.desc')}
        </button>

        {/* The size is asked for, not assumed: a request above the read's own limit comes back
            clamped, and the number under the total says so rather than quietly showing fewer. */}
        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.pageSize')}</span>
          <input
            className="w-full sm:w-24 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600"
            type="number"
            min={1}
            max={500}
            step={10}
            value={pageSize}
            onChange={(event) => {
              const next = Number(event.target.value)
              setOffset(0)
              setPageSize(Number.isFinite(next) && next > 0 ? Math.floor(next) : PAGE_SIZE)
            }}
          />
        </label>
      </div>

      {/* The toolbar and the list stay on the page in every state. A browser that replaces itself
          with an empty card has hidden the thing it is for, which is the defect issue #2231 records:
          the message goes where a row would be, and the controls that act on the list stay visible. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <p aria-live="polite">
          {!hasFilter
            ? t('cards.browser.awaitFilter')
            : page.isPending
              ? t('cards.browser.loading')
              : page.isError
                ? t('cards.browser.failed')
                : page.data?.totalIsFloor
                  ? t('cards.browser.totalFloor', { n: page.data.total })
                  : t('cards.browser.total', { n: page.data?.total ?? 0 })}
        </p>
        {page.data && page.data.pageSize !== pageSize && (
          <span className="text-status-warning-text">
            {t('cards.browser.pageSizeClamped', { asked: pageSize, showing: page.data.pageSize })}
          </span>
        )}
        <button className="btn-ghost" disabled={rows.length === 0} onClick={() => selectPage()}>
          {t('cards.browser.selectAll')}
        </button>
        {hiddenSelected > 0 && (
          <span>{t('cards.browser.selectedHidden', { n: hiddenSelected })}</span>
        )}
      </div>

      {/* The deck read's failure, said once and only while the sheet is closed: the sheet draws its
          own notice for the same read, and two identical sentences with two "Try again" buttons
          would be one claim made twice. */}
      {decksFailed && !adding && (
        <LocalizedLoadFailure
          error={decks.error}
          what={t('failure.what.decks')}
          onRetry={() => void decks.refetch()}
          retryLabel={t('cards.browser.retry')}
        />
      )}

      {/* What the server says this filter matched. It arrives on every read (`described`) and was
          never shown, so a person looking at a five-control filter had to reconstruct the query from
          the fields they typed. The server already words it, in the same shape the action preview
          will run on. */}
      {page.data?.described ? (
        <p className="text-sm text-secondary">{page.data.described}</p>
      ) : null}

      {/* The bulk bar: it appears when cards are selected and acts on that selection. With nothing
          selected the same controls sit under the list and act on the filter, the other scope this
          page has always had (CBR-003 rule 3), and the line above them names which one is in force. */}
      {selection.ids.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-3xl"
          // The page's `space-y-4` gives every child a 16px block margin, which pushed a fixed bar 16px
          // off the bottom edge and left a strip of the list showing under it.
          style={{ marginBottom: 0 }}
        >
          <MotionSurface id="cards.bulk-bar">
            {/* Pinned to the bottom of the viewport, not laid into the flow: a bar that shoves the list
              it acts on down the screen costs more than it gives. Two things had to move for that to
              work. `panel-elevated` declares `position: relative`, which beats the `fixed` utility, so
              the glass look is spelled out here instead; and the `fixed` class lives on the motion
              wrapper, because a transform on an ancestor makes it the containing block for a fixed
              child, which parked the bar halfway down the page. */}
            <section
              role="toolbar"
              aria-label={t('cards.browser.bulkBar')}
              className="space-y-2 rounded-t-2xl border border-neutral-200/80 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_28px_-18px_rgba(0,0,0,0.35)] dark:border-(--hub-border) dark:bg-(--hub-panel)"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {t('cards.browser.bulkScopeSelection', { n: selection.ids.length })}
                </p>
                {/* The selection's own controls live in the bar with it. They sat in the toolbar row
                    above the table, where the pinned bar covered them at 390 once the filter panel was
                    tall enough: a bar that hides the buttons operating its selection is worse than a
                    bar that floats. */}
                <button
                  className="btn-ghost shrink-0"
                  onClick={() => {
                    setSelection({ ids: [], anchor: null })
                    setMoreOpen(false)
                  }}
                >
                  {t('cards.browser.clearSelection')}
                </button>
              </div>
              {draft ? previewPanel() : selectionActions()}
            </section>
          </MotionSurface>
        </div>
      )}

      {notice && <Callout tone={notice.tone === 'ok' ? 'info' : 'danger'} title={notice.text} />}

      {/* The undo record is what the server can still reverse, so the affordance follows the record
          and nothing else. It used to render inside the notice callout, which put an Undo button
          under whatever sentence was last on screen - including a failure that had changed nothing -
          and took it away the moment another report replaced that notice, while `undo` still held a
          record the docblock above promises stays until it is used or refused. */}
      {undo && (
        <Callout tone="info" title={t('cards.browser.undo.lastChange')}>
          <button className="btn" onClick={() => undoMutation.mutate(undo)}>
            {t('cards.browser.undo')}
          </button>
        </Callout>
      )}

      {/* At phone width the row stacks instead of a table that scrolls sideways inside its own
          panel: the checkbox gets its own column with a real gap, the card's front sits beside it,
          and state, tags and due stack under it with their column names as labels. Same pattern as
          the billing table; the header row stays in the DOM for assistive tech. */}
      <div className="panel scroll-x">
        <table role="table" className="w-full text-sm max-sm:block">
          <thead role="rowgroup" className="max-sm:sr-only">
            <tr role="row" className="text-start">
              <th scope="col" className="w-8">
                <span className="sr-only">{t('cards.browser.selectRow')}</span>
              </th>
              <th scope="col">{t('cards.browser.column.card')}</th>
              <th scope="col">{t('cards.browser.column.state')}</th>
              <th scope="col">{t('cards.browser.column.tags')}</th>
              <th scope="col">{t('cards.browser.column.due')}</th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="max-sm:block">
            {!hasFilter ? (
              <tr role="row" className="max-sm:block">
                <td colSpan={5} className="px-3 py-8 text-center text-secondary max-sm:block">
                  <p>{t('cards.browser.awaitFilterHint')}</p>
                  <Button variant="ghost" className="mt-2" onClick={() => setAdding(true)}>
                    {t('cards.browser.addCard')}
                  </Button>
                </td>
              </tr>
            ) : page.isPending ? (
              <tr role="row" className="max-sm:block">
                <td colSpan={5} className="px-3 py-6 max-sm:block">
                  <Skeleton className="h-10 w-full" />
                </td>
              </tr>
            ) : page.isError ? (
              <tr role="row" className="max-sm:block">
                <td colSpan={5} className="px-3 py-6 max-sm:block">
                  <Callout tone="danger" title={t('cards.browser.failed')}>
                    <button className="underline" onClick={() => void page.refetch()}>
                      {t('cards.browser.retry')}
                    </button>
                  </Callout>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr role="row" className="max-sm:block">
                <td colSpan={5} className="px-3 py-8 text-center text-secondary max-sm:block">
                  <p>{t('cards.browser.empty')}</p>
                  <p className="mt-1 text-xs">{t('cards.browser.emptyHint')}</p>
                  <Button variant="ghost" className="mt-2" onClick={() => setAdding(true)}>
                    {t('cards.browser.addCard')}
                  </Button>
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const checked = selection.ids.includes(String(row.id))
                return (
                  <tr
                    key={row.id}
                    role="row"
                    data-suspended={row.suspended ? 'true' : 'false'}
                    // The box is the state, the row is the target. At 390 the box is 16px and the
                    // right half of every row is empty space, so most of the row looked tappable and
                    // did nothing. A click on the box itself still goes through its own onChange; a
                    // click on anything interactive inside the row is left alone.
                    // A pointer shortcut, not the only way in: the checkbox in the row carries the
                    // keyboard path and the same toggle, so the row adds a bigger tap target without
                    // adding a control a keyboard cannot reach.
                    data-a11y-pointer-shortcut="the checkbox in the row is the control"
                    onClick={(event) => {
                      if ((event.target as HTMLElement).closest('input, button, a, label')) return
                      toggle(String(row.id), event.shiftKey)
                    }}
                    className={`cursor-pointer border-t border-neutral-200/60 max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:items-start max-sm:gap-x-3 max-sm:gap-y-1 max-sm:py-3 dark:border-neutral-800 ${checked ? 'bg-indigo-600/5' : ''}`}
                  >
                    <td role="cell" className="max-sm:pt-1">
                      <label className="-my-1 inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:-my-3.5 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                        {/* The box is drawn rather than left native, for the reason `DatabaseCheckbox`
                            gives: a native control paints in the scheme the browser is told about, and
                            in dark that scheme fills an unticked box with grey - the same weight as a
                            ticked one, which is the one thing a selection screen cannot afford.
                            Ticking `color-scheme: dark` on the control only traded a white square for
                            a grey one. Drawn here, unticked is a hollow outline in both themes and
                            ticked is the accent fill with a white tick. */}
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-neutral-400 bg-white bg-center bg-no-repeat align-middle dark:border-neutral-500 dark:bg-neutral-900"
                          style={
                            checked
                              ? {
                                  backgroundColor: 'var(--ac-strong, #4f46e5)',
                                  borderColor: 'var(--ac-strong, #4f46e5)',
                                  backgroundImage: TICK,
                                }
                              : undefined
                          }
                          checked={checked}
                          aria-label={t('cards.browser.selectRow')}
                          onChange={(event) =>
                            toggle(
                              String(row.id),
                              (event.nativeEvent as MouseEvent).shiftKey === true,
                            )
                          }
                        />
                      </label>
                    </td>
                    <td
                      role="cell"
                      className="max-w-[36ch] truncate max-sm:col-start-2 max-sm:max-w-none max-sm:whitespace-normal max-sm:font-medium"
                    >
                      {/* A suspended card stays in the list, so the row has to say so itself: the
                          filter's "Suspended" option only tells a person who already suspected it,
                          and a state nothing on screen shows is a write the learner cannot see. */}
                      {row.suspended && (
                        <span className="me-2 inline-block rounded-full border border-current px-2 align-middle text-xs font-medium text-status-warning-text">
                          {t('cards.browser.suspendedBadge')}
                        </span>
                      )}
                      {row.preview || `#${row.id}`}
                    </td>
                    <td
                      role="cell"
                      data-label={t('cards.browser.column.state')}
                      className={STACK_CELL}
                    >
                      {t(`cards.browser.state.${row.state}`)}
                    </td>
                    <td
                      role="cell"
                      // No tags, no label: the stacked row was printing "Tags" over an empty line
                      // for every untagged card, which is a column name with nothing under it.
                      data-label={
                        (row.tags ?? []).length > 0 ? t('cards.browser.column.tags') : undefined
                      }
                      className={`${STACK_CELL} max-w-[20ch] truncate max-sm:max-w-none max-sm:whitespace-normal ${(row.tags ?? []).length === 0 ? 'max-sm:hidden' : ''}`}
                    >
                      {(row.tags ?? []).join(', ')}
                    </td>
                    <td
                      role="cell"
                      data-label={t('cards.browser.column.due')}
                      className={STACK_CELL}
                    >
                      {row.due ? row.due.slice(0, 10) : t('cards.browser.noDue')}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* The filter scope only exists when the filter matched something. Rendering it over an empty
          list put two empty messages on one screen, and the "nothing matches" line next to the
          "pick a filter" line, which cannot both be true. */}
      {selection.ids.length === 0 && (rows.length > 0 || draft !== null) && (
        <section className="space-y-2">
          {rows.length > 0 && (
            <p className="text-sm">
              {t('cards.browser.bulkScopeFilter', { n: page.data?.total ?? 0 })}
            </p>
          )}
          {bulkActions(false)}
          {previewPanel()}
        </section>
      )}

      <div className="flex gap-2">
        <button
          className="btn-ghost"
          disabled={offset === 0}
          onClick={() => setOffset(previousOffset(offset, servedPageSize))}
          // The glyph is the whole visible label, so a screen reader had nothing but "‹" to announce.
          aria-label={t('cards.browser.pagePrev')}
        >
          ‹
        </button>
        <button
          className="btn-ghost"
          // The bound is computed above from the page that came back: a floor total says nothing
          // about where the end is, so a full page keeps Next open instead of stranding the rows
          // past the number the read happened to reach (#2796).
          disabled={!hasNextPage}
          onClick={() => setOffset(nextOffset(offset, servedPageSize))}
          aria-label={t('cards.browser.pageNext')}
        >
          ›
        </button>
      </div>

      {/* Add a card, on the phone pattern he named: a round action button. It sits in its own bottom
          rail rather than floating over the page, so it never straddles a panel's edge, and it is
          absent in the two states that already carry an in-panel add button and when the selection bar
          owns the bottom of the screen. */}
      {rows.length > 0 && selection.ids.length === 0 && (
        <div
          // Opaque, not 95% plus a blur: a card row scrolling under this rail showed through it
          // as a line of ghost text (#3046). This is shell chrome pinned over a list, so it has
          // to hide what it covers rather than tint it.
          className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-3xl border-t border-neutral-200/70 bg-neutral-50 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 dark:border-(--hub-border) dark:bg-(--hub-bg)"
          style={{ marginBottom: 0 }}
        >
          <div className="flex justify-end">
            <Button
              aria-label={t('cards.browser.addCard')}
              onClick={() => {
                setAddIssues([])
                setNewDeckId((current) => current ?? deckId ?? decks.data?.decks[0]?.id ?? null)
                setAdding(true)
              }}
              className="size-14 rounded-full p-0 shadow-lg"
            >
              <Plus className="size-6" aria-hidden />
            </Button>
          </div>
        </div>
      )}

      <Sheet
        open={adding}
        onClose={() => setAdding(false)}
        title={t('cards.browser.addCard')}
        showHandle
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAdding(false)}>
              {t('cards.browser.preview.cancel')}
            </Button>
            <Button
              onClick={() => create.mutate()}
              loading={create.isPending}
              disabled={!canCreate}
            >
              {t('cards.browser.addCard.save')}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {/* A deck list that did not load is not "no decks": `decks.data?.decks ?? []` is empty
              for a failed read, for a read still in flight and for an account with none, so the
              sheet told a person who has decks to go and create one. Only an answer may make that
              claim; a failure says so and offers the read again; nothing is drawn while the read
              has not answered. The retry label comes from this surface's own lane, because the
              component's default label lives in a lane the cards manifest does not declare. */}
          {!decks.data && decks.isError && (
            <LocalizedLoadFailure
              error={decks.error}
              what={t('failure.what.decks')}
              onRetry={() => void decks.refetch()}
              retryLabel={t('cards.browser.retry')}
            />
          )}
          {decks.data && (decks.data.decks ?? []).length === 0 ? (
            <Callout tone="info" title={t('cards.browser.addCard.noDeck')}>
              <a className="underline" href="/decks">
                {t('cards.browser.addCard.openDecks')}
              </a>
            </Callout>
          ) : decks.data ? (
            <>
              <SelectField
                label={t('cards.browser.targetDeck')}
                value={newDeckId ?? ''}
                onChange={(event) =>
                  setNewDeckId(event.target.value ? Number(event.target.value) : null)
                }
              >
                <option value="">—</option>
                {(decks.data?.decks ?? []).map((deck) => (
                  <option key={deck.id} value={deck.id}>
                    {deck.name}
                  </option>
                ))}
              </SelectField>
              <TextField
                label={t('cards.browser.addCard.front')}
                placeholder={t('cards.browser.addCard.frontPlaceholder')}
                value={front}
                onChange={(event) => setFront(event.target.value)}
              />
              <TextField
                label={t('cards.browser.addCard.back')}
                placeholder={t('cards.browser.addCard.backPlaceholder')}
                value={back}
                onChange={(event) => setBack(event.target.value)}
              />
            </>
          ) : null}
          {addIssues.length > 0 && (
            <Callout tone="danger" title={t('cards.browser.addCard.failed')}>
              <ul className="list-disc ps-4">
                {addIssues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </Callout>
          )}
        </div>
      </Sheet>
    </div>
  )
}

/** The wire shape of one action, so the screen cannot send a shape the server will refuse. */
function requestOf(draft: ActionDraft): Record<string, unknown> {
  if (draft.action === 'bury') return { action: 'bury', until: draft.until }
  if (draft.action === 'move-deck') return { action: 'move-deck', deckId: draft.deckId }
  if (draft.action === 'add-tags' || draft.action === 'remove-tags')
    return { action: draft.action, tags: [draft.tag.trim()] }
  return { action: draft.action }
}

function BuryControl({ label, onPick }: { label: string; onPick: (until: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <label className="flex items-center gap-1 text-sm">
      <span>{label}</span>
      <TemporalInput
        type="date"
        className="rounded-lg border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-600"
        value={value}
        onChange={(event) => {
          setValue(event.target.value)
          if (event.target.value) onPick(new Date(`${event.target.value}T00:00:00`).toISOString())
        }}
      />
    </label>
  )
}

function MoveControl({
  label,
  decks,
  disabled,
  onPick,
}: {
  label: string
  decks: DeckSummary[]
  /** The deck read did not answer: the picker waits rather than drawing an empty list as the list. */
  disabled?: boolean
  onPick: (deckId: number) => void
}) {
  return (
    <label className="flex items-center gap-1 text-sm">
      <span>{label}</span>
      <select
        data-testid="cards-move-deck-select"
        disabled={disabled}
        className="rounded-lg border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-600"
        defaultValue=""
        onChange={(event) => {
          if (event.target.value) onPick(Number(event.target.value))
        }}
      >
        <option value="">—</option>
        {decks.map((deck) => (
          <option key={deck.id} value={deck.id}>
            {deck.name}
          </option>
        ))}
      </select>
    </label>
  )
}

function TagControl({ label, onPick }: { label: string; onPick: (tag: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <label className="flex items-center gap-1 text-sm">
      <span>{label}</span>
      <input
        className="w-28 rounded-lg border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-600"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => {
          if (value.trim()) {
            onPick(value)
            setValue('')
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && value.trim()) {
            onPick(value)
            setValue('')
          }
        }}
      />
    </label>
  )
}
