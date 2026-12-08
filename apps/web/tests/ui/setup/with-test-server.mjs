/**
 * Ephemeral server wrapper for the Playwright smoke suite (`npm run test:ui`).
 *
 * Reads nothing from the developer database. It creates a fresh file at
 * `data/test-dbs/ui-smoke-<port>-<pid>-<ts>.db` (the name carries port and pid so parallel shards
 * on one machine never collide), builds the schema into it with `packages/db/src/push.ts` and the
 * curated rows with `packages/db/src/seed.ts` - both pointed at the clone through `LEARNING_HUB_DB`,
 * so `resolveDbPath()` never falls back to the developer's file - writes a tiny UI fixture deck into
 * the clone, then boots `next dev` on port 3100 with `LEARNING_HUB_DB` pointed at the clone. The
 * clone is deleted on exit.
 *
 * A clean runner therefore needs no `db:push`, no `db:seed` and no existing database: the harness
 * used to copy `data/learning-hub.db` as a schema source and refuse to start without it, which is
 * why the release workflow seeds the repo database before the render step (issue #7020).
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'

const here = path.dirname(fileURLToPath(import.meta.url))
const webDir = path.resolve(here, '../../..') // apps/web
const rootDir = path.resolve(webDir, '../..') // repo root
const PORT = process.env.UI_SMOKE_PORT ?? 3100

// Production mode serves an existing build. Fail loudly instead of letting `next start` exit
// into a green-looking skip when the bundle is missing.
if (process.env.LH_PROD === '1' && !existsSync(path.join(webDir, '.next', 'BUILD_ID'))) {
  console.error(
    '[ui-smoke] LH_PROD=1 but apps/web/.next/BUILD_ID is missing — run `npm run build` first.',
  )
  process.exit(1)
}

const testDir = path.join(rootDir, 'data', 'test-dbs')
mkdirSync(testDir, { recursive: true })

const clone = path.join(testDir, `ui-smoke-${PORT}-${process.pid}-${Date.now()}.db`)

// The repo root's require context, the same resolution the pairing step below uses: npm may hoist
// tsx to the root, and spawning node on the CLI avoids a shell and the Windows .cmd shims.
const tsxBin = createRequire(path.join(rootDir, 'package.json')).resolve('tsx/cli')

// The clone starts empty, so the two things the copy used to inherit have to be built into it:
// `push.ts` applies ensureSchemaTables, ensureSchemaIndexes, runMigrations and ensureViews through
// `getRawDb()`, and `seed.ts` is idempotent by its own header. `LEARNING_HUB_DB` is what
// `resolveDbPath()` reads first, so neither step can touch the developer's database.
for (const [label, script] of [
  ['schema', path.join(rootDir, 'packages/db/src/push.ts')],
  ['seed', path.join(rootDir, 'packages/db/src/seed.ts')],
]) {
  const step = spawnSync(process.execPath, [tsxBin, script], {
    cwd: rootDir,
    env: {
      ...process.env,
      LEARNING_HUB_DB: clone,
      // `seed.ts` refuses a production environment or a production-looking path (seed-guard.ts).
      // The target here is a throwaway file, so the step is told what it is even when the caller's
      // shell exported NODE_ENV=production for a production build.
      ...(label === 'seed' ? { NODE_ENV: 'test' } : {}),
    },
    stdio: 'inherit',
  })
  if (step.status !== 0) {
    console.error(`[ui-smoke] could not prepare the smoke database: the ${label} step failed`)
    rmSync(clone, { force: true })
    process.exit(1)
  }
}

// ── UI fixture: one deck with five due basic cards ──────────────────────────
// Created directly in the throwaway clone (grading still goes through the
// review service at runtime — this only creates queue input).
{
  const db = new Database(clone)
  const now = new Date().toISOString()
  db.prepare('DELETE FROM cards WHERE deck_id IN (SELECT id FROM decks WHERE name = ?)').run(
    'Smoke Test Deck',
  )
  db.prepare('DELETE FROM decks WHERE name = ?').run('Smoke Test Deck')
  const deck = db
    .prepare('INSERT INTO decks (name, emoji, created_at) VALUES (?, ?, ?)')
    .run('Smoke Test Deck', '🧪', now)
  const insertCard = db.prepare(
    "INSERT INTO cards (deck_id, type, content, tags, due, created_at) VALUES (?, 'basic', ?, '[]', ?, ?)",
  )
  for (let i = 1; i <= 5; i++) {
    insertCard.run(
      deck.lastInsertRowid,
      JSON.stringify({
        basic: { front: `Smoke card ${i}: what is ${i} + ${i}?`, back: `${2 * i}` },
      }),
      now,
      now,
    )
  }
  // Mixed-script fixture (separate deck so the Smoke Test Deck flow is unchanged): one
  // Arabic-first card and one English-first card with an Arabic phrase inside.
  db.prepare('DELETE FROM cards WHERE deck_id IN (SELECT id FROM decks WHERE name = ?)').run(
    'Arabic Mixed Deck',
  )
  db.prepare('DELETE FROM decks WHERE name = ?').run('Arabic Mixed Deck')
  const mixedDeck = db
    .prepare('INSERT INTO decks (name, emoji, created_at) VALUES (?, ?, ?)')
    .run('Arabic Mixed Deck', '🌍', now)
  for (const basic of [
    { front: 'ما هي عاصمة مصر؟', back: 'القاهرة (Cairo)' },
    {
      front: 'What does «التكرار المتباعد» mean in Anki?',
      back: 'Spaced repetition: مراجعة البطاقة قبل نسيانها',
    },
  ]) {
    insertCard.run(mixedDeck.lastInsertRowid, JSON.stringify({ basic }), now, now)
  }
  db.close()
}

// ── Owner session: pair the browser through the real pairing code, no bypass ──
const ownerState = path.join(testDir, `ui-owner-${PORT}.json`)
{
  const r = spawnSync(process.execPath, [tsxBin, path.join(here, 'pair-owner.ts'), ownerState], {
    cwd: webDir,
    env: { ...process.env, LEARNING_HUB_DB: clone },
    stdio: 'inherit',
  })
  if (r.status !== 0) {
    console.error('[ui-smoke] could not pair the smoke owner')
    process.exit(1)
  }
}

function cleanup() {
  rmSync(ownerState, { force: true })
  rmSync(`${ownerState}.actor`, { force: true })
  rmSync(clone, { force: true })
  rmSync(`${clone}-wal`, { force: true })
  rmSync(`${clone}-shm`, { force: true })
}

// Spawn node directly on the next binary — .cmd shims trip Node ≥20.12's
// shell=True requirement (EINVAL) on Windows, and this avoids a shell anyway.
// Resolved through the workspace's require context (npm may hoist next to the
// root node_modules).
const nextBin = createRequire(path.join(webDir, 'package.json')).resolve('next/dist/bin/next')
// LH_PROD=1 serves the already-built production bundle (`next start`) instead of `next dev`,
// so the same specs can prove the production render, not only the dev server.
const nextMode = process.env.LH_PROD === '1' ? 'start' : 'dev'
const child = spawn(process.execPath, [nextBin, nextMode, '-p', String(PORT)], {
  cwd: webDir,
  env: {
    ...process.env,
    LEARNING_HUB_DB: clone,
    // Share links point at this dev server, so the join preview has to fetch a
    // loopback host. Dev servers only; production and every other caller keep
    // the default refusal.
    LH_SHARE_ALLOW_HTTP_LOOPBACK: '1',
    // Host/Origin guard check (tests/ui/host-guard.spec.ts): a configured custom host.
    LEARNING_HUB_ALLOWED_HOSTS: 'lan-test.invalid',
  },
  stdio: 'inherit',
})

let shuttingDown = false
function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  child.kill(signal)
  const t = setTimeout(() => child.kill('SIGKILL'), 5000)
  child.on('exit', () => {
    clearTimeout(t)
    cleanup()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
child.on('exit', (code) => {
  cleanup()
  process.exit(code ?? 0)
})
