/**
 * Browser harness for /arena-3d (S4-S65). `?state=setup|duel|summary|settle-twice&lang=en|ar`.
 * The page's default export is mounted as it is, inside a stand-in for AppShell's content box.
 * `duel`, `summary` and `settle-twice` drive the page's own buttons (deck, start, reveal, Sure,
 * Good, play again), so the HUD is what a run really draws. The 3D canvas is decorative; shoot with
 * reduced motion for the DOM version. API answers are a fetch stub in the shapes
 * `app/arena-3d/page.tsx` reads.
 *
 * `POST /api/arena` does not answer a canned settlement (#3274). It derives the settlement from the
 * exchanges the page sent - rounds, correct, accuracy, best combo, score, coins, xp - appends it
 * under the run id the session issued, and answers a later `/api/arena/history` with that run in it.
 * Two runs therefore produce two settlements that differ in the numbers, which is what makes "the
 * arena scored the round that was played" assertable. `window.__arena` exposes the settlements and
 * the recorded calls; `settle-twice` plays two runs so a probe can compare them.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import Arena3DPage from '../app/arena-3d/page'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { guardianConfig } from '@learning-hub/core/arena'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') ?? 'setup'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
  window.localStorage.setItem('lh-onboarding-dismissed', '1')
} catch {
  // English page; the probe reports the language.
}

const now = Date.now()
const past = new Date(now - 864e5).toISOString()
const fronts = [
  ['What does the mitochondrion do with pyruvate?', 'It feeds it into the Krebs cycle.'],
  ['ما وظيفة الريبوسوم؟', 'يبني البروتين.'],
  [
    'Name the three stages of cellular respiration.',
    'Glycolysis, Krebs cycle, electron transport.',
  ],
  ['What is the net ATP yield of glycolysis?', 'Two ATP.'],
  ['Where does the Krebs cycle run?', 'The mitochondrial matrix.'],
]
const cards = fronts.map(([front, back], i) => ({
  id: 500 + i,
  deckId: 1,
  type: 'basic',
  content: { basic: { front, back } },
  tags: [],
  due: past,
}))
const history = {
  ok: true,
  stats: {
    runs: 7,
    victories: 5,
    defeats: 2,
    winRate: 0.71,
    rounds: 64,
    correct: 49,
    accuracy: 0.77,
    bestCombo: 9,
    bestScore: 1840,
    totalCoins: 212,
    totalXp: 960,
    winStreak: 2,
  },
  pace: { sampleRuns: 5, medianMsPerCard: 6200 },
  runs: [
    {
      id: 7,
      result: 'victory',
      rounds: 10,
      correct: 8,
      bestCombo: 6,
      score: 1620,
      coins: 30,
      xp: 120,
      createdAt: new Date(now - 36e5).toISOString(),
    },
    {
      id: 6,
      result: 'defeat',
      rounds: 10,
      correct: 5,
      bestCombo: 3,
      score: 640,
      coins: 5,
      xp: 50,
      createdAt: new Date(now - 864e5).toISOString(),
    },
  ],
  bestRunId: 4,
  trial: {
    weekKey: '2026-W49',
    key: 'combo-chain',
    name: 'Combo chain',
    description: 'Reach a combo of 8 in any run this week.',
    target: 8,
    progress: 6,
    done: false,
  },
  perGuardian: [
    {
      archetype: 'warden',
      runs: 4,
      victories: 3,
      winRate: 0.75,
      rounds: 40,
      correct: 31,
      accuracy: 0.78,
      bestCombo: 9,
      bestScore: 1840,
      bossWins: 0,
    },
  ],
  trend: [
    {
      runId: 'r5',
      accuracy: 0.6,
      result: 'defeat',
      createdAt: new Date(now - 3 * 864e5).toISOString(),
    },
    {
      runId: 'r6',
      accuracy: 0.5,
      result: 'defeat',
      createdAt: new Date(now - 864e5).toISOString(),
    },
    {
      runId: 'r7',
      accuracy: 0.8,
      result: 'victory',
      createdAt: new Date(now - 36e5).toISOString(),
    },
  ],
  insight: { direction: 'up', deltaPercent: 12 },
  perDeck: [
    {
      deckId: 1,
      name: 'Biology 101',
      emoji: '🧬',
      runs: 7,
      victories: 5,
      winRate: 0.71,
      rounds: 64,
      correct: 49,
      accuracy: 0.77,
      bestCombo: 9,
      bestScore: 1840,
    },
  ],
}
const session = {
  ok: true,
  runId: 'run-harness-1',
  cards,
  limit: 5,
  config: guardianConfig('warden'),
  guardian: {
    archetype: 'warden',
    name: 'The Warden',
    tagline: 'A measured duel. The baseline guardian.',
    boss: false,
  },
  modifier: null,
}
/**
 * One settled run, as the harness holds it. `runId` is the identity the session issued and the page
 * settles against; `rowId` is the id its history row carries, so the run list keeps numeric ids like
 * the ones it already holds. A settlement is merged by `runId`: settling the same run twice replaces
 * its row instead of appending a second copy.
 */
interface SettledRun {
  runId: string
  rowId: number
  result: 'victory' | 'defeat'
  rounds: number
  correct: number
  accuracy: number
  bestCombo: number
  crits: number
  score: number
  coins: number
  xp: number
  createdAt: string
}

/** A request the page made, in order: what it sent and what it was answered. */
interface HarnessCall {
  method: string
  path: string
  body: unknown
  status: number
}

const calls: HarnessCall[] = []
const settlements: SettledRun[] = []
/** Each session read is a new run, the way a server issues one per start. */
let sessionsServed = 0
let nextRowId = 900

/** The exchanges the page settles with: card, grade, confidence and time. No crit flag is sent. */
interface SettleBody {
  runId?: string
  exchanges?: { cardId?: number; grade?: number; confidence?: number; timeMs?: number }[]
  bestCombo?: number
  result?: string
}

/** The longest run of grades 3 and above, in the order they were sent. */
function comboOf(exchanges: { grade?: number }[]): number {
  let best = 0
  let run = 0
  for (const exchange of exchanges) {
    if (Number(exchange.grade) >= 3) {
      run += 1
      best = Math.max(best, run)
    } else run = 0
  }
  return best
}

/**
 * The settlement the POST answers, derived from what the page sent. Score, coins and xp are a
 * function of the rounds and the grades in them, so two different runs cannot answer the same
 * numbers; `crits` is 0 because the body carries no crit flag and the fixture will not invent one.
 */
function settle(body: SettleBody): SettledRun {
  const exchanges = Array.isArray(body.exchanges) ? body.exchanges : []
  const rounds = exchanges.length
  const correct = exchanges.filter((exchange) => Number(exchange.grade) >= 3).length
  const bestCombo = Number.isFinite(body.bestCombo) ? Number(body.bestCombo) : comboOf(exchanges)
  const result =
    body.result === 'victory' || body.result === 'defeat'
      ? body.result
      : correct * 2 >= rounds
        ? 'victory'
        : 'defeat'
  const score = correct * 120 + bestCombo * 60 + rounds * 20
  const row: SettledRun = {
    runId: String(body.runId ?? ''),
    rowId: nextRowId,
    result,
    rounds,
    correct,
    accuracy: rounds ? Math.round((correct / rounds) * 100) / 100 : 0,
    bestCombo,
    crits: 0,
    score,
    coins: Math.round(score / 60),
    xp: correct * 10 + rounds * 4,
    createdAt: new Date().toISOString(),
  }
  const at = settlements.findIndex((settled) => settled.runId === row.runId)
  if (at >= 0) settlements[at] = { ...row, rowId: settlements[at]!.rowId }
  else {
    nextRowId += 1
    settlements.push(row)
  }
  return settlements[at >= 0 ? at : settlements.length - 1]!
}

/** The response shape `SettlementResponse` in the page, built from the row that was stored. */
function settlementResponse(row: SettledRun) {
  return {
    ok: true,
    schedule: [],
    summary: {
      result: row.result,
      rounds: row.rounds,
      correct: row.correct,
      accuracy: row.accuracy,
      bestCombo: row.bestCombo,
      crits: row.crits,
      score: row.score,
      coins: row.coins,
      xp: row.xp,
    },
    reviewXp: Math.round(row.xp / 3),
    coinsAwarded: row.coins,
    coinBalance: 212 + settlements.reduce((sum, settled) => sum + settled.coins, 0),
    achievements: [],
    streak: { current: 3, best: 4 },
    drill: null,
  }
}

/**
 * What a later history read answers: the settled runs first, and the totals moved by them, so a
 * write that landed shows up in the next read rather than only in the response that made it.
 */
function historyPayload() {
  const settled = settlements.map((row) => ({
    id: row.rowId,
    result: row.result,
    rounds: row.rounds,
    correct: row.correct,
    bestCombo: row.bestCombo,
    score: row.score,
    coins: row.coins,
    xp: row.xp,
    createdAt: row.createdAt,
  }))
  const rounds = history.stats.rounds + settlements.reduce((sum, row) => sum + row.rounds, 0)
  const correct = history.stats.correct + settlements.reduce((sum, row) => sum + row.correct, 0)
  return {
    ...history,
    runs: [...settled, ...history.runs],
    stats: {
      ...history.stats,
      runs: history.stats.runs + settlements.length,
      rounds,
      correct,
      accuracy: rounds ? Math.round((correct / rounds) * 100) / 100 : 0,
      bestCombo: Math.max(history.stats.bestCombo, ...settlements.map((row) => row.bestCombo), 0),
      bestScore: Math.max(history.stats.bestScore, ...settlements.map((row) => row.score), 0),
      totalCoins: history.stats.totalCoins + settlements.reduce((sum, row) => sum + row.coins, 0),
      totalXp: history.stats.totalXp + settlements.reduce((sum, row) => sum + row.xp, 0),
    },
  }
}
const progress = {
  rank: {
    points: 4300,
    tier: { key: 'archon', name: 'Archon', min: 4000 },
    next: null,
    intoTier: 300,
    tierSpan: 0,
    progressPct: 100,
  },
  heatmap: {
    days: Array.from({ length: 28 }, (_, i) => ({
      date: new Date(now - (27 - i) * 864e5).toISOString().slice(0, 10),
      runs: i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0,
      level: (i % 5 === 0 ? 3 : i % 3 === 0 ? 1 : 0) as 0 | 1 | 3,
    })),
    totalRuns: 12,
    activeDays: 9,
    currentStreak: 2,
    longestStreak: 4,
    busiestDay: null,
  },
}
const nemesis = {
  sampledRuns: 7,
  cardsSeen: 5,
  tiers: { new: 1, shaky: 1, learning: 1, steady: 1, mastered: 1 },
  nemeses: [
    {
      cardId: 501,
      front: 'ما وظيفة الريبوسوم؟',
      format: 'basic',
      attempts: 6,
      correct: 2,
      misses: 4,
      accuracy: 0.33,
      overconfidentMisses: 2,
      avgTimeMs: 7400,
      correctStreak: 0,
      worstMissStreak: 3,
      recentDelta: -0.2,
      tier: 'shaky',
      nemesisScore: 0.81,
    },
  ],
  redeemed: [],
}
const realFetch = window.fetch.bind(window)

function respond(method: string, path: string, body: unknown, out: unknown) {
  calls.push({ method, path, body, status: 200 })
  return new Response(JSON.stringify(out), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  const method = (init?.method ?? 'GET').toUpperCase()
  const path = url.split('?')[0] ?? url
  if (!path.includes('/api/')) return realFetch(input, init)
  const raw = init?.body ? String(init.body) : ''
  const sent = raw ? (JSON.parse(raw) as unknown) : undefined
  if (path === '/api/arena/history') return respond(method, path, sent, historyPayload())
  if (path === '/api/arena/progress') return respond(method, path, sent, progress)
  if (path === '/api/arena/nemesis') return respond(method, path, sent, nemesis)
  if (path === '/api/arena' && method === 'POST')
    return respond(method, path, sent, settlementResponse(settle((sent ?? {}) as SettleBody)))
  if (path === '/api/arena') {
    sessionsServed += 1
    return respond(method, path, sent, { ...session, runId: `run-harness-${sessionsServed}` })
  }
  if (path === '/api/decks')
    return respond(method, path, sent, {
      decks: [{ id: 1, name: 'Biology 101', emoji: '🧬', due: 5 }],
    })
  return respond(method, path, sent, { ok: true })
}) as typeof window.fetch

// The settlements and the request log, for a preset's interact and check (#3274). `__harnessCalls`
// is the name write-proofs.mjs reads, so a declared `writes` entry is asserted against this log.
;(window as unknown as { __arena: unknown }).__arena = {
  settlements: () => settlements,
  calls: () => calls,
  history: () => historyPayload(),
}
;(window as unknown as { __harnessCalls: unknown }).__harnessCalls = () => calls

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function waitFor<T>(find: () => T | null | undefined, ms = 8000): Promise<T | null> {
  const end = Date.now() + ms
  while (Date.now() < end) {
    const hit = find()
    if (hit) return hit
    await sleep(100)
  }
  return null
}
const byId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)

/** One run through the page's own controls: start, then one answer per grade given. */
async function playRun(grades: boolean[]) {
  ;(await waitFor(() => byId('arena-start')))?.click()
  await waitFor(() => byId('arena-session'))
  for (const good of grades) await answer(good)
  await waitFor(() => byId('arena-results'))
}

async function drive() {
  if (state === 'setup') return
  const deck = await waitFor(() => byId('arena-deck-1'))
  deck?.click()
  await sleep(150)
  if (state === 'duel') {
    ;(await waitFor(() => byId('arena-start')))?.click()
    await waitFor(() => byId('arena-session'))
    // One answer in, so the HP bar, combo and guardian bar are not at their starting values.
    await answer(true)
    await answer(false)
    return
  }
  if (state === 'settle-twice') {
    // Two runs, so two settlements with different numbers land in the store. The deck stays
    // selected across play-again, so the second run only has to press start.
    await playRun(cards.map(() => true))
    ;(await waitFor(() => byId('arena-play-again')))?.click()
    await waitFor(() => byId('arena-setup'))
    await sleep(150)
    await playRun(cards.map((_, index) => index !== 1))
    return
  }
  await playRun(cards.map(() => true))
}
async function answer(good: boolean) {
  const reveal = await waitFor(() => byId('arena-reveal'), 4000)
  if (!reveal) return
  reveal.click()
  await waitFor(() => byId('arena-card-back'), 3000)
  const sure = [...document.querySelectorAll<HTMLElement>('[role="radio"]')][1]
  sure?.click()
  await sleep(100)
  byId(good ? 'arena-grade-3' : 'arena-grade-1')?.click()
  await sleep(400)
}

void ensureCatalog(lang).then(() => {
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/arena-3d')
  createRoot(document.getElementById('root')!).render(
    <LayoutTree>
      <div id="screen" className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6" data-state={state}>
        <Arena3DPage />
      </div>
    </LayoutTree>,
  )
  void drive()
})
