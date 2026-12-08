/**
 * GET /api/first-run — what a new account has actually produced, and whether the welcome list
 * should show.
 *
 * The Today page mounts the list, but the numbers behind it come from here so the screen never
 * guesses: five counts over the tables the rest of the app already writes, and the pure rules in
 * `@learning-hub/core/first-run/start-here` decide what to show. Reviews respect ADR 0004 — an
 * undone review is not a review, so `revlog_undos` is excluded rather than counted.
 *
 * A failed read returns the plan the core rules give for "unknown" (nothing shown), never zeros:
 * "0 of 10 cards" on a full account is a lie the learner cannot tell from the truth.
 */
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notUndoneReview } from '@learning-hub/db/repos/cards'
import {
  startHerePlan,
  type FirstRunFacts,
  type FirstRunPlan,
} from '@learning-hub/core/first-run/start-here'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export interface FirstRunResponse {
  facts: FirstRunFacts | null
  plan: FirstRunPlan
}

interface CountRow {
  decks: number | string | null
  cards: number | string | null
  reviews: number | string | null
  focus_sessions: number | string | null
  courses: number | string | null
}

/** One round trip for the five counts (each is an index-only scan on a small table). */
async function readFacts(): Promise<FirstRunFacts | null> {
  const [row] = await db.all<CountRow>(sql`
    SELECT
      (SELECT count(*) FROM decks) AS decks,
      (SELECT count(*) FROM cards) AS cards,
      (SELECT count(*) FROM revlog r WHERE ${notUndoneReview(sql`r.id`)}) AS reviews,
      (SELECT count(*) FROM focus_sessions WHERE completed = 1) AS focus_sessions,
      (SELECT count(*) FROM courses) AS courses
  `)
  if (!row) return null
  // better-sqlite3 hands counts back as numbers; the string branch is for hosts that do not.
  const num = (v: number | string | null | undefined): number =>
    typeof v === 'number' ? v : Number(v ?? Number.NaN)
  const facts: FirstRunFacts = {
    decks: num(row.decks),
    cards: num(row.cards),
    reviews: num(row.reviews),
    focusSessions: num(row.focus_sessions),
    courses: num(row.courses),
  }
  return facts
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  let facts: FirstRunFacts | null = null
  try {
    facts = await readFacts()
  } catch {
    // A missing table on an old database is a failed read, not an empty account.
    facts = null
  }
  const body: FirstRunResponse = { facts, plan: startHerePlan(facts) }
  return Response.json(body)
})
