'use client'

/**
 * /arena-3d — the 3D Review Arena.
 *
 * A review session dressed as a colosseum duel. The queue comes from the
 * REAL review pipeline (GET /api/arena reuses buildSession over due cards);
 * every grade runs the canonical executeReview() on the server at settlement
 * (POST /api/arena), so FSRS scheduling, revlog, streaks and mastery update
 * exactly as in the normal review flow. The arena adds a thin motivational
 * layer on top — guardian, strikes, shield, combo — whose rewards are
 * recomputed server-side from the raw grade log and capped by the engine.
 *
 * The 3D canvas is decorative: the full session is playable from the DOM
 * HUD, and reduced-motion / e-ink users get the DOM version only (motion
 * law). The guardian's HP bar is the session queue rendered as progress —
 * the arena never invents a separate economy.
 */
import { formatAppPercent } from '@/lib/format'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import dynamic from 'next/dynamic'
import { Coins, Flame, Heart, RotateCcw, Shield, Swords, Trophy } from 'lucide-react'
import type { IntervalParts } from '@learning-hub/core/fsrs'
import {
  ARENA_FORMAT_INFO,
  ARENA_MODIFIER_INFO,
  BOSS_CHALLENGE_THRESHOLD,
  BOSS_PHASE_INFO,
  GUARDIANS,
  applyGrade,
  arenaAchievementLabelKey,
  arenaModifierForDate,
  buildArenaSummary,
  createArenaSession,
  guardianForRun,
  type ArenaChallenge,
  type ArenaConfig,
  type ArenaModifier,
  type ArenaState,
  type GuardianArchetype,
} from '@learning-hub/core/arena'
import type { CardContent, CardFormat, Grade } from '@learning-hub/core/types'
import { type Translator } from '@learning-hub/core/i18n/index'
import { formatIntervalParts } from '@/lib/interval-label'
import { apiGet, apiSend } from '@/lib/transport'
import { useReducedMotion } from '@/lib/useReducedMotion'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  PageHeader,
  Panel,
  ProgressBar,
  Skeleton,
  useToast,
} from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { ArenaCoachMarks, ArenaCoachReopenButton } from '@/components/arena/ArenaCoachMarks'
import { ArenaProgressPanel } from '@/components/arena/ArenaProgressPanel'
import { RunEstimateLine } from '@/components/arena/RunEstimateLine'
import { CopyRunSummary } from '@/components/arena/CopyRunSummary'
import { NemesisPanel } from '@/components/arena/NemesisPanel'
import { ArenaExportButtons } from '@/components/arena/ArenaExportButtons'
import { ChipPicker } from '@/components/ui/chip-picker'
import type { ArenaCanvasHandle } from '@/ui/ArenaCanvas'
import { useAppTranslator } from '@/lib/use-app-translator'
import './arena-3d-lane-catalogs'

const ArenaCanvas = dynamic(() => import('@/ui/ArenaCanvas').then((m) => m.ArenaCanvas), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center text-sm text-faint">
      Summoning the arena…
    </div>
  ),
})

// ─── Types ──────────────────────────────────────────────────────────────────

interface ArenaCard {
  id: number
  deckId: number
  type: CardFormat
  content: CardContent
  tags: string[]
  due: string
  previews?: Record<Grade, string>
  /** The same intervals as data, so the badge follows the reader's locale (#3222). */
  intervals?: Partial<Record<Grade, IntervalParts>>
}

interface DeckInfo {
  id: number
  name: string
  emoji: string | null
  due?: number
}

interface SessionPayload {
  ok: boolean
  /** Server-issued run identity — settlement is bound to this run. */
  runId: string | null
  cards: ArenaCard[]
  limit: number
  /** True when this queue is a weak-card drill from a settled run. */
  drill?: boolean
  /** True when the rematch run had no weak cards — nothing to drill. */
  drillEmpty?: boolean
  config: ArenaConfig
  guardian: {
    archetype: GuardianArchetype
    name: string
    tagline: string
    boss: boolean
  }
  /** The daily rule twist this run was issued under (server-authoritative). */
  modifier?: { key: ArenaModifier; name: string; description: string } | null
}

interface ScheduleEntry {
  cardId: number
  due: string
  state: number
  reps: number
  xpEarned: number
}

interface SettlementResponse {
  ok: boolean
  schedule?: ScheduleEntry[]
  summary: {
    result: 'victory' | 'defeat'
    rounds: number
    correct: number
    accuracy: number
    bestCombo: number
    crits: number
    score: number
    coins: number
    xp: number
  }
  reviewXp: number
  coinsAwarded: number
  coinBalance: number
  achievements: string[]
  streak: { current: number; best: number } | null
  /** Present when this run drilled an earlier settled run's weak cards. */
  drill?: {
    sourceRunId: string
    compared: number
    improved: number
    steady: number
    slipped: number
  } | null
}

type Phase = 'setup' | 'loading' | 'fighting' | 'settling' | 'results'

interface ArenaStats {
  runs: number
  victories: number
  defeats: number
  winRate: number
  rounds: number
  correct: number
  accuracy: number
  bestCombo: number
  bestScore: number
  totalCoins: number
  totalXp: number
  winStreak: number
}

interface ArenaRunRow {
  id: number
  result: 'victory' | 'defeat'
  rounds: number
  correct: number
  bestCombo: number
  score: number
  coins: number
  xp: number
  createdAt: string
}

interface HistoryPayload {
  ok: boolean
  stats: ArenaStats
  pace?: { sampleRuns: number; medianMsPerCard: number | null }
  runs: ArenaRunRow[]
  /** Highest-scoring run on the books (the rival ghost), null when none. */
  bestRunId: number | null
  trial: {
    weekKey: string
    key: string
    name: string
    description: string
    target: number
    progress: number
    done: boolean
  }
  perGuardian: Array<{
    archetype: GuardianArchetype
    runs: number
    victories: number
    winRate: number
    rounds: number
    correct: number
    accuracy: number
    bestCombo: number
    bestScore: number
    bossWins: number
  }>
  trend: Array<{
    runId: string
    accuracy: number
    result: 'victory' | 'defeat'
    createdAt: string
  }>
  insight: { direction: 'up' | 'down' | 'flat' | null; deltaPercent: number }
  perDeck: Array<{
    deckId: number
    name: string
    emoji: string | null
    runs: number
    victories: number
    winRate: number
    rounds: number
    correct: number
    accuracy: number
    bestCombo: number
    bestScore: number
  }>
}

interface RunDetailPayload {
  ok: boolean
  run: ArenaRunRow
  settledAt: string | null
  rounds: Array<{
    round: number
    cardId: number
    grade: number
    confidence: number
    timeMs: number
  }>
  cards: Array<{ id: number; content: ArenaCard['content'] | null }>
  /** Cumulative score after each round, replayed server-side. */
  scoreSeries: number[]
}

const GRADE_BUTTONS: { grade: Grade; labelKey: string }[] = [
  { grade: 1, labelKey: 'arena.grade.again' },
  { grade: 2, labelKey: 'arena.grade.hard' },
  { grade: 3, labelKey: 'arena.grade.good' },
  { grade: 4, labelKey: 'arena.grade.easy' },
]

const CHALLENGE_OPTIONS = ['5', '10', '15', '20'] as const
const DEFAULT_CHALLENGES = '10'

const GRADE_LABEL: Record<number, string> = {
  1: 'arena.grade.again',
  2: 'arena.grade.hard',
  3: 'arena.grade.good',
  4: 'arena.grade.easy',
}
const GRADE_TONE: Record<number, 'danger' | 'warning' | 'accent' | 'success'> = {
  1: 'danger',
  2: 'warning',
  3: 'accent',
  4: 'success',
}

function stateLabelKey(state: number): string {
  return state in STATE_LABEL ? STATE_LABEL[state]! : 'arena.state.review'
}

const STATE_LABEL: Record<number, string> = {
  0: 'arena.state.new',
  1: 'arena.state.learning',
  2: 'arena.state.review',
  3: 'arena.state.relearning',
}

/** Compact "in 5m / in 2d" style label for a due timestamp. */
function dueLabel(dueIso: string, nowMs: number, t: Translator['t']): string {
  const diffMs = Date.parse(dueIso) - nowMs
  if (diffMs <= 0) return t('arena.due.now')
  const mins = Math.round(diffMs / 60_000)
  if (mins < 60) return t('arena.due.minutes', { count: mins })
  const hours = Math.round(mins / 60)
  if (hours < 48) return t('arena.due.hours', { count: hours })
  const days = Math.round(hours / 24)
  return t('arena.due.days', { count: days })
}

// ─── Card text extraction (mirrors the review page's voice helpers) ─────────

function cardFront(card: ArenaCard): string {
  if (card.content.basic) return card.content.basic.front
  if (card.content.exercise?.prompt) return card.content.exercise.prompt
  if (card.content.typein?.question) return card.content.typein.question
  if (card.content.cloze?.text) return card.content.cloze.text
  if (card.content.mcq?.question) return card.content.mcq.question
  return 'Review item'
}

/** Front text from a raw content payload (run-detail view, cards may be gone). */
function contentFront(content: ArenaCard['content'] | null): string {
  if (!content) return 'Card removed from the collection'
  if (content.basic) return content.basic.front
  if (content.exercise?.prompt) return content.exercise.prompt
  if (content.typein?.question) return content.typein.question
  if (content.cloze?.text) return content.cloze.text
  if (content.mcq?.question) return content.mcq.question
  return 'Review item'
}

function cardBack(card: ArenaCard): string {
  if (card.content.basic) return card.content.basic.back
  if (card.content.typein) return card.content.typein.acceptedAnswers.join(' · ')
  if (card.content.mcq) return card.content.mcq.options[card.content.mcq.correctIndex] ?? ''
  if (card.content.cloze) return card.content.cloze.answers.join(' · ')
  return ''
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function Arena3DPage() {
  // Named `tr`, not `t`: this file already binds `t` three times (a timer handle at :367 and the
  // two trend maps at :933 and :941), and renaming those to free a two-letter name is a riskier
  // edit than picking a name the file does not use.
  const tr = useAppTranslator().t
  const reducedMotion = useReducedMotion()
  const { toast } = useToast()
  const arenaHandle = useRef<ArenaCanvasHandle>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const [phase, setPhase] = useState<Phase>('setup')
  const [decks, setDecks] = useState<DeckInfo[]>([])
  const [decksError, setDecksError] = useState<unknown>(null)
  const [selectedDeckIds, setSelectedDeckIds] = useState<number[]>([])
  const [challengeCount, setChallengeCount] = useState<string>(DEFAULT_CHALLENGES)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [cards, setCards] = useState<ArenaCard[]>([])
  const [runId, setRunId] = useState<string | null>(null)
  const [settledRunId, setSettledRunId] = useState<string | null>(null)
  const [weakCount, setWeakCount] = useState(0)
  const [challenges, setChallenges] = useState<ArenaChallenge[]>([])
  const [arena, setArena] = useState<ArenaState | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [confident, setConfident] = useState(false)
  const [shownAt, setShownAt] = useState<number>(0)
  const [settlement, setSettlement] = useState<SettlementResponse | null>(null)
  const [floater, setFloater] = useState<{
    id: number
    text: string
    tone: 'strike' | 'crit' | 'counter' | 'shield'
  } | null>(null)
  const [record, setRecord] = useState<HistoryPayload | null>(null)
  const [recordError, setRecordError] = useState<unknown>(null)
  const [expandedRunId, setExpandedRunId] = useState<number | null>(null)
  const [runDetail, setRunDetail] = useState<RunDetailPayload | null>(null)
  const [runDetailError, setRunDetailError] = useState<unknown>(null)
  const [runDetailLoading, setRunDetailLoading] = useState(false)
  const [guardian, setGuardian] = useState<SessionPayload['guardian'] | null>(null)
  const [coachForced, setCoachForced] = useState(false)
  const [ghostSeries, setGhostSeries] = useState<number[] | null>(null)
  const [modifier, setModifier] = useState<SessionPayload['modifier'] | null>(null)

  // The tuned config arrives with the session payload (guardian-specific).
  const [cfg, setCfg] = useState<ArenaConfig | null>(null)

  // Deck catalog for the setup picker.
  // When a run starts, bring the whole stage under the sticky header so the
  // guardian, HUD and answer control are on screen together on small screens.
  useEffect(() => {
    if (phase === 'fighting') stageRef.current?.scrollIntoView({ block: 'start' })
  }, [phase])

  const loadDecks = useCallback(() => {
    setDecksError(null)
    apiGet<{ decks: DeckInfo[] }>('/api/decks')
      .then((d) => setDecks(d.decks))
      .catch((e) => setDecksError(e))
  }, [])

  useEffect(() => {
    loadDecks()
  }, [loadDecks])

  // Floaters are ephemeral combat feedback.
  useEffect(() => {
    if (!floater) return
    const t = setTimeout(() => setFloater(null), 1200)
    return () => clearTimeout(t)
  }, [floater])

  // Keyboard controls: Space/Enter reveals, 1-4 grade while revealed.
  // Guarded to the fighting phase so typing elsewhere is never hijacked.
  useEffect(() => {
    if (phase !== 'fighting') return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        setRevealed(true)
        setShownAt(performance.now())
        return
      }
      if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        grade(Number(e.key) as Grade)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // No react-hooks plugin in this config — deps listed by hand.
  }, [phase, revealed, arena, cfg, challenges, confident, shownAt])

  // The record book refreshes every time the gate screen is (re)shown.
  const loadRecord = useCallback(() => {
    setRecordError(null)
    apiGet<HistoryPayload>('/api/arena/history', { limit: 5 })
      .then(setRecord)
      .catch((e) => {
        setRecord(null)
        setRecordError(e)
      })
  }, [])

  useEffect(() => {
    if (phase !== 'setup') return
    loadRecord()
  }, [phase, loadRecord])

  // Reduced-motion users never mount the canvas; the DOM HUD carries everything.
  const canvasEnabled = !reducedMotion

  // Setup-screen preview of the guardian this run will face. The server picks
  // by the same rule (guardianForRun over the run count), so what the gate
  // announces is what the duel gets.
  const guardianPreview = useMemo(() => {
    if (!record) return null
    const archetype = guardianForRun(record.stats.runs)
    return {
      nameKey: GUARDIANS[archetype].nameKey,
      taglineKey: GUARDIANS[archetype].taglineKey,
      boss: Number(challengeCount) >= BOSS_CHALLENGE_THRESHOLD,
    }
  }, [record, challengeCount])

  // Today's modifier preview: same deterministic daily rule the server
  // applies when it issues the run, so the gate announces the twist the
  // duel will actually get.
  const todayModifier = useMemo(
    () => arenaModifierForDate(new Date().toISOString().slice(0, 10)),
    [],
  )

  function toggleDeck(id: number): void {
    setSelectedDeckIds((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]))
  }

  async function startSession(): Promise<void> {
    setPhase('loading')
    setLoadError(null)
    try {
      const query = selectedDeckIds.length
        ? `deckIds=${selectedDeckIds.join(',')}&limit=${challengeCount}`
        : `limit=${challengeCount}`
      const payload = await apiGet<SessionPayload>(`/api/arena?${query}`)
      if (!payload.cards.length) {
        setLoadError(tr('arena.setup.noDueCards'))
        setPhase('setup')
        return
      }
      const nextChallenges = payload.cards.map((c) => ({
        cardId: c.id,
        prompt: cardFront(c),
        answer: cardBack(c),
        format: c.type,
      }))
      setCards(payload.cards)
      setChallenges(nextChallenges)
      setRunId(payload.runId)
      setCfg(payload.config)
      setGuardian(payload.guardian)
      setModifier(payload.modifier ?? null)
      setArena(createArenaSession(nextChallenges, payload.config, payload.guardian.archetype))
      arenaHandle.current?.setArchetype(payload.guardian.archetype)
      setRevealed(false)
      setConfident(false)
      setSettlement(null)
      setPhase('fighting')
      setShownAt(performance.now())
      arenaHandle.current?.reset()
      // Rival ghost: pace against your best run. Fire-and-forget — the duel
      // never waits on it, and a failed fetch just means no ghost today.
      if (record?.bestRunId) {
        apiGet<RunDetailPayload>(`/api/arena/history/${record.bestRunId}`)
          .then((detail) =>
            setGhostSeries(detail.scoreSeries.length > 0 ? detail.scoreSeries : null),
          )
          .catch(() => setGhostSeries(null))
      } else {
        setGhostSeries(null)
      }
    } catch {
      setLoadError(tr('arena.setup.unreachable'))
      setPhase('setup')
    }
  }

  function driveScene(next: ArenaState, lastGrade: Grade): void {
    const handle = arenaHandle.current
    const last = next.exchanges[next.exchanges.length - 1]

    // Boss phase transitions: banner floater + the scene heats up. The
    // floater wins over ordinary combat feedback — a phase flip is rarer
    // and matters more than one strike's numbers.
    if (arena && next.boss && next.phase > arena.phase) {
      const info = BOSS_PHASE_INFO[next.phase]
      setFloater({
        id: Date.now(),
        text: tr('arena.boss.floater', { phase: next.phase, name: tr(info.nameKey) }),
        tone: 'counter',
      })
    } else if (last) {
      if (last.dodged) {
        setFloater({
          id: Date.now(),
          text: tr('arena.hud.dodged'),
          tone: 'counter',
        })
      } else if (last.counterTaken > 0) {
        setFloater({
          id: Date.now(),
          text: `-${last.counterTaken} HP`,
          tone: 'counter',
        })
      } else if (last.counterShielded > 0) {
        setFloater({ id: Date.now(), text: tr('arena.hud.shieldHeld'), tone: 'shield' })
      } else if (lastGrade >= 3) {
        setFloater({
          id: Date.now(),
          text: last.crit ? `CRIT ${last.damage}` : `${last.damage}`,
          tone: last.crit ? 'crit' : 'strike',
        })
      }
    }

    if (!handle) return
    handle.setProgress(1 - next.guardianHp / Math.max(1, next.guardianMaxHp))
    if (next.boss) handle.setPhase(next.phase)
    if (next.shield > 0 && last && last.counterShielded > 0) {
      handle.shieldRaise()
    } else if (next.shield === 0) {
      handle.shieldBreak()
    }
    if (last && last.counterTaken > 0) {
      handle.countered()
    } else if (lastGrade >= 3) {
      handle.strike({ crit: last?.crit ?? false })
    }
    if (next.enraged) handle.setEnraged(true)
    if (next.status === 'victory') handle.guardianDefeated()
    if (next.status === 'defeat') handle.playerDefeated()
  }

  function grade(grade: Grade): void {
    if (!arena || arena.status !== 'fighting' || !cfg) return
    const current = challenges[arena.round]
    if (!current) return
    const timeMs = Math.max(0, Math.round(performance.now() - shownAt))
    const next = applyGrade(arena, current, grade, confident ? 1 : 0, timeMs, cfg)
    setArena(next)
    driveScene(next, grade)
    setRevealed(false)
    setConfident(false)
    setShownAt(performance.now())

    if (next.status !== 'fighting') {
      void settle(next)
    }
  }

  async function settle(final: ArenaState): Promise<void> {
    setPhase('settling')
    const summary = buildArenaSummary(final)
    if (!runId) {
      // No server-issued run — the session never started server-side, so
      // there is nothing to settle against. Do not invent a payload.
      toast({
        tone: 'danger',
        title: tr('arena.settlement.unavailable'),
        description: tr('arena.settlement.unavailableBody'),
      })
      setSettlement(null)
      setPhase('results')
      return
    }
    try {
      const weak = final.exchanges.filter((e) => e.grade <= 2).length
      const response = await apiSend<SettlementResponse>('/api/arena', 'POST', {
        runId,
        exchanges: final.exchanges.map((e) => ({
          cardId: e.cardId,
          grade: e.grade,
          confidence: e.confidence,
          timeMs: e.timeMs,
        })),
        bestCombo: final.bestCombo,
        result: summary.result,
      })
      setSettlement(response)
      setSettledRunId(runId)
      setWeakCount(weak)
      if (response.achievements.length > 0) {
        toast({
          tone: 'success',
          title: tr(
            response.achievements.length > 1
              ? 'arena.settlement.badgesMany'
              : 'arena.settlement.badgesOne',
            { count: response.achievements.length },
          ),
          description: response.achievements.join(', '),
        })
      }
    } catch {
      toast({
        tone: 'danger',
        title: tr('arena.settlement.failed'),
        description: tr('arena.settlement.failedBody'),
      })
      setSettlement(null)
    }
    setPhase('results')
  }

  async function startDrill(source: 'rematch' | 'nemesis' = 'rematch'): Promise<void> {
    if (source === 'rematch' && !settledRunId) return
    setPhase('loading')
    setLoadError(null)
    try {
      const payload = await apiGet<SessionPayload>(
        source === 'nemesis' ? '/api/arena?nemesis=1' : `/api/arena?rematch=${settledRunId}`,
      )
      if (payload.drillEmpty || !payload.cards.length || !payload.runId) {
        setLoadError(
          tr(source === 'nemesis' ? 'arena.setup.nemesisEmpty' : 'arena.setup.drillEmpty'),
        )
        setPhase('setup')
        return
      }
      const nextChallenges = payload.cards.map((c) => ({
        cardId: c.id,
        prompt: cardFront(c),
        answer: cardBack(c),
        format: c.type,
      }))

      setCards(payload.cards)
      setChallenges(nextChallenges)
      setRunId(payload.runId)
      setCfg(payload.config)
      setGuardian(payload.guardian)
      setModifier(payload.modifier ?? null)
      setArena(createArenaSession(nextChallenges, payload.config, payload.guardian!.archetype))
      arenaHandle.current?.setArchetype(payload.guardian!.archetype)
      setRevealed(false)
      setConfident(false)
      setSettlement(null)
      setSettledRunId(null)
      setWeakCount(0)
      setPhase('fighting')
      setShownAt(performance.now())
      arenaHandle.current?.reset()
    } catch {
      setLoadError(tr('arena.setup.drillUnreachable'))
      setPhase('setup')
    }
  }

  function loadRunDetail(runId: number): void {
    setRunDetail(null)
    setRunDetailError(null)
    setRunDetailLoading(true)
    apiGet<RunDetailPayload>(`/api/arena/history/${runId}`)
      .then((payload) => setRunDetail(payload))
      .catch((e) => setRunDetailError(e))
      .finally(() => setRunDetailLoading(false))
  }

  function toggleRunDetail(runId: number): void {
    if (expandedRunId === runId) {
      setExpandedRunId(null)
      setRunDetail(null)
      setRunDetailError(null)
      return
    }
    setExpandedRunId(runId)
    loadRunDetail(runId)
  }

  function playAgain(): void {
    setPhase('setup')
    setArena(null)
    setCards([])
    setChallenges([])
    setSettlement(null)
    arenaHandle.current?.reset()
  }

  const currentChallenge = arena ? challenges[arena.round] : undefined
  const currentCard = currentChallenge
    ? cards.find((c) => c.id === currentChallenge.cardId)
    : undefined
  const lastExchange = arena?.exchanges[arena.exchanges.length - 1]
  const guardianProgress = arena ? 1 - arena.guardianHp / Math.max(1, arena.guardianMaxHp) : 0

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-4 pb-16 pt-6">
      <PageHeader title={tr('arena.page.title')} subtitle={tr('arena.page.subtitle')} />

      {/* 3D stage — decorative; never mounted for reduced motion. */}
      {canvasEnabled && phase !== 'setup' && phase !== 'loading' ? (
        <div
          ref={stageRef}
          className="relative h-48 w-full scroll-mt-20 overflow-hidden rounded-2xl border border-(--glass-border) bg-neutral-950 sm:h-80 md:scroll-mt-6"
          data-testid="arena-stage"
        >
          <ArenaCanvas ref={arenaHandle} className="h-full w-full" />
        </div>
      ) : null}

      {phase === 'setup' || phase === 'loading' ? (
        <Panel data-testid="arena-setup">
          <div className="flex flex-col gap-5 p-6">
            <div>
              <h2 className="text-lg font-semibold">{tr('arena.setup.chooseGround')}</h2>
              <p className="mt-1 text-sm text-faint">{tr('arena.setup.chooseGroundHelp')}</p>
            </div>

            {decks.length ? (
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={tr('arena.setup.decksAria')}
              >
                {decks.map((d) => {
                  const active = selectedDeckIds.includes(d.id)
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="checkbox"
                      aria-checked={active}
                      data-testid={`arena-deck-${d.id}`}
                      onClick={() => toggleDeck(d.id)}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) ${
                        active
                          ? 'border-transparent bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
                          : 'border-(--glass-border) text-secondary hover:bg-hub-accent/5'
                      }`}
                    >
                      {d.emoji ? `${d.emoji} ` : ''}
                      {d.name}
                      {typeof d.due === 'number' ? (
                        <span className="text-xs text-tertiary">
                          {tr('arena.setup.deckDue', { count: d.due })}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            ) : decksError ? (
              <LocalizedLoadFailure
                error={decksError}
                what={tr('arena.setup.decksAria')}
                onRetry={loadDecks}
              />
            ) : (
              <Skeleton className="h-10 w-full" />
            )}

            <div>
              <p className="mb-2 text-sm font-medium">{tr('arena.setup.runLength')}</p>
              <ChipPicker
                label={tr('arena.setup.challengesPerRun')}
                items={CHALLENGE_OPTIONS.map((n) => ({
                  value: n,
                  label: tr('arena.setup.challengeCount', { count: Number(n) }),
                }))}
                value={challengeCount}
                onChange={setChallengeCount}
              />
              <RunEstimateLine
                cards={Number(challengeCount)}
                pace={record?.pace ?? { sampleRuns: 0, medianMsPerCard: null }}
              />
            </div>

            {loadError ? (
              <div data-testid="arena-load-error">
                <Callout tone="warning">{loadError}</Callout>
              </div>
            ) : null}

            {guardianPreview ? (
              <div
                className="flex flex-wrap items-center gap-2 text-sm"
                data-testid="guardian-preview"
              >
                <Badge tone={guardianPreview.boss ? 'violet' : 'neutral'}>
                  {tr(guardianPreview.nameKey)}
                </Badge>
                <span className="text-faint">{tr(guardianPreview.taglineKey)}</span>
              </div>
            ) : null}

            <div
              className="flex flex-wrap items-center gap-2 text-sm"
              data-testid="modifier-preview"
            >
              <Badge tone="cyan">
                {'\u2726'} {tr(ARENA_MODIFIER_INFO[todayModifier].nameKey)}
              </Badge>
              <span className="text-faint">
                {tr(ARENA_MODIFIER_INFO[todayModifier].descriptionKey)}
              </span>
            </div>

            {record?.trial ? (
              <div
                className="rounded-lg border border-(--glass-border) p-3"
                data-testid="arena-trial"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={record.trial.done ? 'success' : 'accent'}>
                    {tr(
                      record.trial.done ? 'arena.setup.trialComplete' : 'arena.setup.trialThisWeek',
                    )}
                  </Badge>
                  <span className="text-sm font-semibold" data-testid="arena-trial-name">
                    {record.trial.name}
                  </span>
                  <span className="text-xs text-faint" data-testid="arena-trial-progress">
                    <bdi dir="ltr">
                      {record.trial.progress} / {record.trial.target}
                    </bdi>
                  </span>
                </div>
                <p className="mt-1 text-xs text-faint">{record.trial.description}</p>
                <div className="mt-2">
                  <ProgressBar
                    value={record.trial.progress / Math.max(1, record.trial.target)}
                    label={tr('arena.setup.trialProgressLabel')}
                  />
                </div>
              </div>
            ) : null}

            <ArenaProgressPanel refreshKey={phase} />
            <NemesisPanel refreshKey={phase} onDrill={() => void startDrill('nemesis')} />
            <ArenaExportButtons disabled={(record?.stats?.runs ?? 0) === 0} />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                data-testid="arena-start"
                onClick={() => void startSession()}
                disabled={phase === 'loading'}
              >
                <Swords className="me-2 h-4 w-4" aria-hidden="true" />
                {tr(phase === 'loading' ? 'arena.setup.entering' : 'arena.setup.enter')}
              </Button>
              <p className="text-xs text-faint">{tr('arena.setup.gradesNote')}</p>
              <ArenaCoachReopenButton onOpen={() => setCoachForced(true)} />
            </div>
          </div>
        </Panel>
      ) : null}

      {phase === 'setup' ? (
        <ArenaCoachMarks forceOpen={coachForced} onClose={() => setCoachForced(false)} />
      ) : null}

      {phase === 'setup' ? (
        <Panel title={tr('arena.bestiary.title')} data-testid="arena-bestiary">
          <p className="mb-3 text-xs text-faint">{tr('arena.bestiary.help')}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {(['warden', 'colossus', 'shade'] as GuardianArchetype[]).map((key) => {
              const info = GUARDIANS[key]
              const stats = record?.perGuardian?.find((g) => g.archetype === key)
              return (
                <div
                  key={key}
                  className="rounded-lg border border-(--glass-border) p-3"
                  data-testid={`arena-bestiary-${key}`}
                >
                  <p className="text-sm font-semibold">{tr(info.nameKey)}</p>
                  <p className="mt-1 text-xs text-faint">{tr(info.taglineKey)}</p>
                  {stats && stats.runs > 0 ? (
                    <div
                      className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-secondary"
                      data-testid={`arena-bestiary-stats-${key}`}
                    >
                      <span>{tr('arena.bestiary.runs', { count: stats.runs })}</span>
                      <span>
                        {tr('arena.bestiary.win', { percent: Math.round(stats.winRate * 100) })}
                      </span>
                      <span>{tr('arena.bestiary.best', { score: stats.bestScore })}</span>
                      <span>{tr('arena.bestiary.combo', { count: stats.bestCombo })}</span>
                      {stats.bossWins > 0 ? (
                        <span>{tr('arena.bestiary.bossWins', { count: stats.bossWins })}</span>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-faint">{tr('arena.bestiary.notFaced')}</p>
                  )}
                </div>
              )
            })}
          </div>
        </Panel>
      ) : null}

      {(phase === 'setup' || phase === 'loading') && recordError ? (
        <Panel data-testid="arena-record-failed">
          <LocalizedLoadFailure
            error={recordError}
            what={tr('arena.record.title')}
            onRetry={loadRecord}
          />
        </Panel>
      ) : null}

      {(phase === 'setup' || phase === 'loading') && record && record.stats.runs > 0 ? (
        <Panel title={tr('arena.record.title')} data-testid="arena-record">
          <div
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
            data-testid="arena-stats"
          >
            <div>
              <p className="text-xs text-faint">{tr('arena.record.runs')}</p>
              <p className="mt-0.5 text-base font-semibold" data-testid="record-runs">
                {record.stats.runs}
              </p>
            </div>
            <div>
              <p className="text-xs text-faint">{tr('arena.record.winRate')}</p>
              <p className="mt-0.5 text-base font-semibold" data-testid="record-winrate">
                {formatAppPercent(record.stats.winRate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-faint">{tr('arena.record.accuracy')}</p>
              <p className="mt-0.5 text-base font-semibold" data-testid="record-accuracy">
                {formatAppPercent(record.stats.accuracy)}
              </p>
            </div>
            <div>
              <p className="text-xs text-faint">{tr('arena.record.bestCombo')}</p>
              <p className="mt-0.5 text-base font-semibold" data-testid="record-best-combo">
                ×{record.stats.bestCombo}
              </p>
            </div>
            <div>
              <p className="text-xs text-faint">{tr('arena.record.bestScore')}</p>
              <p className="mt-0.5 text-base font-semibold" data-testid="record-best-score">
                {record.stats.bestScore}
              </p>
            </div>
            <div>
              <p className="text-xs text-faint">{tr('arena.record.winStreak')}</p>
              <p className="mt-0.5 text-base font-semibold" data-testid="record-win-streak">
                {record.stats.winStreak}
              </p>
            </div>
          </div>
          {record.trend && record.trend.length > 1 ? (
            <div className="mt-1" data-testid="arena-trend">
              <p className="mb-1 text-xs font-medium text-faint">{tr('arena.record.trendTitle')}</p>
              <svg
                viewBox="0 0 200 40"
                className="h-10 w-full"
                role="img"
                aria-label={tr('arena.record.trendAria')}
              >
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-ac-text"
                  points={record.trend
                    .map((t, i) => {
                      const x =
                        record.trend.length === 1 ? 100 : (i / (record.trend.length - 1)) * 196 + 2
                      const y = 38 - Math.min(1, Math.max(0, t.accuracy)) * 34
                      return `${x},${y}`
                    })
                    .join(' ')}
                />
                {record.trend.map((t, i) => {
                  const x =
                    record.trend.length === 1 ? 100 : (i / (record.trend.length - 1)) * 196 + 2
                  const y = 38 - Math.min(1, Math.max(0, t.accuracy)) * 34
                  return (
                    <circle
                      key={t.runId}
                      cx={x}
                      cy={y}
                      r="2.5"
                      className={t.result === 'victory' ? 'fill-emerald-500' : 'fill-rose-500'}
                    />
                  )
                })}
              </svg>
              {record.insight && record.insight.direction ? (
                <p className="mt-1 text-xs text-faint" data-testid="arena-insight">
                  {tr(
                    record.insight.direction === 'flat'
                      ? 'arena.record.insightFlat'
                      : record.insight.direction === 'up'
                        ? 'arena.record.insightUp'
                        : 'arena.record.insightDown',
                    { percent: record.insight.deltaPercent },
                  )}
                </p>
              ) : null}
            </div>
          ) : null}
          {record.perDeck && record.perDeck.length > 0 ? (
            <div className="mt-1" data-testid="arena-perdeck">
              <p className="mb-2 text-xs font-medium text-faint">{tr('arena.record.byDeck')}</p>
              <ul className="flex flex-col gap-1.5">
                {record.perDeck.map((deck) => (
                  <li
                    key={deck.deckId}
                    className="flex flex-wrap items-center gap-2 text-sm"
                    data-testid={`arena-perdeck-row-${deck.deckId}`}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {deck.emoji ? `${deck.emoji} ` : ''}
                      {deck.name}
                    </span>
                    <span className="text-faint">
                      {tr('arena.record.deckRuns', { count: deck.runs })}
                    </span>
                    <span className="text-faint">
                      {tr('arena.record.deckWin', { percent: Math.round(deck.winRate * 100) })}
                    </span>
                    <span className="text-faint">
                      {tr('arena.record.deckAcc', { percent: Math.round(deck.accuracy * 100) })}
                    </span>
                    <span className="text-faint">
                      {tr('arena.record.deckCombo', { count: deck.bestCombo })}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs text-faint">{tr('arena.record.perDeckNote')}</p>
            </div>
          ) : null}
          <ul className="flex flex-col gap-1.5" data-testid="arena-recent-runs">
            {record.runs.map((run) => (
              <li key={run.id} data-testid="arena-run-row">
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center gap-2 text-start text-sm"
                  onClick={() => toggleRunDetail(run.id)}
                  aria-expanded={expandedRunId === run.id}
                  data-testid={`arena-run-toggle-${run.id}`}
                >
                  <Badge tone={run.result === 'victory' ? 'success' : 'danger'}>
                    {tr(run.result === 'victory' ? 'arena.record.victory' : 'arena.record.defeat')}
                  </Badge>
                  <span>
                    {tr('arena.record.correct', { correct: run.correct, rounds: run.rounds })}
                  </span>
                  <span className="text-faint">
                    {tr('arena.record.deckCombo', { count: run.bestCombo })}
                  </span>
                  <span className="text-faint">
                    {tr('arena.record.score', { score: run.score })}
                  </span>
                  <span className="ms-auto text-xs text-faint">
                    {formatMoment(new Date(run.createdAt), currentAppLocale(), 'date') ?? ''}
                  </span>
                </button>
                {expandedRunId === run.id ? (
                  <div className="mt-1.5 ps-4" data-testid="arena-run-detail">
                    {runDetailLoading ? (
                      <p className="text-xs text-faint">{tr('arena.record.loadingLog')}</p>
                    ) : runDetailError ? (
                      <LocalizedLoadFailure
                        error={runDetailError}
                        what={tr('arena.record.log')}
                        onRetry={() => loadRunDetail(run.id)}
                      />
                    ) : runDetail && runDetail.rounds.length > 0 ? (
                      <ul className="flex flex-col gap-1">
                        {runDetail.rounds.map((round) => {
                          const entry = runDetail.cards.find((c) => c.id === round.cardId)
                          return (
                            <li
                              key={`${round.cardId}-${round.round}`}
                              className="flex flex-wrap items-center gap-2 text-xs"
                              data-testid="arena-run-detail-row"
                            >
                              <span className="w-8 text-faint">#{round.round}</span>
                              <span className="min-w-0 flex-1 truncate">
                                {contentFront(entry?.content ?? null)}
                              </span>
                              <Badge tone={GRADE_TONE[round.grade] ?? 'neutral'}>
                                {round.grade in GRADE_LABEL
                                  ? tr(GRADE_LABEL[round.grade]!)
                                  : round.grade}
                              </Badge>
                              <span className="ms-auto text-faint">
                                {(round.timeMs / 1000).toFixed(1)}s
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <p className="text-xs text-faint">{tr('arena.record.noLog')}</p>
                    )}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {phase === 'fighting' || phase === 'settling' ? (
        arena && currentCard && currentChallenge ? (
          <div className="flex flex-col gap-4" data-testid="arena-session">
            {/* HUD */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="arena-hud">
              <Panel className="p-3">
                <div className="flex items-center gap-2 text-xs text-faint">
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" /> {tr('arena.hud.yourHp')}
                </div>
                <div className="mt-1 flex items-center gap-2" data-testid="arena-hp-bar">
                  <ProgressBar
                    value={arena.hp / Math.max(1, arena.maxHp)}
                    label={tr('arena.hud.yourHp')}
                    className="flex-1"
                  />
                  <span className="text-xs font-semibold" data-testid="arena-hp">
                    <bdi dir="ltr">
                      {arena.hp}/{arena.maxHp}
                    </bdi>
                  </span>
                </div>
              </Panel>
              <Panel className="p-3">
                <div className="flex items-center gap-2 text-xs text-faint">
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" /> {tr('arena.hud.shield')}
                </div>
                <div
                  className="mt-1 text-sm font-semibold text-secondary"
                  data-testid="arena-shield"
                >
                  {arena.shield > 0
                    ? tr('arena.hud.shieldCharges', { current: arena.shield, max: arena.maxShield })
                    : tr('arena.hud.shieldDown')}
                </div>
              </Panel>
              <Panel className="p-3">
                <div className="flex items-center gap-2 text-xs text-faint">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" /> {tr('arena.hud.combo')}
                </div>
                <div
                  className="mt-1 text-sm font-semibold text-secondary"
                  data-testid="arena-combo"
                >
                  <bdi dir="ltr">×{arena.combo}</bdi>
                </div>
              </Panel>
              <Panel className="p-3">
                <div className="flex items-center gap-2 text-xs text-faint">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> {tr('arena.hud.score')}
                </div>
                <div
                  className="mt-1 text-sm font-semibold text-secondary"
                  data-testid="arena-score"
                >
                  <bdi dir="ltr">{arena.score}</bdi>
                </div>
                {ghostSeries && ghostSeries.length > 0 ? (
                  <p className="mt-1 text-xs text-faint" data-testid="arena-ghost">
                    {(() => {
                      // arena.round counts COMPLETED rounds; series[i] is the
                      // ghost's score after its round i+1.
                      const ghostAt =
                        arena.round === 0
                          ? 0
                          : (ghostSeries[Math.min(arena.round - 1, ghostSeries.length - 1)] ?? 0)
                      const delta = arena.score - ghostAt
                      if (delta === 0) return tr('arena.hud.ghostEven')
                      return delta > 0
                        ? tr('arena.hud.ghostAhead', { delta })
                        : tr('arena.hud.ghostBehind', { delta: -delta })
                    })()}
                  </p>
                ) : null}
              </Panel>
            </div>

            {/* Guardian — the remaining queue as a progress bar. */}
            <Panel className="p-3" data-testid="guardian-panel">
              <div className="flex items-center justify-between text-xs text-faint">
                <span className="flex flex-wrap items-center gap-2">
                  <span data-testid="guardian-name">
                    {guardian
                      ? tr(GUARDIANS[guardian.archetype].nameKey)
                      : tr('arena.hud.guardianFallback')}
                  </span>
                  {modifier ? (
                    <Badge tone="cyan" data-testid="guardian-modifier-badge">
                      {'\u2726'} {tr(ARENA_MODIFIER_INFO[modifier.key].nameKey)}
                    </Badge>
                  ) : null}
                  {arena.boss ? (
                    <Badge tone="violet" data-testid="guardian-boss-badge">
                      {tr('arena.hud.boss')}
                    </Badge>
                  ) : null}
                  {arena.boss && arena.phase > 1 ? (
                    <Badge
                      tone={arena.phase === 3 ? 'danger' : 'warning'}
                      data-testid="guardian-phase-badge"
                    >
                      {tr('arena.hud.phase', {
                        phase: arena.phase,
                        name: tr(BOSS_PHASE_INFO[arena.phase].nameKey),
                      })}
                    </Badge>
                  ) : null}
                  {arena.enraged ? (
                    <Badge tone="danger" data-testid="guardian-enraged-badge">
                      {tr('arena.hud.enraged')}
                    </Badge>
                  ) : null}
                </span>
                <span data-testid="guardian-progress-label">
                  {tr('arena.hud.roundOf', { current: arena.round + 1, total: challenges.length })}
                </span>
              </div>
              <div className="mt-2" data-testid="guardian-progress">
                <ProgressBar value={guardianProgress} label={tr('arena.hud.guardianProgress')} />
              </div>
              <div className="relative h-5" aria-live="polite">
                {floater ? (
                  <span
                    key={floater.id}
                    className={`absolute end-0 text-sm font-bold ${
                      floater.tone === 'crit'
                        ? 'text-amber-500'
                        : floater.tone === 'counter'
                          ? 'text-rose-500'
                          : floater.tone === 'shield'
                            ? 'text-sky-500'
                            : 'text-emerald-500'
                    }`}
                    data-testid="arena-floater"
                  >
                    {floater.text}
                  </span>
                ) : null}
              </div>
            </Panel>

            {/* Last exchange feedback */}
            {lastExchange && !revealed ? (
              <div data-testid="arena-exchange-feedback">
                {lastExchange.flavor ? (
                  <p className="mb-1 text-xs text-faint" data-testid="arena-flavor-note">
                    {tr(
                      lastExchange.flavor === 'typein_power'
                        ? ARENA_FORMAT_INFO.typein.descriptionKey
                        : lastExchange.flavor === 'cloze_precision'
                          ? ARENA_FORMAT_INFO.cloze.descriptionKey
                          : ARENA_FORMAT_INFO.occlusion.descriptionKey,
                    )}
                  </p>
                ) : null}
                {lastExchange.counterTaken > 0 ? (
                  <Callout tone="danger">{tr('arena.hud.countered')}</Callout>
                ) : lastExchange.counterShielded > 0 ? (
                  <Callout tone="cyan">{tr('arena.hud.shieldAbsorbed')}</Callout>
                ) : lastExchange.crit ? (
                  <Callout tone="success">{tr('arena.hud.crit')}</Callout>
                ) : null}
              </div>
            ) : null}

            {/* Card */}
            <Panel className="p-6" data-testid="arena-card">
              <p
                className="whitespace-pre-wrap text-base"
                dir="auto"
                data-testid="arena-card-front"
              >
                {currentChallenge.prompt}
              </p>
              {revealed ? (
                <p
                  className="mt-4 whitespace-pre-wrap border-t border-(--glass-border) pt-4 text-base text-faint"
                  dir="auto"
                  data-testid="arena-card-back"
                >
                  {currentChallenge.answer}
                </p>
              ) : null}
            </Panel>

            {/* Controls */}
            {revealed ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <ChipPicker
                    label={tr('arena.hud.confidence')}
                    items={[
                      { value: 'unsure', label: tr('arena.hud.notSure') },
                      { value: 'sure', label: tr('arena.hud.sure') },
                    ]}
                    value={confident ? 'sure' : 'unsure'}
                    onChange={(v) => setConfident(v === 'sure')}
                  />
                  <span className="text-xs text-faint">{tr('arena.hud.confidenceNote')}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {GRADE_BUTTONS.map((g) => (
                    <Button
                      key={g.grade}
                      variant="secondary"
                      data-testid={`arena-grade-${g.grade}`}
                      onClick={() => grade(g.grade)}
                      disabled={phase === 'settling'}
                    >
                      {tr(g.labelKey)}
                      {currentCard.intervals?.[g.grade] || currentCard.previews?.[g.grade] ? (
                        <span className="ms-2 text-xs opacity-70">
                          {currentCard.intervals?.[g.grade]
                            ? formatIntervalParts(currentCard.intervals[g.grade]!, tr)
                            : currentCard.previews?.[g.grade]}
                        </span>
                      ) : null}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <Button
                variant="secondary"
                data-testid="arena-reveal"
                onClick={() => {
                  setRevealed(true)
                  setShownAt(performance.now())
                }}
              >
                {tr('arena.hud.showAnswer')}
              </Button>
            )}
          </div>
        ) : null
      ) : null}

      {phase === 'results' ? (
        <Panel data-testid="arena-results">
          <div className="flex flex-col gap-4 p-6">
            {settlement ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span data-testid="arena-result-badge">
                    <Badge tone={settlement.summary.result === 'victory' ? 'success' : 'danger'}>
                      {tr(
                        settlement.summary.result === 'victory'
                          ? 'arena.settlement.victory'
                          : 'arena.settlement.defeat',
                      )}
                    </Badge>
                  </span>
                  <h2 className="text-lg font-semibold">
                    {tr('arena.settlement.summary', {
                      correct: settlement.summary.correct,
                      rounds: settlement.summary.rounds,
                      percent: Math.round(settlement.summary.accuracy * 100),
                    })}
                  </h2>
                </div>
                {guardian ? (
                  <div>
                    <CopyRunSummary
                      run={{
                        result: settlement.summary.result,
                        guardianName: tr(GUARDIANS[guardian.archetype].nameKey),
                        boss: guardian.boss,
                        rounds: settlement.summary.rounds,
                        correct: settlement.summary.correct,
                        accuracy: settlement.summary.accuracy,
                        bestCombo: settlement.summary.bestCombo,
                        crits: settlement.summary.crits,
                        score: settlement.summary.score,
                        modifierName: modifier
                          ? tr(ARENA_MODIFIER_INFO[modifier.key].nameKey)
                          : null,
                      }}
                    />
                  </div>
                ) : null}
                {modifier ? (
                  <p className="text-sm text-faint" data-testid="results-modifier">
                    {'\u2726'} {tr(ARENA_MODIFIER_INFO[modifier.key].nameKey)}:{' '}
                    {tr(ARENA_MODIFIER_INFO[modifier.key].descriptionKey)}
                  </p>
                ) : null}
                {settlement.drill && settlement.drill.compared > 0 ? (
                  <div data-testid="results-drill">
                    <Callout
                      tone={
                        settlement.drill.slipped > settlement.drill.improved ? 'warning' : 'success'
                      }
                    >
                      {tr(
                        settlement.drill.steady > 0 && settlement.drill.slipped > 0
                          ? 'arena.settlement.drillWithBoth'
                          : settlement.drill.steady > 0
                            ? 'arena.settlement.drillWithSteady'
                            : settlement.drill.slipped > 0
                              ? 'arena.settlement.drillWithSlipped'
                              : 'arena.settlement.drillBase',
                        {
                          improved: settlement.drill.improved,
                          compared: settlement.drill.compared,
                          steady: settlement.drill.steady,
                          slipped: settlement.drill.slipped,
                        },
                      )}
                    </Callout>
                  </div>
                ) : null}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Panel className="p-3">
                    <p className="text-xs text-faint">{tr('arena.settlement.score')}</p>
                    <p className="mt-1 text-lg font-semibold" data-testid="results-score">
                      {settlement.summary.score}
                    </p>
                  </Panel>
                  <Panel className="p-3">
                    <p className="text-xs text-faint">{tr('arena.settlement.bestCombo')}</p>
                    <p className="mt-1 text-lg font-semibold" data-testid="results-combo">
                      {tr('arena.settlement.comboValue', { count: settlement.summary.bestCombo })}
                    </p>
                  </Panel>
                  <Panel className="p-3">
                    <p className="text-xs text-faint">{tr('arena.settlement.xp')}</p>
                    <p className="mt-1 text-lg font-semibold" data-testid="results-xp">
                      {tr('arena.settlement.xpValue', {
                        amount: settlement.reviewXp + settlement.summary.xp,
                      })}
                    </p>
                  </Panel>
                  <Panel className="p-3">
                    <p className="text-xs text-faint">{tr('arena.settlement.coins')}</p>
                    <p
                      className="mt-1 flex items-center gap-1 text-lg font-semibold"
                      data-testid="results-coins"
                    >
                      <Coins className="h-4 w-4" aria-hidden="true" />
                      {tr('arena.settlement.coinsValue', { count: settlement.coinsAwarded })}
                    </p>
                  </Panel>
                </div>
                {settlement.achievements.length > 0 ? (
                  <div
                    className="flex flex-wrap items-center gap-2"
                    data-testid="results-achievements"
                  >
                    <span className="text-xs text-faint">{tr('arena.settlement.unlocked')}</span>
                    {settlement.achievements.map((key) => (
                      <Badge key={key} tone="accent" data-testid={`achievement-${key}`}>
                        {tr(arenaAchievementLabelKey(key) ?? 'arena.achievement.generic')}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {arena && arena.exchanges.length > 0 ? (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold">
                      {tr('arena.settlement.roundByRound')}
                    </h3>
                    <ul
                      className="flex max-h-64 flex-col gap-1.5 overflow-y-auto"
                      data-testid="results-recap"
                    >
                      {arena.exchanges.map((ex, i) => {
                        const card = cards.find((c) => c.id === ex.cardId)
                        const sched = settlement.schedule?.find((sc) => sc.cardId === ex.cardId)
                        return (
                          <li
                            key={`${ex.cardId}-${i}`}
                            className="flex flex-wrap items-center gap-2 text-sm"
                            data-testid="recap-row"
                          >
                            <span className="w-8 text-xs text-faint">#{i + 1}</span>
                            <span className="min-w-0 flex-1 truncate">
                              {card
                                ? cardFront(card)
                                : tr('arena.settlement.cardFallback', { id: ex.cardId })}
                            </span>
                            <Badge tone={GRADE_TONE[ex.grade] ?? 'neutral'}>
                              {ex.grade in GRADE_LABEL ? tr(GRADE_LABEL[ex.grade]!) : ex.grade}
                            </Badge>
                            {ex.crit ? (
                              <Badge tone="warning" data-testid="recap-crit">
                                Crit
                              </Badge>
                            ) : null}
                            {ex.dodged ? (
                              <Badge tone="violet" data-testid="recap-dodged">
                                Dodged
                              </Badge>
                            ) : null}
                            {ex.armorBlocked > 0 ? (
                              <Badge tone="cyan" data-testid="recap-armor">
                                -{ex.armorBlocked} armor
                              </Badge>
                            ) : null}
                            {ex.counterTaken > 0 ? (
                              <span className="text-xs text-rose-500">-{ex.counterTaken} HP</span>
                            ) : null}
                            <span className="ms-auto text-xs text-faint">
                              +{ex.scoreDelta} · {(ex.timeMs / 1000).toFixed(1)}s
                            </span>
                            {sched ? (
                              <span
                                className="text-xs text-faint"
                                data-testid="recap-schedule"
                                title={tr('arena.recap.scheduleTitle', {
                                  state: tr(stateLabelKey(sched.state)),
                                  reps: sched.reps,
                                })}
                              >
                                {tr('arena.recap.scheduleLine', {
                                  state: tr(stateLabelKey(sched.state)),
                                  due: dueLabel(sched.due, Date.now(), tr),
                                })}
                              </span>
                            ) : null}
                          </li>
                        )
                      })}
                    </ul>
                    {arena.exchanges.some((e) => e.grade <= 2) ? (
                      <p className="mt-2 text-xs text-faint" data-testid="results-restudy-hint">
                        {tr('arena.settlement.restudyHint')}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {settlement.streak ? (
                  <p className="text-sm text-faint" data-testid="results-streak">
                    {tr(
                      settlement.streak.current === 1
                        ? 'arena.settlement.streakOne'
                        : 'arena.settlement.streakMany',
                      { days: settlement.streak.current },
                    )}
                  </p>
                ) : null}
              </>
            ) : (
              <EmptyState title={tr('arena.settlement.emptyTitle')}>
                {tr('arena.settlement.emptyBody')}
              </EmptyState>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={playAgain} data-testid="arena-play-again">
                <RotateCcw className="me-2 h-4 w-4" aria-hidden="true" />
                {tr('arena.settlement.backToGate')}
              </Button>
              {settlement && settledRunId && weakCount > 0 ? (
                <Button
                  variant="secondary"
                  onClick={() => void startDrill()}
                  data-testid="arena-drill-weak"
                >
                  <Swords className="me-2 h-4 w-4" aria-hidden="true" />
                  Drill the {weakCount} weak card{weakCount === 1 ? '' : 's'}
                </Button>
              ) : null}
            </div>
          </div>
        </Panel>
      ) : null}
    </div>
  )
}
