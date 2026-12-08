/**
 * Spec folder 31 reconciliation work:
 *   ECO-1006 — the weekly report adjudicates a commitment status
 *   ECO-1002 — the three if-then stores reconcile through one path
 *   ECO-1003 — progress and status are derived, not free text
 *   ECO-603  — the `withered` forest stage finally has a writer
 */
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB, INSTALL_CONTENT_SCOPE } from '../src/index'
import { commitments, forestPlots, ifthenPlans } from '../src/schema'
import {
  adjudicateCommitments,
  createCommitment,
  previewCommitmentAdjudications,
} from '../src/repos/commitments'
import { createGoal, getGoal, listGoalQuotes, reconcileGoal } from '../src/repos/goals'
import { FOREST_WITHER_IDLE_DAYS, forestStageFor, sweepForestPlotStages } from '../src/repos/world'

let tmp: string
let activeDb: LearningHubDB

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'lh-spec31-'))
  activeDb = await initDb({ path: join(tmp, 'spec31.db') })
  setDb(activeDb)
})

afterAll(() => {
  activeDb.$client.close()
})

const DAY = 86_400_000

describe('commitment adjudication (ECO-1006)', () => {
  it('keeps a commitment whose week reaches the threshold, and is idempotent', () => {
    const row = createCommitment({
      title: 'Review every day',
      metric: 'reviews',
      threshold: 0,
    })
    const first = adjudicateCommitments({ now: new Date('2026-05-06T10:00:00Z') })
    const mine = first.find((c) => c.id === row.id)!
    expect(mine.met).toBe(true)
    expect(mine.status).toBe('kept')
    expect(mine.changed).toBe(true)
    expect(
      activeDb
        .select()
        .from(commitments)
        .all()
        .find((c) => c.id === row.id)!.status,
    ).toBe('kept')

    // A second run has nothing left to adjudicate and changes nothing.
    const second = adjudicateCommitments({ now: new Date('2026-05-06T10:00:00Z') })
    expect(second.find((c) => c.id === row.id)).toBeUndefined()
    expect(
      activeDb
        .select()
        .from(commitments)
        .all()
        .find((c) => c.id === row.id)!.status,
    ).toBe('kept')
  })

  it('previews the same decision without writing a single row', () => {
    const row = createCommitment({
      title: 'Preview only',
      metric: 'lessons',
      threshold: 10,
      endsAt: '2026-04-01',
    })
    const statusOf = () =>
      activeDb
        .select()
        .from(commitments)
        .all()
        .find((c) => c.id === row.id)!.status

    const preview = previewCommitmentAdjudications({ now: new Date('2026-05-06T10:00:00Z') })
    const mine = preview.find((c) => c.id === row.id)!
    expect(mine.status).toBe('broken')
    expect(mine.changed).toBe(true)
    // The decision is displayed, not persisted: the read left the row alone.
    expect(statusOf()).toBe('active')

    adjudicateCommitments({ now: new Date('2026-05-06T10:00:00Z') })
    expect(statusOf()).toBe('broken')
  })

  it('breaks a commitment whose end date passed without reaching the threshold', () => {
    const row = createCommitment({
      title: 'Finish ten lessons',
      metric: 'lessons',
      threshold: 10,
      endsAt: '2026-04-01',
    })
    const report = adjudicateCommitments({ now: new Date('2026-05-06T10:00:00Z') })
    const mine = report.find((c) => c.id === row.id)!
    expect(mine.met).toBe(false)
    expect(mine.status).toBe('broken')
    expect(
      activeDb
        .select()
        .from(commitments)
        .all()
        .find((c) => c.id === row.id)!.status,
    ).toBe('broken')
  })

  it('leaves an open commitment active while the week is still running', () => {
    const row = createCommitment({
      title: 'Focus 500 minutes',
      metric: 'focus_minutes',
      threshold: 500,
    })
    const report = adjudicateCommitments({ now: new Date('2026-05-06T10:00:00Z') })
    const mine = report.find((c) => c.id === row.id)!
    expect(mine.met).toBe(false)
    expect(mine.status).toBe('active')
    expect(mine.changed).toBe(false)
  })
})

describe('goal reconciliation (ECO-1002, ECO-1003)', () => {
  it('creates the missing plan row and derives the free text from the rows', () => {
    const goal = createGoal(INSTALL_CONTENT_SCOPE, {
      wish: 'Read more',
      ifCondition: 'it is 9pm and I am on the couch',
      thenAction: 'I will read two pages',
      quoteId: 42,
    })
    const first = reconcileGoal(goal.id)!
    expect(first.createdPlans).toBe(1)
    expect(first.plans).toBe(1)
    expect(first.planText).toBe('If it is 9pm and I am on the couch, then I will read two pages')
    expect(first.linkedQuote).toBe(true)
    expect(first.changed).toBe(true)
    expect(listGoalQuotes(goal.id)).toEqual([42])

    const stored = getGoal(goal.id)!
    expect(stored.ifThenPlan).toBe(first.planText)
    expect(stored.progressPct).toBe(0)
    expect(stored.status).toBe('active')

    // Idempotent: no second row, no second quote link, nothing to change.
    const second = reconcileGoal(goal.id)!
    expect(second.createdPlans).toBe(0)
    expect(second.plans).toBe(1)
    expect(second.linkedQuote).toBe(false)
    expect(second.changed).toBe(false)
    expect(listGoalQuotes(goal.id)).toEqual([42])
    expect(
      activeDb
        .select()
        .from(ifthenPlans)
        .all()
        .filter((p) => p.context === 'goal' && p.linkedId === goal.id),
    ).toHaveLength(1)
  })

  it('derives progress from the plan set and status from progress', () => {
    const goal = createGoal(INSTALL_CONTENT_SCOPE, {
      wish: 'Ship the feature',
      ifCondition: 'the build is red',
      thenAction: 'I will read the first failing test',
    })
    reconcileGoal(goal.id)
    const plan = activeDb
      .select()
      .from(ifthenPlans)
      .all()
      .find((p) => p.context === 'goal' && p.linkedId === goal.id)!
    activeDb.update(ifthenPlans).set({ active: false }).where(eq(ifthenPlans.id, plan.id)).run()

    const done = reconcileGoal(goal.id)!
    expect(done.progressPct).toBe(100)
    expect(done.status).toBe('completed')
  })

  it('marks a goal missed when its due date passed under 100 percent', () => {
    const goal = createGoal(INSTALL_CONTENT_SCOPE, { wish: 'Learn the guitar', dueDate: '2026-01-01' })
    const result = reconcileGoal(goal.id, { now: new Date('2026-05-06T10:00:00Z') })!
    expect(result.progressPct).toBe(0)
    expect(result.status).toBe('missed')
  })

  it('keeps a free-text-only plan instead of erasing it', () => {
    const goal = createGoal(INSTALL_CONTENT_SCOPE, { wish: 'Walk daily', ifThenPlan: 'If I wake up, then I will walk' })
    const result = reconcileGoal(goal.id)!
    expect(result.plans).toBe(0)
    expect(result.planText).toBe('If I wake up, then I will walk')
    expect(getGoal(goal.id)!.ifThenPlan).toBe('If I wake up, then I will walk')
  })

  it('returns null for a goal that does not exist', () => {
    expect(reconcileGoal(999_999)).toBeNull()
  })
})

describe('forest growth stages (ECO-603)', () => {
  function plant(userId: string, daysAgo: number) {
    const createdAt = new Date(Date.now() - daysAgo * DAY).toISOString()
    return activeDb
      .insert(forestPlots)
      .values({
        userId,
        treeType: 'tree_oak',
        growthStage: 'mature',
        durationMinutes: 25,
        createdAt,
      })
      .returning()
      .all()[0]!
  }

  it('places a stage by age and withers an idle forest', () => {
    expect(forestStageFor(0, 0)).toBe('sapling')
    expect(forestStageFor(3, 3)).toBe('growing')
    expect(forestStageFor(10, 10)).toBe('mature')
    expect(forestStageFor(10, FOREST_WITHER_IDLE_DAYS + 1)).toBe('withered')
  })

  it('writes growing and mature stages and is idempotent', () => {
    const user = 'forest-stage-user'
    const fresh = plant(user, 0)
    const growing = plant(user, 3)
    const mature = plant(user, 10)

    const first = sweepForestPlotStages(user)
    expect(first.checked).toBe(3)
    const byId = (id: number) =>
      activeDb
        .select()
        .from(forestPlots)
        .all()
        .find((p) => p.id === id)!.growthStage
    expect(byId(fresh.id)).toBe('sapling')
    expect(byId(growing.id)).toBe('growing')
    expect(byId(mature.id)).toBe('mature')
    expect(first.withered).toBe(0)

    const second = sweepForestPlotStages(user)
    expect(second.changed).toBe(0)
  })

  it('withers every plot once the forest has been idle too long', () => {
    const user = 'forest-idle-user'
    plant(user, FOREST_WITHER_IDLE_DAYS + 5)
    const result = sweepForestPlotStages(user)
    expect(result.withered).toBe(1)
    expect(
      activeDb
        .select()
        .from(forestPlots)
        .all()
        .filter((p) => p.userId === user)[0]!.growthStage,
    ).toBe('withered')
  })
})
