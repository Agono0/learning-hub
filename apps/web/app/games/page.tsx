'use client'

import React from 'react'

/**
 * Games: matching pairs built with dnd-kit, Solo Boss Battles derived
 * from spaced repetition review log, and decentralized Gist friend leaderboard.
 *
 * CLIENT component — core imports via SUBPATHS only (never the barrel).
 */
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  Brain,
  Check,
  Copy,
  Flame,
  Heart,
  Lightbulb,
  Medal,
  PartyPopper,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trash2,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { evaluateMatchingGame } from '@learning-hub/core/games'
import { BOSS_ROSTER, type BossProfile } from '@learning-hub/core/boss'
import type {
  GenerationEvaluationResult,
  GenerationLadder,
  GenerationTier,
} from '@learning-hub/core/generation'
import { apiGet, apiSend } from '@/lib/transport'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  GenerationMatrixHUD,
  IconButton,
  PageHeader,
  Panel,
  ProgressBar,
  Skeleton,
  Tabs,
  TextField,
} from '@/ui'
import { ChipPicker } from '@/components/ui/chip-picker'
import { KeyMetricRow } from '@/components/ui/key-metric-row'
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
import { useGsapReveal } from '@/lib/useGsapReveal'
import { queryKeys } from '@/lib/query-keys'
import { reportWriteFailure } from '@/lib/write-failure'

type GameTab = 'matching' | 'generation' | 'boss' | 'duels' | 'social'

interface DeckInfo {
  id: number
  name: string
  emoji: string | null
  total: number
  due: number
}
interface MatchingPair {
  cardId: number
  left: string
  right: string
}
interface GameData {
  pairs: MatchingPair[]
  lefts: MatchingPair[]
  rights: MatchingPair[]
}
interface GameResult {
  ok: boolean
  grade?: number
  accuracy?: number
  xp?: number
  streak?: { current: number; best: number }
  error?: string
}

interface BossBattleState {
  id: number
  bossKey: string
  bossName: string
  currentHp: number
  maxHp: number
  playerHp: number
  playerMaxHp: number
  status: 'active' | 'victory' | 'defeat'
  turnHistory: Array<{
    turn: number
    playerDamage: number
    bossDamage: number
    isCrit?: boolean
    description: string
  }>
}

interface FriendStatsData {
  v: number
  schema: string
  username: string
  streak: number
  weeklyXp: number
  totalReviews: number
  level: number
  updatedAt: string
}

interface SocialResponse {
  ok: boolean
  user: FriendStatsData
  friends: Array<{
    id: number
    alias: string
    gistUrl: string
    lastSyncedAt: string | null
    stats: FriendStatsData | null
  }>
}

/** POST /api/social/duels response (Elo exchange for both players). */
interface DuelResult {
  ok: boolean
  eloUpdates?: {
    player1: { previous: number; next: number }
    player2: { previous: number; next: number }
  }
}

export default function GamesPage() {
  const [activeTab, setActiveTab] = useState<GameTab>('matching')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Games & Challenges"
        subtitle="Turn memory review into rapid matching games, solo RPG boss battles, and decentralized friendly competition."
      />

      <Tabs<GameTab>
        label="Game modes"
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { key: 'matching', label: 'Matching Pairs', icon: <Brain className="h-4 w-4" /> },
          { key: 'generation', label: 'Generation Matrix', icon: <Sparkles className="h-4 w-4" /> },
          { key: 'boss', label: 'Boss Battle', icon: <Swords className="h-4 w-4" /> },
          { key: 'duels', label: '1v1 Review Duels', icon: <Flame className="h-4 w-4" /> },
          { key: 'social', label: 'Friend Leaderboard', icon: <Users className="h-4 w-4" /> },
        ]}
      />

      {activeTab === 'matching' && <MatchingGameSection />}
      {activeTab === 'generation' && <GenerationLadderSection />}
      {activeTab === 'boss' && <BossBattleSection />}
      {activeTab === 'duels' && <DuelsArenaSection />}
      {activeTab === 'social' && <SocialLeaderboardSection />}
    </div>
  )
}

/* ========================================================================= */
/* Matching Pairs Game                                                       */
/* ========================================================================= */

function MatchingGameSection() {
  const qc = useQueryClient()
  const [deckId, setDeckId] = useState<number | null>(null)

  const decks = useQuery<{ decks: DeckInfo[] }>({
    queryKey: queryKeys.decks,
    queryFn: () => apiGet<{ decks: DeckInfo[] }>('/api/decks'),
  })
  const game = useQuery<GameData>({
    queryKey: ['game', deckId],
    queryFn: () => apiGet<GameData>(`/api/games?deckId=${deckId}`),
    enabled: deckId !== null,
  })

  return (
    <div className="space-y-4">
      <Panel>
        <div className="label mb-2">Choose a deck to play its cards</div>
        {decks.isError ? (
          <Callout tone="danger" title="Couldn't load decks">
            Deck list unavailable — check that the backend is running.
          </Callout>
        ) : decks.isPending ? (
          <div className="flex flex-wrap gap-2" aria-hidden="true">
            <Skeleton className="h-11 w-32" />
            <Skeleton className="h-11 w-40" />
            <Skeleton className="h-11 w-28" />
          </div>
        ) : (decks.data?.decks ?? []).length === 0 ? (
          <EmptyState title="No decks yet">
            Create a deck in the Cards tab, then come back to play it.
          </EmptyState>
        ) : (
          <ChipPicker<string>
            label="Deck to play"
            items={(decks.data?.decks ?? []).map((d) => ({
              value: String(d.id),
              label: `${d.emoji ?? ''} ${d.name}`.trim(),
            }))}
            value={deckId === null ? null : String(deckId)}
            onChange={(v) => setDeckId(Number(v))}
          />
        )}
      </Panel>

      {deckId !== null && game.isPending && (
        <div className="panel space-y-2" aria-hidden="true">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-4/5" />
        </div>
      )}
      {deckId !== null && game.data?.pairs && (
        <MatchingBoard
          key={game.data.pairs.map((p) => p.cardId).join('-')}
          deckId={deckId}
          game={game.data}
          onPlayed={() => void qc.invalidateQueries({ queryKey: queryKeys.decks })}
        />
      )}
      {deckId !== null && game.data && game.data.pairs.length === 0 && (
        <EmptyState title="No playable cards in this deck">
          Matching needs basic/cloze/mcq/typein cards — add some in the Cards tab.
        </EmptyState>
      )}
    </div>
  )
}

function MatchingBoard({
  deckId,
  game,
  onPlayed,
}: {
  deckId: number
  game: GameData
  onPlayed: () => void
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const [matched, setMatched] = useState<Record<number, boolean>>({})
  const [misses, setMisses] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [posted, setPosted] = useState<GameResult | null>(null)
  const startedAt = useRef(Date.now())

  const done = Object.keys(matched).length === game.pairs.length && game.pairs.length > 0

  useEffect(() => {
    if (done) return
    const t = setInterval(
      () => setSeconds(Math.round((Date.now() - startedAt.current) / 1000)),
      500,
    )
    return () => clearInterval(t)
  }, [done])

  const submit = useMutation({
    onError: (err) => reportWriteFailure(err, 'your game result'),
    mutationFn: async () => {
      const evaluation = evaluateMatchingGame({
        pairs: game.pairs.length,
        misses,
        timeMs: Date.now() - startedAt.current,
      })
      return apiSend<GameResult>('/api/games', 'POST', {
        deckId,
        correct: evaluation.pairs,
        total: evaluation.totalAttempts,
        misses: evaluation.misses,
        cardIds: game.pairs.map((p) => p.cardId),
        timeMs: Date.now() - startedAt.current,
      })
    },
    onSuccess: (data) => {
      setPosted(data)
      onPlayed()
    },
  })

  useEffect(() => {
    if (done && !posted && !submit.isPending) submit.mutate()
  }, [done])

  const onDragEnd = (e: DragEndEvent) => {
    const cardId = Number(e.active.id)
    const slotId = e.over?.id ? Number(e.over.id) : null
    if (slotId === cardId) setMatched((m) => ({ ...m, [cardId]: true }))
    else if (slotId !== null) setMisses((n) => n + 1)
  }

  const evaluation = evaluateMatchingGame({
    pairs: game.pairs.length,
    misses,
    timeMs: Date.now() - startedAt.current,
  })
  const score = evaluation.scorePct

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <Panel className="space-y-4">
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1 text-faint">
            <Timer className="h-4 w-4" /> {seconds}s
          </span>
          <span className="flex items-center gap-1 text-faint">
            <Trophy className="h-4 w-4" /> {Object.keys(matched).length}/{game.pairs.length} matched
          </span>
          {misses > 0 && (
            <span className="text-danger-text">
              {misses} miss{misses > 1 ? 'es' : ''}
            </span>
          )}
          <span className="ml-auto text-xs text-tertiary">
            drag the answer chip onto its prompt
          </span>
        </div>

        {done ? (
          <div className="space-y-3 py-6 text-center">
            <PartyPopper className="mx-auto h-10 w-10 text-status-warning-text" />
            <div className="text-lg font-bold">
              Board cleared in {seconds}s — score {score}%
            </div>
            {posted?.ok && (
              <div className="text-sm text-faint">
                graded as{' '}
                <span className="font-medium text-indigo-300">
                  {['', 'Again', 'Hard', 'Good', 'Easy'][posted.grade ?? 3]}
                </span>{' '}
                · +{posted.xp} XP · streak {posted.streak?.current}
              </div>
            )}
            <Button
              className="mx-auto"
              onClick={() => {
                setMatched({})
                setMisses(0)
                setPosted(null)
                setSeconds(0)
                startedAt.current = Date.now()
              }}
            >
              <RotateCcw className="h-4 w-4" /> Play again
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="label">prompts</div>
              {game.lefts.map((pair) => (
                <Slot key={pair.cardId} pair={pair} matched={Boolean(matched[pair.cardId])} />
              ))}
            </div>
            <div className="space-y-2">
              <div className="label">answers</div>
              {game.rights.map((pair) => (
                <Chip
                  key={`c-${pair.cardId}`}
                  pair={pair}
                  matched={Boolean(matched[pair.cardId])}
                />
              ))}
            </div>
          </div>
        )}
      </Panel>
    </DndContext>
  )
}

function Slot({ pair, matched }: { pair: MatchingPair; matched: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: pair.cardId })
  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border p-3 text-sm transition-colors ${
        matched
          ? 'border-emerald-600/50 bg-emerald-600/10 text-status-success-text'
          : isOver
            ? 'border-indigo-400 bg-indigo-500/10'
            : 'border-neutral-200 text-neutral-700 dark:border-(--hub-border) dark:text-secondary'
      }`}
    >
      {pair.left}
      {matched && <span className="ml-2 text-xs text-status-success-text/70">✓ {pair.right}</span>}
    </div>
  )
}

function Chip({ pair, matched }: { pair: MatchingPair; matched: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: pair.cardId })
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-grab rounded-lg border p-3 text-sm transition-colors select-none ${
        matched
          ? 'border-neutral-200 text-neutral-600 line-through opacity-40 dark:border-(--hub-border)'
          : isDragging
            ? 'z-10 border-indigo-400 bg-indigo-600/20 shadow-lg'
            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-indigo-400 dark:border-(--hub-border) dark:bg-(--hub-sunken) dark:text-secondary'
      }`}
    >
      {pair.right}
    </div>
  )
}

/* ========================================================================= */
/* Generation Matrix Ladder Section (Slamecka & Graf 1978)                   */
/* ========================================================================= */

function GenerationLadderSection() {
  const [tier, setTier] = useState<GenerationTier>('stem_completion')
  const [concept, setConcept] = useState('Active Recall')
  const [explanation, setExplanation] = useState(
    'Retrieving memories strengthens synaptic connections and reduces forgetting curve decay',
  )
  const [evaluationResult, setEvaluationResult] = useState<GenerationEvaluationResult | null>(null)
  const [startTime, setStartTime] = useState(Date.now())

  const { data } = useQuery<{ ok?: boolean; ladder: GenerationLadder }>({
    queryKey: ['generation-ladder', concept, explanation, tier],
    queryFn: () =>
      apiSend<{ ok?: boolean; ladder: GenerationLadder }>('/api/cognitive/generation', 'POST', {
        concept,
        explanation,
        tier,
      }),
  })

  const handleSubmitAttempt = async (attempt: string) => {
    const latencyMs = Date.now() - startTime
    const res = await apiSend<{ ok?: boolean; result: GenerationEvaluationResult }>(
      '/api/cognitive/generation',
      'POST',
      {
        concept,
        tier,
        expectedAnswer: explanation,
        userAttempt: attempt,
        latencyMs,
      },
    )
    if (res.ok && res.result) {
      setEvaluationResult(res.result)
    }
  }

  const handleAdvanceTier = () => {
    if (evaluationResult?.recommendedNextTier) {
      setTier(evaluationResult.recommendedNextTier)
    } else {
      const nextMap: Record<GenerationTier, GenerationTier> = {
        stem_completion: 'semantic_anagram',
        semantic_anagram: 'reverse_query',
        reverse_query: 'analogy_synthesis',
        analogy_synthesis: 'stem_completion',
      }
      setTier(nextMap[tier])
    }
    setEvaluationResult(null)
    setStartTime(Date.now())
  }

  const presets = [
    {
      concept: 'Spaced Repetition',
      explanation:
        'Expanding review intervals optimize consolidation right before memory traces decay',
    },
    {
      concept: 'Interleaving',
      explanation:
        'Alternating distinct problem categories deepens discrimination capacity and flexible transfer',
    },
    {
      concept: 'Dual Coding',
      explanation:
        'Integrating verbal explanations with spatial diagrams forms dual retrieval pathways in memory',
    },
    {
      concept: 'Feynman Technique',
      explanation:
        'Explaining concepts in plain language without jargon exposes illusions of explanatory depth',
    },
  ]

  return (
    <div className="space-y-4">
      <Panel className="space-y-3">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-tertiary">
            Choose a concept to generate from memory:
          </span>
          <ChipPicker<string>
            label="Concept preset"
            items={presets.map((p) => ({ value: p.concept, label: p.concept }))}
            value={concept}
            onChange={(v) => {
              const preset = presets.find((p) => p.concept === v)
              setConcept(v)
              if (preset) setExplanation(preset.explanation)
              setEvaluationResult(null)
              setStartTime(Date.now())
            }}
          />
        </div>
      </Panel>

      {data?.ladder && (
        <GenerationMatrixHUD
          ladder={data.ladder}
          onSubmitAttempt={handleSubmitAttempt}
          evaluationResult={evaluationResult}
          onAdvanceTier={handleAdvanceTier}
        />
      )}
    </div>
  )
}

/* ========================================================================= */
/* Solo Boss Battles Section                                                 */
/* ========================================================================= */

function BossBattleSection() {
  const qc = useQueryClient()
  const bossQuery = useQuery<{
    ok: boolean
    active: BossBattleState | null
    roster: BossProfile[]
  }>({
    queryKey: ['boss-battle'],
    queryFn: () => apiGet('/api/games/boss'),
  })

  const startMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your game result'),
    mutationFn: (bossKey: string) =>
      apiSend('/api/games/boss', 'POST', { action: 'start', bossKey }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['boss-battle'] })
    },
  })

  const syncMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your game result'),
    mutationFn: () => apiSend('/api/games/boss', 'POST', { action: 'sync' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['boss-battle'] })
    },
  })

  const active = bossQuery.data?.active
  const roster = bossQuery.data?.roster ?? Object.values(BOSS_ROSTER)
  // GSAP moment: the boss roster cards rise in with a capped stagger as the
  // grid scrolls into view (reduced-motion keeps the static layout).
  const rosterRef = useGsapReveal()

  return (
    <div className="space-y-6">
      {bossQuery.isError && (
        <Callout tone="danger" title="Boss battle service unreachable">
          Active-battle state could not be loaded — the roster below still shows the built-in
          bosses.
        </Callout>
      )}
      {active && (
        <Panel className="space-y-4 border-indigo-500/30">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-3xl">{BOSS_ROSTER[active.bossKey]?.avatar ?? '⚔️'}</span>
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-strong">
                    {active.bossName}
                  </h2>
                  <p className="text-xs text-tertiary">
                    {BOSS_ROSTER[active.bossKey]?.title ?? 'Legendary Boss'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                tone={
                  active.status === 'victory'
                    ? 'success'
                    : active.status === 'defeat'
                      ? 'danger'
                      : 'neutral'
                }
              >
                {active.status.toUpperCase()}
              </Badge>
              {active.status === 'active' && (
                <Button
                  variant="primary"
                  onClick={() => syncMutation.mutate()}
                  disabled={syncMutation.isPending}
                >
                  <RefreshCw
                    className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`}
                  />
                  Sync Review Damage
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
              <div className="flex justify-between text-xs font-medium text-danger-text">
                <span className="flex items-center gap-1">
                  <Swords className="h-3.5 w-3.5" /> Boss Health
                </span>
                <span>
                  {active.currentHp} / {active.maxHp} HP
                </span>
              </div>
              <ProgressBar
                value={Math.max(0, active.currentHp) / (active.maxHp || 1)}
                className="[&>div]:bg-rose-500"
              />
            </div>

            <div className="space-y-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
              <div className="flex justify-between text-xs font-medium text-status-success-text">
                <span className="flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5" /> Your Health
                </span>
                <span>
                  {active.playerHp} / {active.playerMaxHp} HP
                </span>
              </div>
              <ProgressBar
                value={Math.max(0, active.playerHp) / (active.playerMaxHp || 1)}
                className="[&>div]:bg-emerald-500"
              />
            </div>
          </div>

          {active.status === 'active' ? (
            <p className="flex items-start gap-1.5 text-xs text-faint">
              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Review cards normally in the Study tab. Correct answers (Good/Easy) deal damage and
                trigger critical strikes. Incorrect answers (Again) leave you open to boss
                counterattacks!
              </span>
            </p>
          ) : active.status === 'victory' ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-status-warning-text" />
              <div className="mt-1 font-bold text-status-warning-text">
                Victory! You vanquished {active.bossName}!
              </div>
              <p className="text-xs text-faint mt-1">
                Your spaced repetition mastery prevailed against the forces of forgetting.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-center">
              <Shield className="mx-auto h-8 w-8 text-danger-text" />
              <div className="mt-1 font-bold text-danger-text">Defeat! You were overwhelmed!</div>
              <p className="text-xs text-faint mt-1">
                Review your weak cards and challenge the boss again.
              </p>
            </div>
          )}

          {active.turnHistory && active.turnHistory.length > 0 && (
            <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
              <div className="label">Recent Combat Turns</div>
              <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1 text-xs text-faint">
                {active.turnHistory
                  .slice(-5)
                  .reverse()
                  .map((t, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded bg-neutral-100 p-2 dark:bg-(--hub-panel)"
                    >
                      <span>
                        Turn {t.turn}: {t.description}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-status-success-text">
                        -{t.playerDamage} HP
                        {t.isCrit ? (
                          <>
                            <Zap className="h-3 w-3" aria-hidden="true" /> CRIT
                          </>
                        ) : null}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </Panel>
      )}

      <div>
        <h3 className="mb-3 text-lg font-bold tracking-tight">
          {active?.status === 'active' ? 'Boss Roster' : 'Choose Your Boss Challenge'}
        </h3>
        <div ref={rosterRef} className="grid gap-4 sm:grid-cols-3">
          {roster.map((boss) => (
            <Panel key={boss.key} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{boss.avatar}</span>
                  <div>
                    <div className="font-bold">{boss.name}</div>
                    <div className="text-xs text-tertiary">{boss.title}</div>
                  </div>
                </div>
                <p className="mt-2 text-xs text-faint leading-relaxed">{boss.description}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-faint">
                  <span>
                    HP: <strong className="text-danger-text">{boss.maxHp}</strong>
                  </span>
                  <span>
                    XP: <strong className="text-status-warning-text">+{boss.rewardXp}</strong>
                  </span>
                </div>
              </div>

              <Button
                variant={
                  active?.bossKey === boss.key && active.status === 'active' ? 'ghost' : 'primary'
                }
                disabled={
                  startMutation.isPending ||
                  (active?.bossKey === boss.key && active.status === 'active')
                }
                onClick={() => startMutation.mutate(boss.key)}
              >
                {active?.bossKey === boss.key && active.status === 'active'
                  ? 'Currently Fighting'
                  : 'Challenge Boss'}
              </Button>
            </Panel>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ========================================================================= */
/* Decentralized Gist Friends Leaderboard                                    */
/* ========================================================================= */

function SocialLeaderboardSection() {
  const qc = useQueryClient()
  const [alias, setAlias] = useState('')
  const [gistUrl, setGistUrl] = useState('')
  const [copied, setCopied] = useState(false)
  // Destructive confirm — removing a friend only happens through the dialog.
  const [friendToRemove, setFriendToRemove] = useState<{ id: number; alias: string } | null>(null)

  const socialQuery = useQuery<SocialResponse>({
    queryKey: ['social-leaderboard'],
    queryFn: () => apiGet('/api/social/leaderboard'),
  })

  const addFriendMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your game result'),
    mutationFn: (data: { alias: string; gistUrl: string }) =>
      apiSend('/api/social/leaderboard', 'POST', data),
    onSuccess: () => {
      setAlias('')
      setGistUrl('')
      void qc.invalidateQueries({ queryKey: ['social-leaderboard'] })
    },
  })

  const deleteFriendMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your game result'),
    mutationFn: (id: number) => apiSend(`/api/social/leaderboard?id=${id}`, 'DELETE'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['social-leaderboard'] })
    },
  })

  const syncFriendsMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your game result'),
    mutationFn: () =>
      apiSend<{ ok: boolean; synced: number; failed: { alias: string; reason: string }[] }>(
        '/api/social/leaderboard/sync',
        'POST',
        {},
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['social-leaderboard'] })
    },
  })

  const userStats = socialQuery.data?.user
  const friends = socialQuery.data?.friends ?? []
  const syncFailed = syncFriendsMutation.data?.failed ?? []

  // Combine user stats + friend stats for ranking
  const leaderboardEntries = [
    {
      id: 0,
      name: 'You',
      isSelf: true,
      xp: userStats?.weeklyXp ?? 0,
      streak: userStats?.streak ?? 0,
      reviews: userStats?.totalReviews ?? 0,
      level: userStats?.level ?? 1,
    },
    ...friends.map((f) => ({
      id: f.id,
      name: f.alias,
      isSelf: false,
      xp: f.stats?.weeklyXp ?? 0,
      streak: f.stats?.streak ?? 0,
      reviews: f.stats?.totalReviews ?? 0,
      level: f.stats?.level ?? 1,
    })),
  ].sort((a, b) => b.xp - a.xp)

  const handleCopyStats = () => {
    if (!userStats) return
    void navigator.clipboard.writeText(JSON.stringify(userStats, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* User Stats Card */}
      <Panel className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold text-strong">Decentralized Friends & Gist Sync</h3>
            <p className="text-xs text-tertiary">
              No central server required. Share your signed study stats envelope via a GitHub Gist
              URL with friends.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={handleCopyStats} disabled={!userStats}>
              {copied ? (
                <Check className="h-4 w-4 text-status-success-text" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? 'Copied Stats JSON!' : 'Copy Gist Payload'}
            </Button>
            <Button
              variant="ghost"
              disabled={syncFriendsMutation.isPending || friends.length === 0}
              onClick={() => syncFriendsMutation.mutate()}
              title="Fetch each friend's gist and refresh their stats"
            >
              {syncFriendsMutation.isPending ? 'Syncing…' : 'Sync now'}
            </Button>
          </div>
        </div>

        {socialQuery.isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-hidden="true">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : socialQuery.isError ? (
          <Callout tone="danger" title="Couldn't load your stats">
            The leaderboard endpoint did not respond — add-friend still works once it is back.
          </Callout>
        ) : userStats ? (
          <KeyMetricRow
            columns={4}
            metrics={[
              { label: 'Weekly XP', value: String(userStats.weeklyXp) },
              { label: 'Current Streak', value: `${userStats.streak}d` },
              { label: 'Cards Reviewed', value: String(userStats.totalReviews) },
              { label: 'Learner Level', value: `Lv. ${userStats.level}` },
            ]}
          />
        ) : null}
      </Panel>

      {/* Add Friend Form */}
      <Panel className="space-y-3">
        <h4 className="font-bold text-sm">Add a Friend via Gist</h4>
        <form
          className="grid gap-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!alias.trim() || !gistUrl.trim()) return
            addFriendMutation.mutate({ alias: alias.trim(), gistUrl: gistUrl.trim() })
          }}
        >
          <TextField
            label="Friend Alias"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="e.g. Alice"
          />
          <TextField
            label="Raw Gist / JSON URL"
            value={gistUrl}
            onChange={(e) => setGistUrl(e.target.value)}
            placeholder="https://gist.githubusercontent.com/.../raw"
          />
          <div className="flex items-end">
            <Button
              variant="primary"
              className="w-full"
              disabled={!alias.trim() || !gistUrl.trim() || addFriendMutation.isPending}
            >
              <Plus className="h-4 w-4" /> Add Friend
            </Button>
          </div>
        </form>
      </Panel>

      {/* Leaderboard Table */}
      <Panel className="space-y-3">
        <h4 className="font-bold text-sm">Friends Leaderboard</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs text-tertiary dark:border-(--hub-border)">
                <th className="pb-2 font-medium">Rank</th>
                <th className="pb-2 font-medium">Learner</th>
                <th className="pb-2 font-medium">Streak</th>
                <th className="pb-2 font-medium">Reviews</th>
                <th className="pb-2 font-medium">XP</th>
                <th className="pb-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
              {leaderboardEntries.map((entry, idx) => (
                <tr
                  key={entry.id + entry.name}
                  className={entry.isSelf ? 'bg-indigo-500/5 font-medium' : ''}
                >
                  <td className="py-2.5">
                    {idx === 0 ? (
                      <span className="inline-flex items-center gap-1 font-bold text-status-warning-text">
                        <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> 1
                      </span>
                    ) : idx === 1 ? (
                      <span className="inline-flex items-center gap-1 font-bold text-faint">
                        <Medal className="h-3.5 w-3.5" aria-hidden="true" /> 2
                      </span>
                    ) : idx === 2 ? (
                      <span className="inline-flex items-center gap-1 font-bold text-status-warning-text">
                        <Medal className="h-3.5 w-3.5" aria-hidden="true" /> 3
                      </span>
                    ) : (
                      <span className="text-tertiary">#{idx + 1}</span>
                    )}
                  </td>
                  <td className="py-2.5 flex items-center gap-1.5">
                    <span>{entry.name}</span>
                    {entry.isSelf && <Badge tone="accent">You</Badge>}
                  </td>
                  <td className="py-2.5 text-faint">{entry.streak}d</td>
                  <td className="py-2.5 text-faint">{entry.reviews}</td>
                  <td className="py-2.5 font-bold text-status-warning-text">{entry.xp} XP</td>
                  <td className="py-2.5 text-right">
                    {!entry.isSelf && (
                      <IconButton
                        label={`Remove ${entry.name}`}
                        onClick={() => setFriendToRemove({ id: entry.id, alias: entry.name })}
                        className="hover:text-danger-text"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {syncFailed.length > 0 && (
          <Callout tone="warning" title="Could not sync">
            {syncFailed.map((f) => `${f.alias} (${f.reason})`).join(', ')}
          </Callout>
        )}
      </Panel>

      {/* Destructive confirm — DELETE fires only from the dialog action. */}
      <AlertDialog
        open={friendToRemove !== null}
        onOpenChange={(open) => {
          if (!open) setFriendToRemove(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {friendToRemove?.alias}?</AlertDialogTitle>
            <AlertDialogDescription>
              They disappear from your leaderboard. Their own gist stats are untouched — you can
              re-add the gist URL later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep friend</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (friendToRemove) deleteFriendMutation.mutate(friendToRemove.id)
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ========================================================================= */
/* 4. 1v1 Review Duels Arena                                                 */
/* ========================================================================= */

interface DuelRecord {
  id: number
  player1Alias: string
  player2Alias: string
  winnerAlias: string | null
  player1Score: number
  player2Score: number
  completedAt: string
}

function DuelsArenaSection() {
  const qc = useQueryClient()
  const [inMatch, setInMatch] = useState(false)
  const [round, setRound] = useState(1)
  const [playerScore, setPlayerScore] = useState(0)
  const [botScore, setBotScore] = useState(0)
  const [matchDone, setMatchDone] = useState(false)
  const [winner, setWinner] = useState<string | null>(null)
  const [eloDelta, setEloDelta] = useState<number | null>(null)

  // Current round question
  const SAMPLE_DUEL_PROMPTS = [
    {
      q: 'Primary excitatory neurotransmitter in the mammalian brain?',
      a: 'Glutamate',
      options: ['GABA', 'Glutamate', 'Serotonin', 'Dopamine'],
    },
    {
      q: 'What is the powerhouse organelle of the eukaryotic cell?',
      a: 'Mitochondria',
      options: ['Ribosome', 'Mitochondria', 'Golgi', 'Nucleus'],
    },
    {
      q: 'Spaced repetition algorithm optimized by Learning HUB?',
      a: 'FSRS-6',
      options: ['SM-2', 'FSRS-6', 'Anki-Classic', 'Leitner'],
    },
    {
      q: 'Loss function used to optimize binary classification in ML?',
      a: 'Binary Cross-Entropy',
      options: ['Mean Squared Error', 'Binary Cross-Entropy', 'Hinge Loss', 'Huber Loss'],
    },
    {
      q: 'Brain structure essential for memory consolidation and spatial navigation?',
      a: 'Hippocampus',
      options: ['Amygdala', 'Hippocampus', 'Cerebellum', 'Thalamus'],
    },
  ]

  const currentPrompt = SAMPLE_DUEL_PROMPTS[(round - 1) % SAMPLE_DUEL_PROMPTS.length]!

  const duelsQuery = useQuery<{ ok: boolean; duels: DuelRecord[] }>({
    queryKey: ['duels-recent'],
    queryFn: () => apiGet<{ ok: boolean; duels: DuelRecord[] }>('/api/social/duels'),
  })

  const submitDuelMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your game result'),
    mutationFn: (data: {
      player1Alias: string
      player2Alias: string
      winnerAlias?: string
      player1Score: number
      player2Score: number
    }) => apiSend<DuelResult>('/api/social/duels', 'POST', data),
    onSuccess: (data) => {
      if (data.ok && data.eloUpdates) {
        setEloDelta(data.eloUpdates.player1.next - data.eloUpdates.player1.previous)
      }
      void qc.invalidateQueries({ queryKey: ['duels-recent'] })
    },
  })

  const startNewDuel = () => {
    setInMatch(true)
    setRound(1)
    setPlayerScore(0)
    setBotScore(0)
    setMatchDone(false)
    setWinner(null)
    setEloDelta(null)
  }

  const handlePickOption = (option: string) => {
    const isCorrect = option === currentPrompt.a
    const pts = isCorrect ? 130 : 0
    const newPlayerScore = playerScore + pts

    // Simulated opponent answer (70% accuracy)
    const botCorrect = Math.random() < 0.75
    const botPts = botCorrect ? Math.floor(100 + Math.random() * 40) : 0
    const newBotScore = botScore + botPts

    setPlayerScore(newPlayerScore)
    setBotScore(newBotScore)

    if (round >= 5) {
      setInMatch(false)
      setMatchDone(true)
      const matchWinner =
        newPlayerScore > newBotScore
          ? 'You'
          : newPlayerScore < newBotScore
            ? 'Ada Lovelace (Bot)'
            : 'Tie'
      setWinner(matchWinner)

      submitDuelMutation.mutate({
        player1Alias: 'You',
        player2Alias: 'Ada Lovelace (Bot)',
        winnerAlias: matchWinner === 'Tie' ? undefined : matchWinner,
        player1Score: newPlayerScore,
        player2Score: newBotScore,
      })
    } else {
      setRound((r) => r + 1)
    }
  }

  const recentDuels = duelsQuery.data?.duels ?? []

  return (
    <div className="space-y-6">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">1v1 Rapid-Recall Arena</h2>
            <p className="text-xs text-faint">
              Engage in fast 5-round recall duels. Correct answers earn points, with instant speed
              bonuses for rapid responses.
            </p>
          </div>
          {!inMatch && (
            <Button onClick={startNewDuel}>
              <Flame className="h-4 w-4 text-status-warning-text" /> Start 1v1 Duel
            </Button>
          )}
        </div>

        {/* Active Duel Arena */}
        {inMatch && (
          <div className="rounded-xl border border-indigo-500/40 bg-hub-accent/5 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-ac-text">
                Round {round} of 5
              </span>
              <div className="flex items-center gap-4 text-sm font-bold">
                <span className="text-status-success-text">You: {playerScore}</span>
                <span className="text-tertiary">vs</span>
                <span className="text-danger-text">Ada (Bot): {botScore}</span>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-(--glass-border) bg-(--hub-panel-2) p-4">
              <div className="text-base font-medium text-strong">{currentPrompt.q}</div>

              <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
                {currentPrompt.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => handlePickOption(opt)}
                    className="rounded-lg border border-(--glass-border) bg-(--hub-panel) p-3 text-left text-xs font-medium text-secondary transition-colors hover:border-indigo-500 hover:bg-indigo-600/10 hover:text-strong"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Duel Result Celebration */}
        {matchDone && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-center space-y-3">
            <div className="text-2xl font-bold flex items-center justify-center gap-2">
              <Trophy className="h-7 w-7 text-status-warning-text" />
              <span>{winner === 'You' ? 'Victory!' : winner === 'Tie' ? 'Draw!' : 'Defeat!'}</span>
            </div>
            <p className="text-xs text-secondary">
              Final score: <strong className="text-status-success-text">{playerScore}</strong> vs{' '}
              <strong className="text-danger-text">{botScore}</strong>
            </p>
            {eloDelta !== null && (
              <Badge tone={eloDelta >= 0 ? 'success' : 'neutral'}>
                {eloDelta >= 0 ? `+${eloDelta}` : eloDelta} Elo Rating
              </Badge>
            )}
            <div className="pt-2">
              <Button onClick={startNewDuel}>Rematch</Button>
            </div>
          </div>
        )}

        {/* Match History Table */}
        <div className="pt-2 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-faint">
            Recent Match History ({recentDuels.length})
          </h3>
          {duelsQuery.isPending ? (
            <div className="space-y-1" aria-hidden="true">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </div>
          ) : duelsQuery.isError ? (
            <Callout tone="danger" title="Match history unavailable">
              Recent duels could not be loaded.
            </Callout>
          ) : recentDuels.length === 0 ? (
            <EmptyState title="No duels yet">
              Start a 1v1 duel above to test your recall speed.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-(--glass-border) text-tertiary">
                    <th className="pb-2 font-medium">Match</th>
                    <th className="pb-2 font-medium">Score</th>
                    <th className="pb-2 font-medium">Winner</th>
                    <th className="pb-2 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--hub-border)">
                  {recentDuels.map((d) => (
                    <tr key={d.id} className="py-2.5">
                      <td className="py-2.5 font-medium">
                        {d.player1Alias} vs {d.player2Alias}
                      </td>
                      <td className="py-2.5 text-faint font-mono">
                        {d.player1Score} - {d.player2Score}
                      </td>
                      <td className="py-2.5">
                        <Badge tone={d.winnerAlias === 'You' ? 'success' : 'neutral'}>
                          {d.winnerAlias ?? 'Draw'}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right text-tertiary">
                        {new Date(d.completedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Panel>
    </div>
  )
}
