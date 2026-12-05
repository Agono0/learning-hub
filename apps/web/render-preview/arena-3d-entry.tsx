/**
 * Browser harness for /arena-3d (S4-S65). `?state=setup|duel|summary&lang=en|ar`.
 * The page's default export is mounted as it is, inside a stand-in for AppShell's content box.
 * `duel` and `summary` drive the page's own buttons (deck, start, reveal, Sure, Good), so the HUD
 * is what a run really draws. The 3D canvas is decorative; shoot with reduced motion for the DOM
 * version. API answers are a fetch stub in the shapes `app/arena-3d/page.tsx` reads.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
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
const settlement = {
  ok: true,
  schedule: [],
  summary: {
    result: 'victory',
    rounds: 5,
    correct: 5,
    accuracy: 1,
    bestCombo: 5,
    crits: 2,
    score: 980,
    coins: 18,
    xp: 70,
  },
  reviewXp: 25,
  coinsAwarded: 18,
  coinBalance: 230,
  achievements: [],
  streak: { current: 3, best: 4 },
  drill: null,
}
const progress = {
  rank: {
    points: 340,
    tier: { key: 'silver', name: 'Silver', min: 200 },
    next: { key: 'gold', name: 'Gold', min: 500 },
    intoTier: 140,
    tierSpan: 300,
    progressPct: 47,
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
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  const method = (init?.method ?? 'GET').toUpperCase()
  const json = (b: unknown) =>
    new Response(JSON.stringify(b), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (url.includes('/api/arena/history')) return json(history)
  if (url.includes('/api/arena/progress')) return json(progress)
  if (url.includes('/api/arena/nemesis')) return json(nemesis)
  if (url.includes('/api/arena') && method === 'POST') return json(settlement)
  if (url.includes('/api/arena?')) return json(session)
  if (url.includes('/api/decks'))
    return json({ decks: [{ id: 1, name: 'Biology 101', emoji: '🧬', due: 5 }] })
  if (url.includes('/api/')) return json({ ok: true })
  return realFetch(input, init)
}) as typeof window.fetch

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

async function drive() {
  if (state === 'setup') return
  const deck = await waitFor(() => byId('arena-deck-1'))
  deck?.click()
  await sleep(150)
  ;(await waitFor(() => byId('arena-start')))?.click()
  await waitFor(() => byId('arena-session'))
  if (state === 'duel') {
    // One answer in, so the HP bar, combo and guardian bar are not at their starting values.
    await answer(true)
    await answer(false)
    return
  }
  for (let i = 0; i < cards.length; i++) await answer(true)
  await waitFor(() => byId('arena-results'))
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
  createRoot(document.getElementById('root')!).render(
    <div id="screen" className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6" data-state={state}>
      <Arena3DPage />
    </div>,
  )
  void drive()
})
