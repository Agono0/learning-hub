'use client'

import { formatAppPercent } from '@/lib/format'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'

/**
 * Decks & Cards: deck management, card browser with filters, a
 * full per-format card editor (incl. image-occlusion rect drawing with
 * normalized coords), Wozniak linter results panel on save, AI card
 * generation (degrades gracefully) and bulk paste import.
 *
 * CLIENT component — core imports via SUBPATHS only (never the barrel: it
 * drags ai.ts/better-sqlite3 into the client bundle).
 */
import { DeckExportToggle } from '@/components/decks/DeckExportToggle'
import type { DeckOptions } from '@learning-hub/core/deck-options/index'
import { useStoredSetting } from '@/lib/settings-store'
import { dayPlaceholder, displayDay, readTypedDay } from '@/lib/day-field'
import { VacationSwitch } from '@/components/decks/VacationSwitch'
import { CardNoteEditor, CardNoteMark } from '@/components/cards/CardNote'
import { BulkReplaceDialog } from '@/components/cards/BulkReplaceDialog'
import { CardVersions } from '@/components/cards/CardVersions'
import { DeckResetSettings } from '@/components/decks/DeckResetSettings'
import { CardDraftBar } from '@/components/cards/CardDraftBar'
import { CardHistory } from '@/components/cards/CardHistory'
import { DeckColorPicker } from '@/components/decks/DeckColorPicker'
import { DeckPresetControls } from '@/components/decks/DeckPresetControls'
import { GoalRing } from '@/components/decks/GoalRing'
import { clearDraft, draftKey, draftOffer, saveDraft, type CardDraft } from '@/lib/card-draft'
import { deckColorChip } from '@learning-hub/core/decks/color'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  FilePlus2,
  Gauge,
  Layers,
  Pause,
  Pencil,
  Play,
  Plus,
  Printer,
  Replace,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
  Wand2,
  X,
  Hourglass,
} from 'lucide-react'
import type { CardContent, CardFormat } from '@learning-hub/core/types'
import type { LintResult } from '@learning-hub/core/linter'
import { parseCloze, validateCardContent } from '@learning-hub/core/cards'
import { leitnerBox, leitnerHistogram } from '@learning-hub/core/fsrs'
import { DeckDoctorSheet } from '@/components/DeckDoctorSheet'
import { DeckOptionsSheet } from '@/components/DeckOptionsSheet'
import { InterleavingSchedulerModal } from '@/components/InterleavingSchedulerModal'
import { TransportPanel, useAiStatus } from '@/components/TransportPanel'
import { apiGet, apiSend, apiUpload } from '@/lib/transport'
import { refusalCode, refusalKeyForCode, refusalNumber } from '@/lib/server-refusal'
import { readerTodayKey } from '@/lib/reader-day'
import {
  Button,
  IconButton,
  Menu,
  PageHeader,
  SelectField,
  Skeleton,
  Toggle,
  EmptyState,
} from '@/ui'
import { LeitnerProgression, type LeitnerBoxData } from '@/ui/LeitnerBox'
import { LoadFailure } from '@/ui/LoadFailure'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { queryKeys } from '@/lib/query-keys'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface, MotionItem } from '@/motion'
import { planLimitRefusal } from '@learning-hub/core/billing/usage-rows'
import { PlanLimitNotice } from '@/components/billing/PlanLimitNotice'
import { trackEvent } from '@/lib/analytics'
import './decks-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

/**
 * The body of a pause request.
 *
 * `today` is the reader's day, not UTC's: the handler plans the pause and answers
 * `paused: isPausedOn(plan.pausedUntil, today)` from it, so a UTC day shifts whether a deck reads as
 * paused for everyone east or west of it, for part of every day (#2905).
 */
export function pauseBody(until: string): { until: string; today: string } {
  return { until, today: readerTodayKey() }
}

interface DeckInfo {
  id: number
  name: string
  description: string | null
  emoji: string | null
  desiredRetention: number | null
  delayedFeedback: boolean
  fsrsWeights: number[] | null
  hasCustomWeights: boolean
  /** Deck options (spec 10); null columns mean the default. */
  maxReviewsPerDay?: number | null
  newCardsIgnoreReviewCap?: boolean | null
  maxIntervalDays?: number | null
  newCardOrder?: string | null
  siblingHoldDays?: number | null
  easyWeekdays?: number | null
  presetId?: number | null
  /** The day a pause ends (spec 10.35): null or absent means the deck is not paused. */
  pausedUntil?: string | null
  total: number
  due: number
  dailyGoal?: number | null
  reviewsToday?: number
  color?: string | null
  newCards: number
}
/** Read the option columns off a deck row. Missing or null columns fall back to the defaults in the sheet. */
function deckOptionsOf(d: DeckInfo): Partial<DeckOptions> {
  return {
    maxReviewsPerDay: d.maxReviewsPerDay ?? null,
    newCardsIgnoreReviewCap: d.newCardsIgnoreReviewCap ?? undefined,
    maxIntervalDays: d.maxIntervalDays ?? null,
    newCardOrder:
      d.newCardOrder === 'random' ? 'random' : d.newCardOrder === 'added' ? 'added' : undefined,
    siblingHoldDays: d.siblingHoldDays ?? undefined,
    easyWeekdays: d.easyWeekdays ?? undefined,
  }
}
interface CardRow {
  id: number
  deckId: number
  type: CardFormat
  content: CardContent
  tags: string[]
  /** The learner's private note (spec 10.47 PNT-001); the list marks cards that have one. */
  note?: string | null
  source: string | null
  state: number
  reps: number
  lapses: number
  stability: number
  due: string
  suspended: boolean
}
interface OcclusionRect {
  id: string
  x: number
  y: number
  w: number
  h: number
  label?: string
}

const FORMATS: CardFormat[] = [
  'basic',
  'cloze',
  'mcq',
  'typein',
  'occlusion',
  'proof_step',
  'grammar',
]

const BOX_TONE = [
  'bg-neutral-300 text-neutral-700 dark:bg-(--hub-border) dark:text-faint',
  'bg-amber-500/20 text-status-warning-text dark:text-status-warning-text',
  'bg-amber-500/30 text-status-warning-text dark:text-status-warning-text',
  'bg-emerald-500/20 text-status-success-text dark:text-status-success-text',
  'bg-emerald-500/40 text-emerald-800 dark:text-emerald-200',
] as const

/** Leitner box chip: the box number, tinted by maturity. */
function BoxChip({ box }: { box: 1 | 2 | 3 | 4 | 5 }) {
  const t = useT()
  // Five literal calls, not `t(`l7.decks.box.${box}`)`: a template is invisible to the lane-subset
  // generator, which then drops the key and paints the raw dotted key in the chip's tooltip. A
  // Record rather than an array so `labels[box]` is a string and not `string | undefined`.
  const labels: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: t('l7.decks.box.1'),
    2: t('l7.decks.box.2'),
    3: t('l7.decks.box.3'),
    4: t('l7.decks.box.4'),
    5: t('l7.decks.box.5'),
  }
  return (
    <span
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${BOX_TONE[box - 1]}`}
      title={t('l7.decks.box.chipTitle', { box, label: labels[box] })}
    >
      {box}
    </span>
  )
}

/** Translator bound to the stored locale, for the editor components below that render copy. */
function useT() {
  return useAppTranslator().t
}

export default function DecksPage() {
  const qc = useQueryClient()
  const router = useRouter()
  // First hook of the body, so every use below is after the declaration: the share mutation, the
  // Leitner memo and the deck rows all call it, and a const declared after its first use is a TDZ
  // error even when the use sits inside a callback that runs later.
  const t = useT()
  const [activeDeck, setActiveDeck] = useState<number | null>(null)
  const [newDeckName, setNewDeckName] = useState('')
  const [filterTags, setFilterTags] = useState('')
  const [filterState, setFilterState] = useState('')
  // Text order (spec 10.40 LCL-001/LCL-003): the list route sorts with the reader's collation,
  // so the same deck reads the same way on every device. `created` keeps the newest-first list.
  const [sortOrder, setSortOrder] = useState<'created' | 'text-asc' | 'text-desc'>('created')
  const sortLocale = useStoredSetting<string>('language.locale')
  const [editing, setEditing] = useState<CardRow | 'new' | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [replaceOpen, setReplaceOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [doctorDeckId, setDoctorDeckId] = useState<number | null>(null)
  const [interleaveOpen, setInterleaveOpen] = useState(false)
  const [shareNote, setShareNote] = useState<string | null>(null)
  // GSAP reveal ref for the card-browser rows (the browser panel itself is
  // a ClayIn beat — the rows are a different node; one owner per element).
  const cardRowsRevealRef = useGsapReveal<HTMLDivElement>()
  // Destructive actions confirm through the alert dialog before mutating.
  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'deck'; id: number; name: string }
    | { kind: 'card'; id: number }
    | { kind: 'weights'; id: number; name: string }
    | null
  >(null)

  // Share this deck as an lh-share/v1 string (F-08②): the import side lives
  // on the Online page; export mirrors its hint copy.
  const shareDeck = useMutation({
    mutationFn: (deckId: number) =>
      apiSend<{ ok: boolean; shareString: string }>('/api/share/export', 'POST', {
        type: 'deck',
        id: deckId,
      }),
    onSuccess: (data) => {
      void navigator.clipboard
        ?.writeText(data.shareString)
        .then(() => setShareNote(t('l7.decks.share.copied')))
        .catch(() => setShareNote(t('l7.decks.share.copyFailed')))
      if (!navigator.clipboard) {
        // Clipboard unavailable: log so the string is still reachable.
        console.log('[share] deck share string:', data.shareString)
        setShareNote(t('l7.decks.share.noClipboard'))
      }
      setTimeout(() => setShareNote(null), 6000)
    },
    onError: () => {
      setShareNote(t('l7.decks.exportFailed'))
      setTimeout(() => setShareNote(null), 6000)
    },
  })

  const decks = useQuery<{ decks: DeckInfo[] }>({
    queryKey: queryKeys.decks,
    queryFn: () =>
      apiGet<{ decks: DeckInfo[] }>('/api/decks', {
        offsetMinutes: new Date().getTimezoneOffset(),
      }),
  })
  const cards = useQuery<{ cards: CardRow[] }>({
    queryKey: ['cards', activeDeck, filterTags, filterState, sortOrder, sortLocale],
    queryFn: () => {
      const params = new URLSearchParams()
      if (activeDeck) params.set('deckId', String(activeDeck))
      if (filterTags) params.set('tags', filterTags)
      if (filterState !== '') params.set('state', filterState)
      if (sortOrder !== 'created') {
        params.set('sort', 'text')
        params.set('dir', sortOrder === 'text-desc' ? 'desc' : 'asc')
        params.set('locale', sortLocale || 'en')
      }
      return apiGet<{ cards: CardRow[] }>(`/api/cards?${params}`)
    },
  })

  const [selectedBox, setSelectedBox] = useState<number | undefined>(undefined)

  const leitnerBoxes: LeitnerBoxData[] = useMemo(() => {
    const counts = leitnerHistogram(cards.data?.cards ?? [])
    const titles = [
      t('l7.decks.box.1'),
      t('l7.decks.box.2'),
      t('l7.decks.box.3'),
      t('l7.decks.box.4'),
      t('l7.decks.box.5'),
    ]
    const intervals = [
      t('l7.decks.interval.d1'),
      t('l7.decks.interval.d3', { days: 3 }),
      t('l7.decks.interval.d7', { days: 7 }),
      t('l7.decks.interval.d14', { days: 14 }),
      t('l7.decks.interval.d30', { n: 30 }),
    ]
    const retentions = [0.65, 0.75, 0.85, 0.92, 0.98]

    return counts.map((count, i) => ({
      level: i + 1,
      title: titles[i] ?? `Box ${i + 1}`,
      count,
      interval: intervals[i] ?? '—',
      estimatedRetention: retentions[i],
    }))
  }, [cards.data?.cards, t])

  const displayedCards = useMemo(() => {
    const list = cards.data?.cards ?? []
    if (!selectedBox) return list
    return list.filter((c) => leitnerBox(c) === selectedBox)
  }, [cards.data?.cards, selectedBox])

  const createDeck = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deck'),
    mutationFn: () => apiSend('/api/decks', 'POST', { name: newDeckName }),
    onSuccess: () => {
      // A deck is created here, which is why the event lives here and not in the ingest studios:
      // those add cards to a deck that already exists.
      void trackEvent('deck.created', '/decks', { source: 'manual' })
      setNewDeckName('')
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
    },
  })
  const [optionsDeckId, setOptionsDeckId] = useState<number | null>(null)
  const locale = useStoredSetting<string>('language.locale')
  // Pausing a deck until a day (spec 10.35 CFD-001): the dialog names the deck and asks for the day
  // it comes back. The pause writes nothing to a card, so there is no confirmation for a data change.
  const [pauseFor, setPauseFor] = useState<{ id: number; name: string } | null>(null)
  const [pauseUntil, setPauseUntil] = useState('')
  // What the reader has typed so far, so a half-typed day is not thrown away mid-keystroke.
  const [pauseUntilText, setPauseUntilText] = useState('')
  const pauseUntilPickerRef = useRef<HTMLInputElement>(null)
  const [pauseNote, setPauseNote] = useState<string | null>(null)
  const optionsLabel = useAppTranslator(locale).t('l6.deckOptions.button')
  const optionsDeck = decks.data?.decks?.find((d) => d.id === optionsDeckId) ?? null
  const patchDeck = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deck'),
    mutationFn: (payload: {
      id: number
      desiredRetention?: number | null
      delayedFeedback?: boolean
    }) =>
      apiSend(`/api/decks/${payload.id}`, 'PATCH', {
        desiredRetention: payload.desiredRetention,
        delayedFeedback: payload.delayedFeedback,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
    },
  })
  const optimizeDeck = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deck'),
    mutationFn: (payload: { deckId: number; mode: 'optimize' | 'reset' }) =>
      apiSend<{
        ok: boolean
        mode: string
        optimization?: { status: string; sampleCount: number; minRequired: number }
      }>('/api/fsrs/optimize', 'POST', payload),
    onSuccess: (res) => {
      if (res.mode === 'optimize' && res.optimization?.status === 'insufficient_data') {
        setDeckFsrsNote(
          t('l7.decks.fsrs.needMore', {
            min: res.optimization.minRequired,
            count: res.optimization.sampleCount,
          }),
        )
      } else if (res.mode === 'reset') {
        setDeckFsrsNote(t('l7.decks.fsrs.reset'))
      } else {
        setDeckFsrsNote(t('l7.decks.fsrs.updated'))
      }
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
    },
  })
  const [deckFsrsNote, setDeckFsrsNote] = useState<string | null>(null)
  const selectedDeckObj = useMemo(
    () => decks.data?.decks?.find((d) => d.id === activeDeck) ?? null,
    [decks.data, activeDeck],
  )
  const deleteDeck = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deck'),
    mutationFn: (id: number) => apiSend(`/api/decks/${id}`, 'DELETE'),
    onSuccess: () => {
      setActiveDeck(null)
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
    },
  })
  const deleteCard = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deck'),
    mutationFn: (id: number) => apiSend(`/api/cards/${id}`, 'DELETE'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['cards'] }),
  })
  // A pause and an early end both only move `decks.paused_until`, so the deck list is all that has to
  // be re-read; the cards are untouched by design.
  const pauseDeck = useMutation({
    mutationFn: (payload: { id: number; until: string }) =>
      apiSend(`/api/decks/${payload.id}/pause`, 'POST', pauseBody(payload.until)),
    onSuccess: () => {
      setPauseFor(null)
      setPauseUntil('')
      setPauseNote(null)
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
    },
    onError: () => setPauseNote(t('l11b.pause.failed')),
  })
  const endPause = useMutation({
    mutationFn: (id: number) => apiSend(`/api/decks/${id}/pause`, 'DELETE'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.decks }),
    onError: () => setPauseNote(t('l11b.pause.endFailed')),
  })

  /**
   * A deck the app created for a studio stores an id; the name a person reads comes from the
   * catalog, so the same row is "Self Explanation" in English and its own name in Arabic. A deck
   * the learner named has no key and is shown exactly as they typed it.
   */
  const deckLabel = (name: string) => {
    // Literal calls, because the subset generator cannot see a key that arrives through a lookup and
    // these two names were dropped from the surface it built.
    switch (name) {
      case 'self-explanation':
      case 'Self Explanation':
        return t('l7.decks.system.selfExplanation')
      case 'dual-coding':
      case 'Dual Coding':
        return t('l7.decks.system.dualCoding')
      default:
        return name
    }
  }
  const deckName = (id: number) =>
    deckLabel(decks.data?.decks?.find((d) => d.id === id)?.name ?? `deck ${id}`)
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['cards'] })
    void qc.invalidateQueries({ queryKey: queryKeys.decks })
  }

  if (decks.isError) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('l7.decks.title')} />
        <LoadFailure
          error={decks.error}
          what={t('l7.decks.title')}
          onRetry={() => void decks.refetch()}
        />
      </div>
    )
  }

  if (!decks.data) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t('l7.decks.loading')}>
        <PageHeader title={t('l7.decks.title')} />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="panel space-y-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    )
  }

  /** A filtered, empty card list is a different screen from a deck with nothing in it yet. */
  const hasCardFilters = filterTags.trim() !== '' || filterState !== '' || selectedBox !== undefined

  return (
    // Entrance choreography: header (beat 0), deck rail (beat 1) and card
    // browser (beat 2) rise + fade in on the clay spring (`staggerDelay`,
    // total <300ms; motion law: transform/opacity only, gated by `motionOK`);
    // the deck chips cascade via Stagger. SSR renders the final state; the
    // animations are client-only, so hydration output is unchanged. Error
    // callout and loading skeleton branches above stay instant.
    <div className="space-y-4">
      <MotionSurface id="decks.page">
        <PageHeader
          title={t('l7.decks.title')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {/* The card browser (spec 10.17) is reached from here, not from the nav. */}
              <Link
                className="btn-ghost border border-neutral-700 px-3 py-2 text-sm rounded-lg"
                href="/cards"
              >
                {t('cards.browser.title')}
              </Link>
              {/* The print sheet (/print) prints the selected deck or cards; it was not reachable from here. */}
              <Link
                className="btn-ghost border border-neutral-700 px-3 py-2 text-sm rounded-lg"
                href="/print"
              >
                {t('l11b.print.menu')}
              </Link>
              <Button
                variant="primary"
                onClick={() => setEditing('new')}
                disabled={!activeDeck}
                aria-describedby={activeDeck ? undefined : 'decks-select-hint'}
              >
                <Plus className="h-4 w-4" /> {t('l7.decks.newCard')}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setAiOpen(true)}
                disabled={!activeDeck}
                aria-describedby={activeDeck ? undefined : 'decks-select-hint'}
              >
                <Wand2 className="h-4 w-4" /> {t('l7.decks.aiGenerate')}
              </Button>
              <Menu
                label={t('l7.decks.tools.more')}
                disabled={!activeDeck}
                items={[
                  {
                    label: t('l11b.replace.menu'),
                    icon: <Replace className="h-4 w-4" />,
                    onSelect: () => setReplaceOpen(true),
                  },
                  {
                    label: t('l7.decks.tools.bulk'),
                    icon: <FilePlus2 className="h-4 w-4" />,
                    onSelect: () => setBulkOpen(true),
                  },
                  {
                    label: t('l7.decks.tools.doctor'),
                    icon: <Stethoscope className="h-4 w-4 text-ac-text" />,
                    onSelect: () => setDoctorDeckId(activeDeck),
                  },
                  {
                    label: t('l7.decks.tools.interleave'),
                    icon: <Shuffle className="h-4 w-4 text-status-success-text" />,
                    onSelect: () => setInterleaveOpen(true),
                  },
                  {
                    label: t('l11b.print.menu'),
                    icon: <Printer className="h-4 w-4" />,
                    onSelect: () => router.push(`/print?deckId=${activeDeck}`),
                  },
                  {
                    label: t('l7.decks.tools.workload'),
                    icon: <Gauge className="h-4 w-4 text-status-info-text" />,
                    onSelect: () => router.push('/workload'),
                  },
                ]}
              >
                {t('l7.decks.tools')}
              </Menu>
            </div>
          }
        />
        {!activeDeck && (
          <p id="decks-select-hint" className="mt-2 text-sm text-secondary">
            {t('l7.decks.selectHint')}
          </p>
        )}
      </MotionSurface>

      {/* vacation mode (spec 10.48 VAC-001) — one switch over every deck */}
      <MotionSurface id="decks.page" delayS={staggerDelay(1)}>
        <VacationSwitch />
      </MotionSurface>

      {/* deck rail — entrance beat 1 */}
      <MotionSurface id="decks.page" delayS={staggerDelay(1)} className="panel space-y-3">
        <div className="flex gap-2">
          <input
            className="input"
            placeholder={t('l7.decks.newDeckPlaceholder')}
            value={newDeckName}
            onChange={(e) => setNewDeckName(e.target.value)}
          />
          <Button
            variant="primary"
            disabled={!newDeckName.trim() || createDeck.isPending}
            onClick={() => createDeck.mutate()}
          >
            {t('l7.decks.create')}
          </Button>
        </div>
        {/* Deck chips cascade in (40ms steps, capped <300ms); StaggerItem is
            the flex child so wrapping/spacing are unchanged. Decks created or
            deleted later mount straight into the settled `visible` state. */}
        <MotionSurface id="decks.page.list" className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setActiveDeck(null)
              setDeckFsrsNote(null)
            }}
            className={`rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 ${
              activeDeck === null
                ? 'border-indigo-500 bg-indigo-600/10 text-ac-text dark:text-indigo-300'
                : 'border-(--glass-border) bg-white/70 dark:bg-(--glass-bg) text-secondary'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden /> {t('l7.decks.allDecks')}
          </button>
          {(decks.data?.decks ?? []).map((d, deckIdx) => (
            <MotionItem
              key={d.id}
              index={deckIdx + 1}
              className={`group flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                activeDeck === d.id
                  ? 'border-indigo-500 bg-indigo-600/10 text-ac-text dark:text-indigo-300'
                  : 'border-(--glass-border) bg-white/70 dark:bg-(--glass-bg) text-secondary'
              }`}
            >
              <button
                className="inline-flex items-center text-start focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none rounded [@media(pointer:coarse)]:min-h-11"
                onClick={() => {
                  setActiveDeck(d.id)
                  setDeckFsrsNote(null)
                }}
              >
                {d.color ? (
                  <span
                    aria-hidden
                    className={`me-1.5 inline-block h-2.5 w-2.5 rounded-full ${deckColorChip(d.color)}`}
                  />
                ) : null}
                {d.emoji} {deckLabel(d.name)}
                {/* A deck whose counts have not arrived has nothing to say here; the row showed
                    "/ due" until the numbers landed. */}
                {typeof d.due === 'number' && typeof d.total === 'number' ? (
                  <span className="ms-2 text-xs text-tertiary">
                    <bdi dir="ltr">
                      {d.due}/{d.total}
                    </bdi>{' '}
                    {t('l7.decks.due')}
                  </span>
                ) : null}
                {d.desiredRetention !== null && (
                  <span className="ms-1.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-xs text-ac-text dark:text-indigo-400">
                    {formatAppPercent(d.desiredRetention)}
                  </span>
                )}
                {d.dailyGoal ? (
                  <span
                    className="ms-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-xs text-status-warning-text"
                    title={t('l11b.goal.rowTitle')}
                  >
                    <GoalRing
                      done={d.reviewsToday ?? 0}
                      goal={d.dailyGoal}
                      label={t('l11b.goal.rowTitle')}
                    />
                    <bdi dir="ltr">
                      {d.reviewsToday ?? 0}/{d.dailyGoal}
                    </bdi>
                  </span>
                ) : null}
                {d.hasCustomWeights && (
                  <span className="ms-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-xs text-status-success-text">
                    21w
                  </span>
                )}
                {d.delayedFeedback && (
                  <span
                    className="ms-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-xs text-status-warning-text"
                    title={t('l7.decks.delayedFeedback')}
                  >
                    <Hourglass className="h-3.5 w-3.5" aria-hidden /> {t('l7.decks.blindChip')}
                  </span>
                )}
                {d.pausedUntil && (
                  <span
                    className="ms-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-xs text-status-info-text"
                    title={t('l11b.pause.body')}
                  >
                    <Pause className="h-3.5 w-3.5" aria-hidden />{' '}
                    {t('l11b.pause.badge', { date: d.pausedUntil })}
                  </span>
                )}
              </button>
              <IconButton
                label={d.pausedUntil ? t('l11b.pause.end') : t('l11b.pause.button')}
                onClick={() => {
                  setPauseNote(null)
                  if (d.pausedUntil) endPause.mutate(d.id)
                  else {
                    setPauseUntil('')
                    setPauseFor({ id: d.id, name: d.name })
                  }
                }}
                className="hover:text-status-info-text"
              >
                {d.pausedUntil ? (
                  <Play className="h-3.5 w-3.5" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </IconButton>
              <IconButton
                label="Delete deck"
                onClick={() => setConfirmAction({ kind: 'deck', id: d.id, name: d.name })}
                className="hover:text-danger-text"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </IconButton>
            </MotionItem>
          ))}
        </MotionSurface>

        {selectedDeckObj && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)">
            <DeckExportToggle
              deckId={selectedDeckObj.id}
              exportable={(selectedDeckObj as { exportable?: boolean }).exportable !== false}
              onChanged={() => void decks.refetch()}
            />
            <span className="font-medium text-secondary">{t('l7.decks.fsrsPreset')}</span>
            <SelectField
              label={t('l7.decks.retention')}
              className="w-40"
              title={t('l7.decks.fsrsPresetTitle')}
              value={
                selectedDeckObj.desiredRetention === null
                  ? 'inherit'
                  : String(Math.round(selectedDeckObj.desiredRetention * 100))
              }
              onChange={(e) => {
                const val = e.target.value
                patchDeck.mutate({
                  id: selectedDeckObj.id,
                  desiredRetention: val === 'inherit' ? null : Number(val) / 100,
                })
              }}
            >
              <option value="inherit">{t('l7.decks.globalDefault')}</option>
              {[80, 85, 88, 90, 92, 95].map((pct) => (
                <option key={pct} value={String(pct)}>
                  {pct}%
                </option>
              ))}
            </SelectField>
            <DeckResetSettings deckId={selectedDeckObj.id} onChanged={invalidate} />
            <DeckColorPicker
              deckId={selectedDeckObj.id}
              color={selectedDeckObj.color ?? null}
              onChanged={invalidate}
            />
            <DeckPresetControls
              deckId={selectedDeckObj.id}
              deckOptions={deckOptionsOf(selectedDeckObj)}
              presetId={selectedDeckObj.presetId ?? null}
              onChanged={invalidate}
            />
            <DeckResetSettings deckId={selectedDeckObj.id} onChanged={() => void decks.refetch()} />
            <Button variant="secondary" onClick={() => setOptionsDeckId(selectedDeckObj.id)}>
              <SlidersHorizontal className="h-4 w-4" aria-hidden /> {optionsLabel}
            </Button>
            <Toggle
              className="max-w-56"
              label="Delayed feedback"
              description="Grade blind; misses return for restudy next session."
              checked={selectedDeckObj.delayedFeedback}
              onChange={(checked) =>
                patchDeck.mutate({ id: selectedDeckObj.id, delayedFeedback: checked })
              }
            />
            <Button
              variant="ghost"
              className="py-1 text-xs"
              disabled={optimizeDeck.isPending}
              onClick={() => optimizeDeck.mutate({ deckId: selectedDeckObj.id, mode: 'optimize' })}
            >
              <Sparkles className="h-3.5 w-3.5" /> Optimize deck weights
            </Button>
            {selectedDeckObj.hasCustomWeights && (
              <Button
                variant="ghost"
                className="py-1 text-xs"
                disabled={optimizeDeck.isPending}
                onClick={() =>
                  setConfirmAction({
                    kind: 'weights',
                    id: selectedDeckObj.id,
                    name: selectedDeckObj.name,
                  })
                }
              >
                {t('l7.decks.resetWeights')}
              </Button>
            )}
            <Button
              variant="ghost"
              className="py-1 text-xs"
              disabled={shareDeck.isPending}
              title="Copy an lh-share/v1 string for this deck — import it on another device via Online → Import"
              onClick={() => shareDeck.mutate(selectedDeckObj.id)}
            >
              <Upload className="h-3.5 w-3.5" /> Share…
            </Button>
            {deckFsrsNote && <span className="text-tertiary">{deckFsrsNote}</span>}
            {shareNote && <span className="text-ac-text dark:text-indigo-300">{shareNote}</span>}
          </div>
        )}
      </MotionSurface>

      {/* browser — entrance beat 2 */}
      <MotionSurface id="decks.page" delayS={staggerDelay(2)} className="panel space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Layers className="h-4 w-4 text-tertiary" />
          <span className="text-sm font-medium">
            {activeDeck ? deckName(activeDeck) : t('l7.decks.allDecks')}
          </span>
          <input
            className="input max-w-[200px]"
            placeholder={t('l7.decks.tagFilter')}
            value={filterTags}
            onChange={(e) => setFilterTags(e.target.value)}
          />
          <SelectField
            label={t('l7.decks.state')}
            className="max-w-[180px]"
            value={filterState}
            onChange={(e) => setFilterState(e.target.value)}
          >
            <option value="">{t('l7.decks.state.any')}</option>
            <option value="0">{t('l7.decks.state.new')}</option>
            <option value="1">{t('l7.decks.state.learning')}</option>
            <option value="2">{t('l7.decks.state.review')}</option>
            <option value="3">{t('l7.decks.state.relearning')}</option>
          </SelectField>
          {/* The ordering rule is stated here, not left invisible: an order nobody can explain
              reads as a bug (spec 10.40 LCL-001 rule 1). */}
          <SelectField
            label={t('l7.decks.sort')}
            hint={t('l7.decks.sort.rule')}
            className="max-w-[240px]"
            title={t('l7.decks.sort.rule')}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'created' | 'text-asc' | 'text-desc')}
          >
            <option value="created">{t('l7.decks.sort.newest')}</option>
            <option value="text-asc">{t('l7.decks.sort.textAsc')}</option>
            <option value="text-desc">{t('l7.decks.sort.textDesc')}</option>
          </SelectField>
          {/* The count is this read. A failed read leaves it at zero, which reads as "your deck is
              empty" rather than "we could not read your cards", so it is not drawn at all. */}
          {cards.isError ? null : (
            <span className="ms-auto text-xs text-tertiary">
              {selectedBox
                ? t('l7.decks.count.box', {
                    shown: displayedCards.length,
                    total: cards.data?.cards?.length ?? 0,
                    box: selectedBox,
                  })
                : t('l7.decks.count.all', { count: cards.data?.cards?.length ?? 0 })}
            </span>
          )}
        </div>
        {cards.isError && (
          <LocalizedLoadFailure
            error={cards.error}
            what={t('failure.what.cards')}
            onRetry={() => void cards.refetch()}
          />
        )}
        {(cards.data?.cards?.length ?? 0) > 0 && (
          <LeitnerProgression
            boxes={leitnerBoxes}
            selectedLevel={selectedBox}
            onSelectBox={(lvl) => setSelectedBox((prev) => (prev === lvl ? undefined : lvl))}
          />
        )}
        {/* GSAP moment for this page: card rows rise in with a capped stagger
            when the browser list scrolls into view. */}
        <div
          ref={cardRowsRevealRef}
          className="divide-y divide-neutral-100 dark:divide-(--hub-panel-2)"
        >
          {displayedCards.map((card) => (
            <div
              key={card.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2.5 text-sm sm:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto_auto_auto]"
            >
              <BoxChip box={leitnerBox(card)} />
              {/* Narrow: the preview takes the middle column and wraps to two lines instead of
                  truncating to a stub; the meta (type, tags, due) drops to a second row. */}
              <span className="order-3 col-span-3 flex items-center gap-2 sm:order-none sm:col-span-1">
                <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs uppercase tracking-wide text-tertiary dark:bg-(--hub-panel-2)">
                  {card.type}
                </span>
                <CardNoteMark has={Boolean(card.note)} />
                <span className="text-xs text-tertiary sm:hidden">
                  {card.suspended ? 'suspended' : `due ${card.due.slice(0, 10)}`}
                </span>
              </span>
              <span className="min-w-0 line-clamp-2 sm:truncate sm:line-clamp-none">
                {cardPreview(card.content)}
              </span>
              <span className="hidden text-xs text-tertiary sm:inline">
                {card.tags.length ? card.tags.map((t) => `#${t}`).join(' ') : ''}
              </span>
              <span
                className={`hidden text-xs sm:inline ${card.suspended ? 'text-status-warning-text' : 'text-tertiary'}`}
              >
                {card.suspended ? 'suspended' : card.due.slice(0, 10)}
              </span>
              <span className="col-start-3 row-start-1 flex items-center sm:col-auto sm:row-auto sm:contents">
                <Button
                  variant="ghost"
                  className="px-2 py-1 [@media(pointer:coarse)]:min-w-11"
                  aria-label={`Edit card: ${cardPreview(card.content).slice(0, 40)}`}
                  onClick={() => setEditing(card)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  className="px-2 py-1 hover:text-danger-text [@media(pointer:coarse)]:min-w-11"
                  aria-label={`Delete card: ${cardPreview(card.content).slice(0, 40)}`}
                  onClick={() => setConfirmAction({ kind: 'card', id: card.id })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </span>
            </div>
          ))}
          {(cards.data?.cards?.length ?? 0) === 0 && (
            <EmptyState
              title={
                hasCardFilters ? t('l7.decks.empty.filtered.title') : t('l7.decks.empty.deck.title')
              }
              icon={<Layers className="h-8 w-8" />}
              action={
                hasCardFilters ? undefined : (
                  <Button variant="primary" onClick={() => setEditing('new')}>
                    <Plus className="h-4 w-4" /> {t('l7.decks.addFirst')}
                  </Button>
                )
              }
            >
              {hasCardFilters ? t('l7.decks.empty.filtered.body') : t('l7.decks.empty.deck.body')}
            </EmptyState>
          )}
        </div>
      </MotionSurface>

      {editing && activeDeck && (
        <CardEditorModal
          deckId={activeDeck}
          existing={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={invalidate}
        />
      )}
      {replaceOpen && activeDeck && (
        <BulkReplaceDialog
          deckId={activeDeck}
          onClose={() => setReplaceOpen(false)}
          onRan={invalidate}
        />
      )}
      {bulkOpen && activeDeck && (
        <BulkImportModal
          deckId={activeDeck}
          onClose={() => setBulkOpen(false)}
          onImported={invalidate}
        />
      )}
      {aiOpen && activeDeck && (
        <AiGenerateModal
          deckId={activeDeck}
          onClose={() => setAiOpen(false)}
          onGenerated={invalidate}
        />
      )}
      <DeckOptionsSheet
        open={optionsDeckId !== null}
        deckId={optionsDeckId}
        deckName={optionsDeckId ? deckName(optionsDeckId) : undefined}
        options={optionsDeck ? deckOptionsOf(optionsDeck) : null}
        onClose={() => setOptionsDeckId(null)}
        onSaved={invalidate}
      />
      <DeckDoctorSheet
        deckId={doctorDeckId}
        deckName={doctorDeckId ? deckName(doctorDeckId) : undefined}
        open={doctorDeckId !== null}
        onClose={() => setDoctorDeckId(null)}
        onApplied={invalidate}
      />
      <InterleavingSchedulerModal
        isOpen={interleaveOpen}
        onClose={() => setInterleaveOpen(false)}
      />

      <AlertDialog
        open={pauseFor !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPauseFor(null)
            setPauseUntil('')
            setPauseUntilText('')
            setPauseNote(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('l11b.pause.title', { name: pauseFor?.name ?? '' })}
            </AlertDialogTitle>
            <AlertDialogDescription>{t('l11b.pause.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1 py-2">
            <label className="text-sm text-secondary" htmlFor="deck-pause-until">
              {t('l11b.pause.until')}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="deck-pause-until"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={dayPlaceholder(locale)}
                className="panel-inset h-11 w-full px-2 text-sm"
                value={pauseUntilText}
                onChange={(e) => {
                  const typed = e.target.value
                  setPauseUntilText(typed)
                  setPauseUntil(readTypedDay(typed, locale) ?? '')
                }}
              />
              <button
                type="button"
                aria-label={t('l11b.pause.until')}
                className="panel-inset flex h-11 w-11 shrink-0 items-center justify-center"
                onClick={() => {
                  const picker = pauseUntilPickerRef.current as
                    (HTMLInputElement & { showPicker?: () => void }) | null
                  if (!picker) return
                  if (picker.showPicker) picker.showPicker()
                  else picker.click()
                }}
              >
                <CalendarDays className="h-4 w-4" aria-hidden />
              </button>
              <TemporalInput
                ref={pauseUntilPickerRef}
                type="date"
                aria-hidden
                tabIndex={-1}
                className="sr-only"
                value={pauseUntil}
                onChange={(e) => {
                  setPauseUntil(e.target.value)
                  setPauseUntilText(e.target.value ? displayDay(e.target.value, locale) : '')
                }}
              />
            </div>
            <p className="text-xs text-faint">{t('l11b.pause.openEnded')}</p>
            {pauseNote ? (
              <p role="alert" className="text-sm text-danger-text">
                {pauseNote}
              </p>
            ) : null}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('l11b.pause.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                if (!pauseFor) return
                if (!pauseUntil) {
                  e.preventDefault()
                  setPauseNote(t('l11b.pause.needDate'))
                  return
                }
                pauseDeck.mutate({ id: pauseFor.id, until: pauseUntil })
              }}
            >
              {t('l11b.pause.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction?.kind === 'card'
                ? t('l7.decks.confirm.deleteCard')
                : confirmAction?.kind === 'weights'
                  ? t('l7.decks.confirm.resetWeights')
                  : t('l7.decks.confirm.deleteDeck')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction?.kind === 'deck' &&
                t('l7.decks.confirm.deleteDeckBody', { name: confirmAction.name })}
              {confirmAction?.kind === 'card' && t('l7.decks.confirm.deleteCardBody')}
              {confirmAction?.kind === 'weights' &&
                t('l7.decks.confirm.resetWeightsBody', { name: confirmAction.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('l7.decks.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const action = confirmAction
                setConfirmAction(null)
                if (!action) return
                if (action.kind === 'deck') deleteDeck.mutate(action.id)
                else if (action.kind === 'card') deleteCard.mutate(action.id)
                else optimizeDeck.mutate({ deckId: action.id, mode: 'reset' })
              }}
              disabled={
                confirmAction?.kind === 'weights'
                  ? optimizeDeck.isPending
                  : confirmAction?.kind === 'deck'
                    ? deleteDeck.isPending
                    : deleteCard.isPending
              }
            >
              {confirmAction?.kind === 'weights'
                ? t('l7.decks.resetWeights')
                : t('l7.decks.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function cardPreview(content: CardContent): string {
  if (content.basic) return `${content.basic.front} → ${content.basic.back}`
  if (content.cloze) return content.cloze.text
  if (content.mcq) return content.mcq.question
  if (content.typein) return content.typein.question
  if (content.occlusion)
    return `occlusion · image ${content.occlusion.imageId} · ${content.occlusion.rects.length} rects`
  if (content.proof_step)
    return `${content.proof_step.theorem} — step ${content.proof_step.stepIndex + 1}`
  if (content.grammar) return `${content.grammar.sentence} [${content.grammar.pattern}]`
  if (content.matching) return `matching set · ${content.matching.pairs.length} pairs`
  return '(empty)'
}

// ─── Editor modal ───────────────────────────────────────────────────────────

function CardEditorModal({
  deckId,
  existing,
  onClose,
  onSaved,
}: {
  deckId: number
  existing: CardRow | null
  onClose: () => void
  onSaved: () => void
}) {
  const t = useT()
  const [type, setType] = useState<CardFormat>(existing?.type ?? 'basic')
  const [draft, setDraft] = useState<CardContent>(existing?.content ?? {})
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '))
  const [source, setSource] = useState(existing?.source ?? '')
  const [lint, setLint] = useState<LintResult[] | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  // The draft's key is per card, or per new-card session, so two open cards never share one
  // (CEU-001.1). The saved state is remembered as a fingerprint so an edit from another device
  // surfaces as a choice instead of a silent overwrite (CEU-001.3).
  const storageKey = draftKey(existing ? existing.id : 'new', deckId)
  const savedState = existing ? JSON.stringify(existing.content) : null
  const [offer, setOffer] = useState<{
    offer: 'none' | 'restore' | 'conflict'
    draft: CardDraft | null
  }>({ offer: 'none', draft: null })

  useEffect(() => {
    if (typeof window === 'undefined') return
    setOffer(draftOffer(window.localStorage, storageKey, savedState))
  }, [storageKey, savedState])

  // A draft exists only once the learner has written something. Saving on mount would leave a draft
  // behind just for opening a card, and the bar would then offer "unsaved work" that nobody wrote.
  const initialSnapshot = useRef<string | null>(null)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const snapshot = JSON.stringify({ type, content: draft, tags, source })
    if (initialSnapshot.current === null) {
      initialSnapshot.current = snapshot
      return
    }
    if (snapshot === initialSnapshot.current) return
    saveDraft(window.localStorage, storageKey, { type, content: draft, tags, source }, savedState)
  }, [storageKey, savedState, type, draft, tags, source])

  const save = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deck'),
    mutationFn: async () => {
      const payload = {
        deckId,
        type,
        content: draft,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        source: source || null,
      }
      return existing
        ? apiSend<{
            ok?: boolean
            error?: string
            code?: string
            issues?: string[]
            lint?: LintResult[]
          }>(`/api/cards/${existing.id}`, 'PATCH', payload)
        : apiSend<{
            ok?: boolean
            error?: string
            code?: string
            issues?: string[]
            lint?: LintResult[]
          }>('/api/cards', 'POST', payload)
    },
    onSuccess: (data) => {
      if (data.ok) {
        setLint(data.lint ?? [])
        setErrors([])
        if (typeof window !== 'undefined') clearDraft(window.localStorage, storageKey)
        setOffer({ offer: 'none', draft: null })
        onSaved()
      } else {
        const key = refusalKeyForCode(data.code, DECK_REFUSAL_KEYS)
        setErrors(data.issues ?? [key ? t(key) : t('l7.decks.error.save')])
      }
    },
  })

  const clientValidation = useMemo(() => validateCardContent(type, draft), [type, draft])

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="panel max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {existing ? t('l7.decks.editCard', { id: existing.id }) : t('l7.decks.newCard')}
          </h2>
          <Button
            variant="ghost"
            className="px-2"
            onClick={onClose}
            aria-label={t('l7.decks.closeDialog')}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {FORMATS.map((f) => (
            <button
              key={f}
              className={`rounded-lg border px-2.5 py-1 text-xs inline-flex items-center focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:px-3 ${type === f ? 'border-indigo-500 bg-indigo-600/10 text-indigo-300' : 'border-neutral-200 text-tertiary dark:border-(--hub-border)'}`}
              onClick={() => {
                setType(f)
                setDraft({})
              }}
            >
              {f}
            </button>
          ))}
        </div>

        {offer.offer !== 'none' && offer.draft ? (
          <CardDraftBar
            takenAt={offer.draft.takenAt}
            conflict={offer.offer === 'conflict'}
            onRestore={() => {
              const saved = offer.draft?.content as
                | { type?: CardFormat; content?: CardContent; tags?: string[]; source?: string }
                | undefined
              if (saved?.content) setDraft(saved.content)
              if (saved?.type) setType(saved.type)
              if (Array.isArray(saved?.tags)) setTags(saved.tags.join(', '))
              if (typeof saved?.source === 'string') setSource(saved.source)
              setOffer({ offer: 'none', draft: null })
            }}
            onDiscard={() => {
              if (typeof window !== 'undefined') clearDraft(window.localStorage, storageKey)
              setOffer({ offer: 'none', draft: null })
            }}
          />
        ) : null}

        <FormatEditor type={type} draft={draft} setDraft={setDraft} />

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="label mb-1">tags (comma-separated)</div>
            <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>
          <div>
            <div className="label mb-1">{t('l7.decks.source')}</div>
            <input
              className="input"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder={t('l7.decks.sourcePlaceholder')}
            />
          </div>
        </div>

        {errors.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-danger-text"
          >
            {errors.map((e, i) => (
              <div key={i}>{e}</div>
            ))}
          </div>
        )}
        {!clientValidation.ok && errors.length === 0 && (
          <div className="text-xs text-tertiary">
            {t('l7.decks.incomplete', { reason: clientValidation.errors[0] })}
          </div>
        )}

        {existing ? <CardNoteEditor cardId={existing.id} /> : null}

        {lint && <LintPanel lint={lint} />}

        {existing ? <CardVersions cardId={existing.id} onRestored={onSaved} /> : null}
        {existing ? <CardHistory cardId={existing.id} /> : null}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t('l7.decks.close')}
          </Button>
          <Button
            variant="primary"
            disabled={!clientValidation.ok || save.isPending}
            onClick={() => save.mutate()}
          >
            {existing ? t('l7.decks.saveChanges') : t('l7.decks.createCard')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function LintPanel({ lint }: { lint: LintResult[] }) {
  const t = useT()
  if (lint.length === 0) return null
  const sevColor: Record<LintResult['severity'], string> = {
    error: 'border-rose-500/40 bg-rose-500/10 text-danger-text',
    warn: 'border-amber-500/40 bg-amber-500/10 text-status-warning-text',
    info: 'border-neutral-500/30 bg-neutral-500/5 text-faint',
  }
  return (
    <div className="space-y-1.5">
      <div className="label">{t('l7.decks.linter')}</div>
      {lint.map((l, i) => (
        <div key={i} className={`rounded-lg border p-2 text-xs ${sevColor[l.severity]}`}>
          <span className="font-medium">{l.ruleId}</span> — {l.message}
          {l.suggestion && <div className="mt-0.5 opacity-70">{l.suggestion}</div>}
        </div>
      ))}
    </div>
  )
}

// ─── Per-format editors ─────────────────────────────────────────────────────

function FormatEditor({
  type,
  draft,
  setDraft,
}: {
  type: CardFormat
  draft: CardContent
  setDraft: (c: CardContent) => void
}) {
  const t = useT()
  const patch = (key: keyof CardContent, value: unknown) =>
    setDraft({ [key]: value } as CardContent)

  if (type === 'basic') {
    const v = draft.basic ?? { front: '', back: '' }
    return (
      <div className="space-y-2">
        <input
          className="input"
          placeholder={t('l7.decks.field.front')}
          value={v.front}
          onChange={(e) => patch('basic', { ...v, front: e.target.value })}
        />
        <input
          className="input"
          placeholder={t('l7.decks.field.back')}
          value={v.back}
          onChange={(e) => patch('basic', { ...v, back: e.target.value })}
        />
        <BasicImageAttach
          imageId={v.imageId}
          onChange={(imageId) => patch('basic', { ...v, imageId })}
        />
        <div>
          <textarea
            className="input min-h-[56px] text-sm"
            placeholder={t('l7.decks.field.variantsBasic')}
            value={(v.variants ?? []).join('\n')}
            onChange={(e) => {
              const variants = e.target.value
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean)
              patch('basic', { ...v, variants: variants.length ? variants : undefined })
            }}
          />
          <p className="mt-1 text-xs text-tertiary">
            {(v.variants?.length ?? 0) > 0
              ? t('l7.decks.variants.count', { count: v.variants!.length })
              : t('l7.decks.variants.hint')}
          </p>
        </div>
      </div>
    )
  }

  if (type === 'cloze') {
    const v = draft.cloze
    const parsed = v ? parseCloze(v.text) : null
    return (
      <div className="space-y-2">
        <textarea
          className="input min-h-[80px]"
          placeholder={t('l7.decks.field.clozeHint')}
          value={v?.text ?? ''}
          onChange={(e) => {
            const p = parseCloze(e.target.value)
            patch('cloze', { text: p.text, answers: p.answers, mode: p.mode })
          }}
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-(--hub-panel-2)">
            {'{{c1::answer}}'}
          </code>
          <span>mark each deletion; hint with {'{{c1::answer::hint}}'}</span>
          {parsed && <span>{t('l7.decks.cloze.detected', { count: parsed.answers.length })}</span>}
        </div>
        {v?.mode && (
          <div className="flex gap-2 text-xs">
            {(['basic', 'typein', 'enumeration'] as const).map((m) => (
              <button
                key={m}
                className={`rounded border px-2 py-1 inline-flex items-center focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:px-3 ${v.mode === m ? 'border-indigo-500 text-indigo-300' : 'border-neutral-200 text-tertiary dark:border-(--hub-border)'}`}
                onClick={() => patch('cloze', { ...v, mode: m })}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (type === 'mcq') {
    const v = draft.mcq ?? { question: '', options: ['', ''], correctIndex: 0 }
    return (
      <div className="space-y-2">
        <input
          className="input"
          placeholder={t('l7.decks.field.question')}
          value={v.question}
          onChange={(e) => patch('mcq', { ...v, question: e.target.value })}
        />
        {v.options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="radio"
                name="mcq-correct"
                checked={v.correctIndex === i}
                onChange={() => patch('mcq', { ...v, correctIndex: i })}
                title={t('l7.decks.field.correctAnswer')}
              />
            </label>
            <input
              className="input"
              placeholder={t('l7.decks.field.option', { letter: String.fromCharCode(65 + i) })}
              value={opt}
              onChange={(e) => {
                const options = [...v.options]
                options[i] = e.target.value
                patch('mcq', { ...v, options })
              }}
            />
            {v.options.length > 2 && (
              <Button
                variant="ghost"
                className="px-2"
                onClick={() =>
                  patch('mcq', {
                    ...v,
                    options: v.options.filter((_, j) => j !== i),
                    correctIndex: Math.min(v.correctIndex, v.options.length - 2),
                  })
                }
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ))}
        <Button variant="ghost" onClick={() => patch('mcq', { ...v, options: [...v.options, ''] })}>
          <Plus className="h-3.5 w-3.5" /> {t('l7.decks.addOption')}
        </Button>
        <input
          className="input"
          placeholder={t('l7.decks.field.rationale')}
          value={v.rationale ?? ''}
          onChange={(e) => patch('mcq', { ...v, rationale: e.target.value })}
        />
        <div>
          <textarea
            className="input min-h-[50px] text-sm"
            placeholder={t('l7.decks.field.variantsShort')}
            value={(v.variants ?? []).join('\n')}
            onChange={(e) => {
              const variants = e.target.value
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean)
              patch('mcq', { ...v, variants: variants.length ? variants : undefined })
            }}
          />
          <p className="mt-1 text-xs text-tertiary">
            {(v.variants?.length ?? 0) > 0
              ? `${v.variants!.length} alternate question phrasing(s) — rotated per review`
              : 'desirable difficulty: rotate how the question is framed'}
          </p>
        </div>
      </div>
    )
  }

  if (type === 'typein') {
    const v = draft.typein ?? { question: '', acceptedAnswers: [''] }
    return (
      <div className="space-y-2">
        <input
          className="input"
          placeholder={t('l7.decks.field.question')}
          value={v.question}
          onChange={(e) => patch('typein', { ...v, question: e.target.value })}
        />
        <input
          className="input"
          placeholder={t('l7.decks.field.accepted')}
          value={v.acceptedAnswers.join(', ')}
          onChange={(e) =>
            patch('typein', {
              ...v,
              acceptedAnswers: e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />
        <div>
          <textarea
            className="input min-h-[50px] text-sm"
            placeholder={t('l7.decks.field.variantsShort')}
            value={(v.variants ?? []).join('\n')}
            onChange={(e) => {
              const variants = e.target.value
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean)
              patch('typein', { ...v, variants: variants.length ? variants : undefined })
            }}
          />
          <p className="mt-1 text-xs text-tertiary">
            {(v.variants?.length ?? 0) > 0
              ? `${v.variants!.length} alternate question phrasing(s) — rotated per review`
              : 'desirable difficulty: rotate how the question is framed'}
          </p>
        </div>
      </div>
    )
  }

  if (type === 'occlusion') {
    return <OcclusionEditor draft={draft} setDraft={setDraft} />
  }

  if (type === 'proof_step') {
    const v = draft.proof_step ?? { theorem: '', proofSteps: [''], stepIndex: 0, justification: '' }
    return (
      <div className="space-y-2">
        <input
          className="input"
          placeholder={t('l7.decks.field.theorem')}
          value={v.theorem}
          onChange={(e) => patch('proof_step', { ...v, theorem: e.target.value })}
        />
        <textarea
          className="input min-h-[80px]"
          placeholder={t('l7.decks.field.proofSteps')}
          value={v.proofSteps.join('\n')}
          onChange={(e) => {
            const steps = e.target.value.split('\n')
            patch('proof_step', {
              ...v,
              proofSteps: steps,
              stepIndex: Math.min(v.stepIndex, Math.max(0, steps.length - 1)),
            })
          }}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <div className="label mb-1">asked step (0-based)</div>
            <input
              type="number"
              min={0}
              className="input"
              value={v.stepIndex}
              onChange={(e) => patch('proof_step', { ...v, stepIndex: Number(e.target.value) })}
            />
          </div>
          <div>
            <div className="label mb-1">justification (lemma name)</div>
            <input
              className="input"
              value={v.justification}
              onChange={(e) => patch('proof_step', { ...v, justification: e.target.value })}
            />
          </div>
        </div>
        <input
          className="input"
          placeholder={t('l7.decks.field.sourceLemma')}
          value={v.sourceLemma ?? ''}
          onChange={(e) => patch('proof_step', { ...v, sourceLemma: e.target.value })}
        />
      </div>
    )
  }

  if (type === 'grammar') {
    const v = draft.grammar ?? { sentence: '', pattern: '', target: '' }
    return (
      <div className="space-y-2">
        <input
          className="input"
          placeholder={t('l7.decks.field.exampleSentence')}
          value={v.sentence}
          onChange={(e) => patch('grammar', { ...v, sentence: e.target.value })}
        />
        <input
          className="input"
          placeholder={t('l7.decks.field.patternName')}
          value={v.pattern}
          onChange={(e) => patch('grammar', { ...v, pattern: e.target.value })}
        />
        <input
          className="input"
          placeholder={t('l7.decks.field.blankedWord')}
          value={v.target}
          onChange={(e) => patch('grammar', { ...v, target: e.target.value })}
        />
        <input
          className="input"
          placeholder={t('l7.decks.field.translation')}
          value={v.translation ?? ''}
          onChange={(e) => patch('grammar', { ...v, translation: e.target.value })}
        />
      </div>
    )
  }

  return <div className="text-sm text-tertiary">Pick a format.</div>
}

/**
 * The refusals these routes can name, in the person's language (#6445). The server's `code` is the
 * contract; its English `error` is not, and this page no longer renders it. An unmapped code reads
 * as the sentence the site already had.
 *
 * The name says KEY because `scripts/gen-surface-catalogs.mjs` reads a map of dotted strings by its
 * binding name; without it these keys reach no subset and the page paints the raw key.
 */
const DECK_REFUSAL_KEYS: Record<string, string | undefined> = {
  ai_provider_missing: 'l7.decks.error.generate.needsSetup',
  image_file_required: 'l7.decks.error.upload',
  image_type_unsupported: 'l7.decks.error.upload',
  image_too_large: 'l7.decks.error.upload.size',
}

// ─── Occlusion editor (upload → drag normalized rects) ──────────────────────

function OcclusionEditor({
  draft,
  setDraft,
}: {
  draft: CardContent
  setDraft: (c: CardContent) => void
}) {
  const t = useT()
  const occ = draft.occlusion
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [drawing, setDrawing] = useState<OcclusionRect | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const rects = occ?.rects ?? []

  const upload = async (file: File) => {
    setUploading(true)
    setUploadError(null)
    const form = new FormData()
    form.set('file', file)
    try {
      const data = await apiUpload<{
        ok?: boolean
        id?: number
        error?: string
        code?: string
        limitMb?: number
      }>('/api/images', form)
      if (data.ok && data.id) {
        setDraft({ occlusion: { imageId: data.id, rects: [] } })
      } else {
        const key = refusalKeyForCode(data.code, DECK_REFUSAL_KEYS)
        setUploadError(
          key
            ? t(key, data.limitMb === undefined ? {} : { limitMb: data.limitMb })
            : t('l7.decks.error.upload'),
        )
      }
    } catch (e) {
      // The refusal the server named ("that image is larger than 8 MB") is worth more than a
      // sentence that only says the upload did not go through. The cap rides with the refusal, so
      // the sentence states the limit the server enforced; a refusal that arrives without one falls
      // back to the sentence that names no number rather than showing a raw `{limitMb}`.
      const key = refusalKeyForCode(refusalCode(e), DECK_REFUSAL_KEYS)
      const limitMb = refusalNumber(e, 'limitMb')
      const named = key === 'l7.decks.error.upload.size' && limitMb === undefined
      setUploadError(
        key && !named
          ? t(key, limitMb === undefined ? {} : { limitMb })
          : t('l7.decks.error.upload'),
      )
    } finally {
      setUploading(false)
    }
  }

  const toNorm = (e: React.MouseEvent): { x: number; y: number } => {
    const box = containerRef.current!.getBoundingClientRect()
    return {
      x: Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (e.clientY - box.top) / box.height)),
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
        <Button variant="ghost" onClick={() => fileRef.current?.click()} disabled={uploading}>
          <Upload className="h-4 w-4" />{' '}
          {uploading ? 'uploading…' : occ ? 'replace image' : 'upload image'}
        </Button>
        {occ && (
          <span className="text-xs text-tertiary">
            image #{occ.imageId} — drag on the image to draw an occlusion rect
          </span>
        )}
        {uploadError && (
          <span role="alert" dir="auto" className="text-xs text-danger-text">
            {uploadError}
          </span>
        )}
      </div>

      {occ && (
        <>
          <div
            ref={containerRef}
            className="relative max-w-xl cursor-crosshair select-none overflow-hidden rounded-lg border border-neutral-200 dark:border-(--hub-border)"
            onMouseDown={(e) => {
              const start = toNorm(e)
              setDrawing({ id: `r${Date.now()}`, x: start.x, y: start.y, w: 0, h: 0 })
            }}
            onMouseMove={(e) => {
              if (!drawing) return
              const p = toNorm(e)
              setDrawing((d) =>
                d ? { ...d, w: Math.max(0, p.x - d.x), h: Math.max(0, p.y - d.y) } : d,
              )
            }}
            onMouseUp={() => {
              if (drawing && drawing.w > 0.01 && drawing.h > 0.01) {
                setDraft({ occlusion: { imageId: occ.imageId, rects: [...rects, drawing] } })
                setSelected(drawing.id)
              }
              setDrawing(null)
            }}
          >
            <img
              src={`/api/images/${occ.imageId}`}
              alt={t('l7.decks.occlusion.alt')}
              className="pointer-events-none block w-full"
              draggable={false}
            />
            {[...rects, ...(drawing ? [drawing] : [])].map((rect) => (
              <div
                key={rect.id}
                className={`absolute border ${selected === rect.id ? 'border-amber-400 bg-amber-500/20' : 'border-indigo-400 bg-indigo-500/20'}`}
                style={{
                  left: `${rect.x * 100}%`,
                  top: `${rect.y * 100}%`,
                  width: `${rect.w * 100}%`,
                  height: `${rect.h * 100}%`,
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelected(rect.id)
                }}
              />
            ))}
          </div>

          {rects.map((rect, i) => (
            <div key={rect.id} className="flex items-center gap-2 text-xs">
              <span className="text-tertiary">rect {i + 1}</span>
              <input
                className="input max-w-[200px]"
                placeholder={t('l7.decks.occlusion.label')}
                value={rect.label ?? ''}
                onChange={(e) => {
                  const next = rects.map((r) =>
                    r.id === rect.id ? { ...r, label: e.target.value } : r,
                  )
                  setDraft({ occlusion: { imageId: occ.imageId, rects: next } })
                }}
              />
              <span className="text-tertiary">
                x{rect.x.toFixed(2)} y{rect.y.toFixed(2)} w{rect.w.toFixed(2)} h{rect.h.toFixed(2)}
              </span>
              <Button
                variant="ghost"
                className="px-1 hover:text-danger-text"
                onClick={() =>
                  setDraft({
                    occlusion: {
                      imageId: occ.imageId,
                      rects: rects.filter((r) => r.id !== rect.id),
                    },
                  })
                }
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

// ─── Dual-coding image attach (basic cards) ─────────────────────────────────

/**
 * Attach a picture to a basic card's front (dual coding, Paivio): upload via
 * the shared /api/images endpoint, preview, remove.
 */
function BasicImageAttach({
  imageId,
  onChange,
}: {
  imageId: number | undefined
  onChange: (imageId: number | undefined) => void
}) {
  const t = useT()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = async (file: File) => {
    setUploading(true)
    setError(null)
    const form = new FormData()
    form.set('file', file)
    try {
      const data = await apiUpload<{
        ok?: boolean
        id?: number
        error?: string
        code?: string
        limitMb?: number
      }>('/api/images', form)
      if (data.ok && data.id) onChange(data.id)
      else {
        const key = refusalKeyForCode(data.code, DECK_REFUSAL_KEYS)
        setError(key ? t(key) : t('l7.decks.error.upload'))
      }
    } catch (e) {
      const key = refusalKeyForCode(refusalCode(e), DECK_REFUSAL_KEYS)
      setError(key ? t(key) : t('l7.decks.error.upload'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void upload(f)
            e.target.value = ''
          }}
        />
        <Button
          variant="ghost"
          className="text-xs"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="h-3.5 w-3.5" /> {imageId ? 'Replace image' : 'Attach image'}
        </Button>
        {imageId != null && (
          <Button
            variant="ghost"
            className="text-xs text-danger-text"
            onClick={() => onChange(undefined)}
          >
            <X className="h-3.5 w-3.5" /> Remove
          </Button>
        )}
        <span className="text-xs text-tertiary">
          {uploading ? 'uploading…' : 'dual coding — picture + words'}
        </span>
      </div>
      {imageId != null && (
        <img
          src={`/api/images/${imageId}`}
          alt={t('l7.decks.image.alt')}
          className="max-h-40 rounded-lg border border-neutral-200 dark:border-(--hub-border)"
        />
      )}
      {error && (
        <p role="alert" dir="auto" className="text-xs text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}

// ─── Bulk paste import ──────────────────────────────────────────────────────

function BulkImportModal({
  deckId,
  onClose,
  onImported,
}: {
  deckId: number
  onClose: () => void
  onImported: () => void
}) {
  const t = useT()
  const [text, setText] = useState('')
  const [result, setResult] = useState<string | null>(null)

  const parsed = useMemo(() => {
    const items: { type: CardFormat; content: CardContent }[] = []
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    for (const line of lines) {
      if (/\{\{c\d+::.*?\}\}/.test(line)) {
        const c = parseCloze(line)
        items.push({
          type: 'cloze',
          content: { cloze: { text: c.text, answers: c.answers, mode: c.mode } },
        })
        continue
      }
      const qa = line.match(
        /^(?:Q|question)\d*\s*[:.)]\s*(.+?)\s*(?:\||::)\s*(?:A|answer)?\d*\s*[:.)]?\s*(.+)$/i,
      )
      if (qa) {
        items.push({
          type: 'basic',
          content: { basic: { front: qa[1]!.trim(), back: qa[2]!.trim() } },
        })
        continue
      }
      const sep = line.includes('::') ? '::' : line.includes(' | ') ? ' | ' : null
      if (sep) {
        const idx = line.indexOf(sep)
        items.push({
          type: 'basic',
          content: {
            basic: { front: line.slice(0, idx).trim(), back: line.slice(idx + sep.length).trim() },
          },
        })
      }
    }
    return items
  }, [text])

  const importMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deck'),
    mutationFn: () =>
      apiSend<{ ok?: boolean; created?: number; rejected?: { index: number; issues: string[] }[] }>(
        '/api/cards?bulk=1',
        'PUT',
        { deckId, items: parsed },
      ),
    onSuccess: (data) => {
      if (data.ok) {
        setResult(
          `created ${data.created ?? 0} cards${data.rejected?.length ? `, ${data.rejected.length} rejected` : ''}`,
        )
        onImported()
      }
    },
  })

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="panel w-full max-w-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t('l7.decks.bulk.title')}</h2>
          <Button
            variant="ghost"
            className="px-2"
            onClick={onClose}
            aria-label={t('l7.decks.closeDialog')}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>
        <p className="text-xs text-tertiary">{t('l7.decks.bulk.help')}</p>
        <textarea
          className="input min-h-[200px] font-mono"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-tertiary">
            {t('l7.decks.bulk.detected', { count: parsed.length })}
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              disabled={parsed.length === 0 || importMutation.isPending}
              onClick={() => importMutation.mutate()}
            >
              {t('l7.decks.import')}
            </Button>
          </div>
        </div>
        {result && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs text-status-success-text">
            {result}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── AI generation (degrades gracefully) ────────────────────────────────────

function AiGenerateModal({
  deckId,
  onClose,
  onGenerated,
}: {
  deckId: number
  onClose: () => void
  onGenerated: () => void
}) {
  const t = useT()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [needsSetup, setNeedsSetup] = useState(false)
  // A refused AI request (plan limit) is its own named state, not "network error".
  const [limitError, setLimitError] = useState<unknown>(null)
  const [created, setCreated] = useState<number | null>(null)
  const { data: aiStatus } = useAiStatus()
  const manual = aiStatus?.configured === false

  // manual mode: validated transport cards → regular bulk insert (no AI in the loop)
  const insertManual = useMutation({
    mutationFn: async (cards: { text: string; answers: string[]; hint?: string }[]) => {
      const body = await apiSend<{ ok?: boolean; created?: number; error?: string }>(
        '/api/cards?bulk=1',
        'PUT',
        {
          deckId,
          items: cards.map((c) => ({
            type: 'cloze',
            content: { cloze: { text: c.text, answers: c.answers, mode: 'basic', hint: c.hint } },
            tags: ['cloze', 'manual'],
            source: 'manual',
          })),
        },
      )
      if (!body.ok) throw new Error(body.error ?? 'saving cards failed')
      return body.created ?? 0 // the bulk route returns a count (ids are in cardIds)
    },
    onSuccess: (n) => {
      setCreated(n)
      setError(null)
      onGenerated()
    },
    onError: (e) => setError(writeFailureText(e, 'failure.what.deckChange')),
  })

  const generate = useMutation({
    mutationFn: () =>
      apiSend<{
        ok?: boolean
        cards?: number[]
        error?: string
        code?: string
        needsSetup?: boolean
      }>('/api/ai/generate', 'POST', {
        kind: 'cloze',
        payload: { text, deckId },
      }),
    onSuccess: (data) => {
      setLimitError(null)
      if (data.ok && data.cards) {
        setCreated(data.cards.length)
        setError(null)
        onGenerated()
      } else {
        const key = refusalKeyForCode(data.code, DECK_REFUSAL_KEYS)
        setError(key ? t(key) : t('l7.decks.error.generate'))
        setNeedsSetup(Boolean(data.needsSetup))
      }
    },
    onError: (e) => {
      if (planLimitRefusal(e)) {
        setLimitError(e)
        setError(null)
      } else {
        setLimitError(null)
        const code = refusalCode(e)
        const key = refusalKeyForCode(code, DECK_REFUSAL_KEYS)
        setError(key ? t(key) : t('l7.decks.error.network'))
        // A missing provider is a setup problem, not a network one, and the manual prompt flow
        // works without one - so the refusal keeps that route open.
        if (code === 'ai_provider_missing') setNeedsSetup(true)
      }
    },
  })

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="panel w-full max-w-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="h-4 w-4 text-status-warning-text" /> {t('l7.decks.ai.title')}
          </h2>
          <Button
            variant="ghost"
            className="px-2"
            onClick={onClose}
            aria-label={t('l7.decks.closeDialog')}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>
        <p className="text-xs text-tertiary">{t('l7.decks.ai.desc')}</p>
        <textarea
          className="input min-h-[180px]"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('l7.decks.ai.placeholder')}
        />
        {manual ? (
          <>
            <TransportPanel
              feature="cloze-generator"
              params={{ text: text.slice(0, 4000) }}
              onValidated={(data) =>
                insertManual.mutate(
                  (data as { cards: { text: string; answers: string[]; hint?: string }[] }).cards,
                )
              }
            />
            <p className="text-xs text-tertiary">
              Manual mode: no AI configured. Copy the envelope into any chatbot and paste the reply
              — or use “Bulk paste” in the deck to add cards by hand.
            </p>
          </>
        ) : (
          <>
            {limitError !== null && <PlanLimitNotice error={limitError} />}
            {error && (
              <div
                dir="auto"
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-status-warning-text"
              >
                {needsSetup ? (
                  <>
                    {error}{' '}
                    <a href="/settings" className="underline">
                      Configure AI in Settings
                    </a>{' '}
                    — or use “Bulk paste” for manual import.
                  </>
                ) : (
                  error
                )}
              </div>
            )}
            {created !== null && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs text-status-success-text">
                {created} cards created
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
              <Button
                variant="primary"
                disabled={!text.trim() || generate.isPending}
                onClick={() => generate.mutate()}
              >
                {generate.isPending ? t('l7.decks.ai.generating') : t('l7.decks.ai.generate')}
              </Button>
            </div>
          </>
        )}
        {created !== null && manual && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs text-status-success-text">
            {created} cards created
          </div>
        )}
        {manual && (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
