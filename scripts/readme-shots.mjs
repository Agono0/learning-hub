/**
 * README screenshot generator (Atelier palette, light + dark).
 *
 * Boots the PRODUCTION web build (`npm run build` first) on an isolated clone of
 * data/learning-hub.db seeded with a small demo library, then captures
 * viewport-sized PNGs of the main screens. Nothing here touches a real database.
 *
 * Usage: node scripts/readme-shots.mjs [OUT_DIR]   (default docs/assets/screenshots)
 * In CI: .github/workflows/readme-screenshots.yml uploads OUT_DIR as an artifact.
 */
import { spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import Database from 'better-sqlite3'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const webDir = path.join(root, 'apps/web')
const OUT = path.resolve(process.argv[2] ?? path.join(root, 'docs/assets/screenshots'))
const PORT = Number(process.env.SHOTS_PORT ?? 3210)
const BASE = `http://localhost:${PORT}`

const baseDb = path.join(root, 'data', 'learning-hub.db')
if (!existsSync(baseDb)) throw new Error('run `npm run db:push && npm run db:seed` first')
if (!existsSync(path.join(webDir, '.next', 'BUILD_ID')))
  throw new Error('run `npm run build` first')
mkdirSync(path.join(root, 'data', 'test-dbs'), { recursive: true })
const clone = path.join(root, 'data', 'test-dbs', `readme-shots-${process.pid}.db`)
copyFileSync(baseDb, clone)

const DECKS = {
  'Cell biology': [
    '🧬',
    [
      ['What does the mitochondrion produce?', 'ATP, through oxidative phosphorylation.'],
      ['Which organelle packages proteins for export?', 'The Golgi apparatus.'],
      ['What is the role of ribosomes?', 'They translate mRNA into protein.'],
      ['Where does glycolysis take place?', 'In the cytosol.'],
      [
        'What separates the nucleus from the cytoplasm?',
        'The nuclear envelope, a double membrane.',
      ],
      ['What do lysosomes contain?', 'Hydrolytic enzymes that break down waste.'],
      ['Name the phases of mitosis in order.', 'Prophase, metaphase, anaphase, telophase.'],
      ['What is osmosis?', 'Net movement of water across a semipermeable membrane.'],
    ],
  ],
  'Linear algebra': [
    '📐',
    [
      ['When is a square matrix invertible?', 'When its determinant is non-zero.'],
      ['What is an eigenvector?', 'A vector whose direction is unchanged by the transformation.'],
      ['Define the rank of a matrix.', 'The dimension of its column space.'],
      ['What does orthogonal mean for two vectors?', 'Their dot product is zero.'],
      ['What is the null space?', 'All vectors x with Ax = 0.'],
      ['State the rank-nullity theorem.', 'rank(A) + nullity(A) = number of columns.'],
    ],
  ],
  'Spanish A2': [
    '🌍',
    [
      ['How do you say "I would like a coffee"?', 'Quisiera un café.'],
      ['Past tense of "ir" for yo?', 'Fui.'],
      ['"Ayer" means…', 'Yesterday.'],
      ['Ser or estar: "She is tired"?', 'Está cansada (estar, temporary state).'],
      ['"La cuenta, por favor" means…', 'The bill, please.'],
    ],
  ],
  'Ancient Egypt': [
    '🏺',
    [
      ['Which stone helped decode hieroglyphs?', 'The Rosetta Stone.'],
      ['Who built the Great Pyramid of Giza?', 'Pharaoh Khufu (Fourth Dynasty).'],
      ['What river was the lifeline of Egypt?', 'The Nile.'],
      ['What was Hatshepsut known for?', 'A long reign and the Deir el-Bahari temple.'],
    ],
  ],
}
{
  const db = new Database(clone)
  const now = new Date().toISOString()
  const day = 86400000
  const insertDeck = db.prepare('INSERT INTO decks (name, emoji, created_at) VALUES (?, ?, ?)')
  const insertCard = db.prepare(
    "INSERT INTO cards (deck_id, type, content, tags, due, created_at) VALUES (?, 'basic', ?, '[]', ?, ?)",
  )
  for (const [name, [emoji, cards]] of Object.entries(DECKS)) {
    db.prepare('DELETE FROM cards WHERE deck_id IN (SELECT id FROM decks WHERE name = ?)').run(name)
    db.prepare('DELETE FROM decks WHERE name = ?').run(name)
    const d = insertDeck.run(name, emoji, now)
    cards.forEach(([front, back], i) => {
      const due = new Date(Date.now() + (i % 3 === 2 ? 2 * day : -1000)).toISOString()
      insertCard.run(d.lastInsertRowid, JSON.stringify({ basic: { front, back } }), due, now)
    })
  }
  // Demo history: 24 days of reviews + XP so streak, XP and analytics show real shapes.
  const cardIds = db
    .prepare('SELECT id FROM cards')
    .all()
    .map((r) => r.id)
  const insertLog = db.prepare(
    'INSERT OR IGNORE INTO revlog (id, card_id, rating, state, elapsed_days, scheduled_days, time_ms, confidence, reviewed_at) VALUES (?,?,?,?,?,?,?,1,?)',
  )
  const insertXp = db.prepare(
    'INSERT INTO xp_events (source, amount, meta, created_at) VALUES (?,?,?,?)',
  )
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let back = 24; back >= 0; back--) {
    const n = 8 + Math.floor(rnd() * 14)
    for (let i = 0; i < n; i++) {
      const at = new Date(Date.now() - back * day - Math.floor(rnd() * 8) * 3600000 - i * 60000)
      const r = rnd()
      const rating = r < 0.08 ? 1 : r < 0.2 ? 2 : r < 0.85 ? 3 : 4
      const card = cardIds[Math.floor(rnd() * cardIds.length)]
      insertLog.run(
        at.getTime(),
        card,
        rating,
        2,
        1 + Math.floor(rnd() * 9),
        2 + Math.floor(rnd() * 12),
        3000 + Math.floor(rnd() * 9000),
        at.toISOString(),
      )
      insertXp.run('review', 10, null, at.toISOString())
    }
  }
  const today = new Date().toISOString().slice(0, 10)
  const hasStreak = db.prepare('SELECT id FROM streaks LIMIT 1').get()
  if (hasStreak) {
    db.prepare('UPDATE streaks SET current = 24, best = 24, last_active_date = ?').run(today)
  } else {
    db.prepare(
      'INSERT INTO streaks (current, best, last_active_date, freezes, updated_at) VALUES (24, 24, ?, 2, ?)',
    ).run(today, now)
  }
  db.close()
}

const nextBin = createRequire(path.join(webDir, 'package.json')).resolve('next/dist/bin/next')
const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT)], {
  cwd: webDir,
  env: { ...process.env, LEARNING_HUB_DB: clone },
  stdio: 'inherit',
})
const cleanup = () => {
  server.kill('SIGTERM')
  for (const s of ['', '-wal', '-shm']) rmSync(clone + s, { force: true })
}

async function waitUp() {
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    try {
      if ((await fetch(BASE, { signal: AbortSignal.timeout(2500) })).ok) return
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  throw new Error('server never came up')
}

// name, route, optional action run after load
const SCREENS = [
  ['dashboard', ''],
  ['review', 'review'],
  ['decks', 'decks'],
  ['courses', 'courses'],
  ['focus', 'focus'],
  ['analytics', 'analytics'],
  ['notes', 'notes'],
  ['settings', 'settings'],
]

try {
  await waitUp()
  mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    })
    await ctx.addInitScript((t) => {
      try {
        localStorage.setItem('lh-theme', t)
        localStorage.setItem('lh-palette', 'atelier')
        localStorage.setItem('lh-onboarding-dismissed', '1')
      } catch {}
    }, theme)
    const page = await ctx.newPage()
    // user_settings.theme (DB) wins over localStorage, so pin it on the settings read.
    await page.route('**/api/settings', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      const res = await route.fetch()
      const json = await res.json()
      json.settings = { ...json.settings, theme }
      await route.fulfill({ response: res, json })
    })
    for (const [name, route] of SCREENS) {
      await page.goto(`${BASE}/${route}`, { waitUntil: 'load', timeout: 60_000 })
      await page.waitForTimeout(2500)
      await page.screenshot({ path: path.join(OUT, `${name}-${theme}.png`) })
      console.log(`ok ${name}-${theme}`)
    }
    await ctx.close()
  }
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    serviceWorkers: 'block',
  })
  await phone.addInitScript(() => {
    try {
      localStorage.setItem('lh-theme', 'light')
      localStorage.setItem('lh-palette', 'atelier')
      localStorage.setItem('lh-onboarding-dismissed', '1')
    } catch {}
  })
  const pp = await phone.newPage()
  await pp.route('**/api/settings', async (route) => {
    if (route.request().method() !== 'GET') return route.continue()
    const res = await route.fetch()
    const json = await res.json()
    json.settings = { ...json.settings, theme: 'light' }
    await route.fulfill({ response: res, json })
  })
  for (const [name, route] of [SCREENS[0], SCREENS[1]]) {
    await pp.goto(`${BASE}/${route}`, { waitUntil: 'load', timeout: 60_000 })
    await pp.waitForTimeout(2500)
    await pp.screenshot({ path: path.join(OUT, `${name}-phone.png`) })
    console.log(`ok ${name}-phone`)
  }
  await browser.close()
} catch (err) {
  console.error(err)
  process.exitCode = 1
} finally {
  cleanup()
}
