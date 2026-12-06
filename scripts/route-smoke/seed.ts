/**
 * Seed a database for the route smoke sweep, and issue the pairing secret the runner uses to sign
 * in through the app's own auth.
 *
 * Everything here is deterministic and secret-free: a fresh SQLite file, the repository's own
 * idempotent seed, and one pairing secret printed on stdout. Nothing is read from the environment
 * except the database path, so two runs on two machines produce the same rows.
 *
 * Why a pairing secret rather than a stubbed session: `/api/auth/pair` is the app's only way a
 * browser becomes the owner's browser. The sweep redeems a real secret over HTTP, so the session
 * cookie it then carries is the one the app issues, and every route behind the guard is exercised
 * through the guard.
 *
 * The seed guard refuses to run when NODE_ENV=production, which is why the runner seeds before it
 * starts `next start` rather than inside the server process.
 *
 * Usage: npx tsx scripts/route-smoke/seed.ts [--db PATH]
 * Output: one line, `ROUTE_SMOKE_SEED {"dbPath":"…","secret":"…"}`
 */
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const dbPath = arg('--db') ?? join(mkdtempSync(join(tmpdir(), 'lh-route-smoke-')), 'smoke.db')
mkdirSync(dirname(dbPath), { recursive: true })
process.env.LEARNING_HUB_DB = dbPath

async function main() {
  const db = await import('@learning-hub/db')
  // Opening the handle applies the runtime DDL, the versioned migrations and the views, so the file
  // is schema-complete before anything reads it.
  db.getRawDb()
  // The repository's own seed: curated quotes, achievements, distraction apps, mnemonic tables.
  // Idempotent by design, and it is the same data a developer's `npm run db:seed` produces.
  await import('@learning-hub/db/seed')
  const pairing = db.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
  process.stdout.write(`ROUTE_SMOKE_SEED ${JSON.stringify({ dbPath, secret: pairing.secret })}\n`)
}

main().catch((error) => {
  console.error('[route-smoke] seed failed:', error)
  process.exit(1)
})
