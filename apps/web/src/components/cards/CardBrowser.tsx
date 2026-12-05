'use client'
/**
 * The card browser and its bulk actions (spec 10.17 CBR-002, CBR-003).
 *
 * The screen is built around one rule: the number you are shown is the number that will change.
 * Every action opens a preview first, the preview's count comes from the same query the action will
 * run on, and the rows that are already in the target state are named separately instead of being
 * counted as work. After an apply the undo stays on screen until it is used or the server refuses it.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { CONFIRM_WORDS, type CardBulkAction } from '@learning-hub/core/browser/index'
import {
  MAX_SELECTED_ROWS,
  hiddenSelectedCount,
  selectVisibleRows,
  toggleRowSelection,
  type RowSelection,
} from '@/lib/database-selection'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { Button, Callout, PageHeader, SelectField, Sheet, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import './cards-lane-catalogs'

/**
 * One cell inside a stacked row on a phone: its own line under the card's front, with its column
 * name above the value so a row never shows a bare "N" or "L" where a word belongs.
 */
const STACK_CELL =
  'max-sm:col-start-2 max-sm:before:block max-sm:before:text-xs max-sm:before:text-neutral-500 max-sm:before:content-[attr(data-label)]'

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
  const [undo, setUndo] = useState<BulkUndo | null>(null)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null)
  // Adding a card: the sheet's own fields, kept out of the filter state so opening the form never
  // changes what the list is showing.
  const [adding, setAdding] = useState(false)
  const [newDeckId, setNewDeckId] = useState<number | null>(null)
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [addIssues, setAddIssues] = useState<string[]>([])
  const draftRef = useRef<HTMLElement | null>(null)

  const filterParams = useMemo(
    () => ({
      deckId: deckId ?? undefined,
      state: state ?? undefined,
      suspended: suspended === null ? undefined : suspended ? 'true' : 'false',
      tags: tag.trim() || undefined,
      q: q.trim() || undefined,
      pageSize,
      offset,
    }),
    [deckId, state, suspended, tag, q, offset, pageSize],
  )

  const decks = useQuery({
    queryKey: ['decks'],
    queryFn: () => apiGet<{ decks: DeckSummary[] }>('/api/decks'),
  })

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
  /** Selected cards that are not on this page, so a selection is never silently bigger than it looks. */
  const hiddenSelected = hiddenSelectedCount(selection.ids, visible)
  const canCreate = newDeckId !== null && front.trim() !== '' && back.trim() !== ''

  const preview = useMutation({
    onError: (err) => reportWriteFailure(err, 'that card change'),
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
      void queryClient.invalidateQueries({ queryKey: ['cards-browser'] })
    },
    onError: () => setNotice({ tone: 'warn', text: t('cards.browser.actionFailed') }),
  })

  const undoMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'that card change'),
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
    onError: (err) => setAddIssues([writeFailureText(err, 'that card')]),
  })

  /** The seven bulk actions in one place: the bar runs them on the selection, the row on the filter. */
  function bulkActions(disabled: boolean) {
    return (
      <div className="flex flex-wrap items-center gap-2">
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

  return (
    // The bottom padding is the floating button's room: the last row and the last control stay
    // reachable instead of sitting under it.
    <div className="space-y-4 pb-24">
      <PageHeader title={t('cards.browser.title')} subtitle={t('cards.browser.subtitle')} />

      <div className="panel flex flex-wrap items-end gap-3">
        <label className="flex w-full flex-col gap-1 text-sm sm:w-auto">
          <span>{t('cards.browser.deck')}</span>
          <select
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
        <span>{t('cards.browser.selected', { n: selection.ids.length })}</span>
        {hiddenSelected > 0 && (
          <span>{t('cards.browser.selectedHidden', { n: hiddenSelected })}</span>
        )}
        <button className="btn-ghost" disabled={rows.length === 0} onClick={() => selectPage()}>
          {t('cards.browser.selectAll')}
        </button>
        <button
          className="btn-ghost"
          disabled={selection.ids.length === 0}
          onClick={() => setSelection({ ids: [], anchor: null })}
        >
          {t('cards.browser.clearSelection')}
        </button>
      </div>

      {/* The bulk bar: it appears when cards are selected and acts on that selection. With nothing
          selected the same controls sit under the list and act on the filter, the other scope this
          page has always had (CBR-003 rule 3), and the line above them names which one is in force. */}
      {selection.ids.length > 0 && (
        <MotionSurface id="cards.bulk-bar">
          <section
            role="toolbar"
            aria-label={t('cards.browser.bulkBar')}
            className="panel-elevated space-y-3"
          >
            <p className="font-medium">
              {t('cards.browser.bulkScopeSelection', { n: selection.ids.length })}
            </p>
            {bulkActions(false)}
          </section>
        </MotionSurface>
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
                    className={`border-t border-neutral-200/60 max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:items-start max-sm:gap-x-3 max-sm:gap-y-1 max-sm:py-3 dark:border-neutral-800 ${checked ? 'bg-indigo-600/5' : ''}`}
                  >
                    <td role="cell" className="max-sm:pt-1">
                      <input
                        type="checkbox"
                        className="size-4"
                        checked={checked}
                        aria-label={t('cards.browser.selectRow')}
                        onChange={(event) =>
                          toggle(
                            String(row.id),
                            (event.nativeEvent as MouseEvent).shiftKey === true,
                          )
                        }
                      />
                    </td>
                    <td
                      role="cell"
                      className="max-w-[36ch] truncate max-sm:col-start-2 max-sm:max-w-none max-sm:whitespace-normal max-sm:font-medium"
                    >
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
                      data-label={t('cards.browser.column.tags')}
                      className={`${STACK_CELL} max-w-[20ch] truncate max-sm:max-w-none max-sm:whitespace-normal`}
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

      {selection.ids.length === 0 && (
        <section className="space-y-2">
          <p className="text-sm">
            {(page.data?.total ?? 0) > 0
              ? t('cards.browser.bulkScopeFilter', { n: page.data?.total ?? 0 })
              : t('cards.browser.bulkScopeNone')}
          </p>
          {bulkActions((page.data?.total ?? 0) === 0)}
        </section>
      )}

      {notice && (
        <Callout tone={notice.tone === 'ok' ? 'info' : 'danger'} title={notice.text}>
          {undo && (
            <button className="btn" onClick={() => undoMutation.mutate(undo)}>
              {t('cards.browser.undo')}
            </button>
          )}
        </Callout>
      )}

      {draft && (
        <section ref={draftRef} className="panel space-y-3" aria-live="polite">
          <p>{t('cards.browser.effect.' + draft.action)}</p>
          {preview.isPending ? (
            <Skeleton className="h-10 w-full" />
          ) : preview.isError ? (
            <Callout tone="danger" title={t('cards.browser.actionFailed')} />
          ) : preview.data ? (
            <>
              <p className="text-lg font-medium">
                {t('cards.browser.preview.title', { n: preview.data.preview.willChange })}
              </p>
              {preview.data.preview.total !== preview.data.preview.willChange && (
                <p>
                  {t('cards.browser.preview.coverage', {
                    changed: preview.data.preview.willChange,
                    total: preview.data.preview.total,
                  })}
                </p>
              )}
              {preview.data.preview.unchanged > 0 && (
                <p>{t('cards.browser.preview.unchanged', { n: preview.data.preview.unchanged })}</p>
              )}
              {preview.data.preview.undoable === false && (
                <p className="text-status-warning-text">{t('cards.browser.preview.notUndoable')}</p>
              )}
              {preview.data.preview.skipped > 0 && (
                <p>{t('cards.browser.preview.skipped', { n: preview.data.preview.skipped })}</p>
              )}
              {preview.data.preview.missing > 0 && (
                <p>{t('cards.browser.preview.missing', { n: preview.data.preview.missing })}</p>
              )}
              {preview.data.preview.needsTypedConfirm && (
                <label className="flex flex-col gap-1 text-sm">
                  <span>
                    {t('cards.browser.preview.typeWord', { word: CONFIRM_WORDS[confirmLocale] })}
                  </span>
                  <input
                    className="rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600"
                    value={typed}
                    onChange={(event) => setTyped(event.target.value)}
                  />
                </label>
              )}
              <div className="flex gap-2">
                <button
                  className="btn"
                  disabled={
                    apply.isPending ||
                    (preview.data.preview.needsTypedConfirm && typed.trim() === '')
                  }
                  onClick={() => apply.mutate(draft)}
                >
                  {t('cards.browser.preview.confirm')}
                </button>
                <button className="btn-ghost" onClick={() => setDraft(null)}>
                  {t('cards.browser.preview.cancel')}
                </button>
              </div>
            </>
          ) : null}
        </section>
      )}

      <div className="flex gap-2">
        <button
          className="btn-ghost"
          disabled={offset === 0}
          onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
        >
          ‹
        </button>
        <button
          className="btn-ghost"
          disabled={(page.data?.total ?? 0) <= offset + PAGE_SIZE}
          onClick={() => setOffset(offset + PAGE_SIZE)}
        >
          ›
        </button>
      </div>

      {/* Add a card: a floating action button, the pattern he named for adding something on a
          phone. It sits above the tab bar so it never covers the last row of the list. */}
      <Button
        aria-label={t('cards.browser.addCard')}
        onClick={() => {
          setAddIssues([])
          setNewDeckId((current) => current ?? deckId ?? decks.data?.decks[0]?.id ?? null)
          setAdding(true)
        }}
        className="fixed bottom-20 end-4 z-40 size-14 rounded-full p-0 shadow-lg md:bottom-6"
      >
        <Plus className="size-6" aria-hidden />
      </Button>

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
          {(decks.data?.decks ?? []).length === 0 ? (
            <Callout tone="info" title={t('cards.browser.addCard.noDeck')}>
              <a className="underline" href="/decks">
                {t('cards.browser.addCard.openDecks')}
              </a>
            </Callout>
          ) : (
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
          )}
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
      <input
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
  onPick,
}: {
  label: string
  decks: DeckSummary[]
  onPick: (deckId: number) => void
}) {
  return (
    <label className="flex items-center gap-1 text-sm">
      <span>{label}</span>
      <select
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
