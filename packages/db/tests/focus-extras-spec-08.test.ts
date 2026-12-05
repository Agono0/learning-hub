/**
 * Spec 08 ambient focus, part 3: proof for packages/db/src/repos/focus-extras.ts.
 *
 * The module is imported by its own path so the spec census can see it. What is tested here is
 * what the module does today: distraction apps (trimmed name, default kind, unique name, delete),
 * routines with ordered steps (default 5 minutes, order taken from input, steps read back by order
 * then id, delete takes the steps with it) and the update calls.
 *
 * The per-page claims in 08-ambient-focus (breaks ended early, journal prompts, shared sessions,
 * device reset, week view, and so on) are not implemented in this module. They are listed as
 * it.todo below so the gap stays visible in the test report. A todo is not a pass.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  addRoutineStep,
  createDistractionApp,
  createRoutine,
  deleteDistractionApp,
  deleteRoutine,
  deleteRoutineStep,
  getDistractionApp,
  getRoutine,
  listDistractionApps,
  listRoutines,
  updateRoutine,
  updateRoutineStep,
} from '../src/repos/focus-extras'
import { distractionApps, routines, routineSteps } from '../src/schema'
import { initDb, type LearningHubDB } from '../src/index'

let testDb: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-focus-extras-spec08-'))
  testDb = await initDb({ path: join(tmp, 'focus-extras-spec08.db') })
})

beforeEach(() => {
  testDb.delete(routineSteps).run()
  testDb.delete(routines).run()
  testDb.delete(distractionApps).run()
})

afterAll(() => {
  testDb?.$client?.close?.()
})

const db = () => ({ db: testDb })

describe('distraction apps (friction list)', () => {
  it('trims the name, defaults the kind to app and stamps createdAt', () => {
    const row = createDistractionApp({ name: '  Video feed  ' }, db())
    expect(row).not.toBeNull()
    expect(row!.name).toBe('Video feed')
    expect(row!.kind).toBe('app')
    expect(Number.isNaN(Date.parse(row!.createdAt))).toBe(false)
  })

  it('keeps the kind it was given for a website and a habit', () => {
    const site = createDistractionApp({ name: 'news.example', kind: 'website' }, db())
    const habit = createDistractionApp({ name: 'late scrolling', kind: 'habit' }, db())
    expect(site!.kind).toBe('website')
    expect(habit!.kind).toBe('habit')
  })

  it('returns null for a duplicate name and keeps one row (unique index distraction_name_idx)', () => {
    createDistractionApp({ name: 'Video feed' }, db())
    const again = createDistractionApp({ name: 'Video feed' }, db())
    expect(again).toBeNull()
    expect(listDistractionApps(db())).toHaveLength(1)
  })

  it('lists the newest app first', () => {
    createDistractionApp({ name: 'older', createdAt: '2026-01-01T00:00:00.000Z' }, db())
    createDistractionApp({ name: 'newer', createdAt: '2026-02-01T00:00:00.000Z' }, db())
    const names = listDistractionApps(db()).map((r) => r.name)
    expect(names).toEqual(['newer', 'older'])
  })

  it('reads one app by id and returns null for an unknown id', () => {
    const row = createDistractionApp({ name: 'Games' }, db())!
    expect(getDistractionApp(row.id, db())?.name).toBe('Games')
    expect(getDistractionApp(999999, db())).toBeNull()
  })

  it('deletes once, then reports false', () => {
    const row = createDistractionApp({ name: 'Shopping' }, db())!
    expect(deleteDistractionApp(row.id, db())).toBe(true)
    expect(deleteDistractionApp(row.id, db())).toBe(false)
  })
})

describe('routines and their ordered steps', () => {
  it('stores steps in the order given, with 5 minutes when no length is set', () => {
    const r = createRoutine(
      {
        name: '  Morning  ',
        steps: [{ name: 'Water' }, { name: 'Stretch', minutes: 3 }],
      },
      db(),
    )
    expect(r.name).toBe('Morning')
    expect(r.steps.map((s) => s.name)).toEqual(['Water', 'Stretch'])
    expect(r.steps[0]!.minutes).toBe(5)
    expect(r.steps[0]!.order).toBe(0)
    expect(r.steps[1]!.minutes).toBe(3)
    expect(r.steps[1]!.order).toBe(1)
  })

  it('creates a routine with no steps as an empty list', () => {
    const r = createRoutine({ name: 'Empty' }, db())
    expect(r.steps).toEqual([])
  })

  it('reads steps back sorted by order, then by id, in getRoutine and listRoutines', () => {
    const r = createRoutine({ name: 'Evening' }, db())
    addRoutineStep(r.id, { name: 'third', order: 2 }, db())
    addRoutineStep(r.id, { name: 'first', order: 0 }, db())
    addRoutineStep(r.id, { name: 'second', order: 1 }, db())
    addRoutineStep(r.id, { name: 'also first', order: 0 }, db())

    const names = getRoutine(r.id, db())!.steps.map((s) => s.name)
    expect(names).toEqual(['first', 'also first', 'second', 'third'])
    const listed = listRoutines(db()).find((x) => x.id === r.id)!
    expect(listed.steps.map((s) => s.name)).toEqual(names)
  })

  it('addRoutineStep defaults to 5 minutes and order 0 and trims the name', () => {
    const r = createRoutine({ name: 'Short' }, db())
    const step = addRoutineStep(r.id, { name: '  Breathe  ' }, db())
    expect(step.name).toBe('Breathe')
    expect(step.minutes).toBe(5)
    expect(step.order).toBe(0)
  })

  it('updateRoutine renames and trims, and returns null for an unknown id', () => {
    const r = createRoutine({ name: 'Old name' }, db())
    const updated = updateRoutine(r.id, { name: '  New name ' }, db())
    expect(updated?.name).toBe('New name')
    expect(updateRoutine(999999, { name: 'x' }, db())).toBeNull()
  })

  it('updateRoutineStep changes only the fields it is given', () => {
    const r = createRoutine({ name: 'R', steps: [{ name: 'Step', minutes: 4 }] }, db())
    const stepId = r.steps[0]!.id
    const updated = updateRoutineStep(stepId, { minutes: 9 }, db())
    expect(updated?.minutes).toBe(9)
    expect(updated?.name).toBe('Step')
    expect(updateRoutineStep(999999, { minutes: 1 }, db())).toBeNull()
  })

  it('deleteRoutineStep removes one step and then reports false', () => {
    const r = createRoutine({ name: 'R', steps: [{ name: 'a' }, { name: 'b' }] }, db())
    const [a, b] = r.steps
    expect(deleteRoutineStep(a!.id, db())).toBe(true)
    expect(deleteRoutineStep(a!.id, db())).toBe(false)
    expect(getRoutine(r.id, db())!.steps.map((s) => s.id)).toEqual([b!.id])
  })

  it('deleteRoutine removes the routine and every step that belonged to it', () => {
    const r = createRoutine({ name: 'Gone', steps: [{ name: 'a' }, { name: 'b' }] }, db())
    expect(deleteRoutine(r.id, db())).toBe(true)
    expect(getRoutine(r.id, db())).toBeNull()
    expect(testDb.select().from(routineSteps).all().filter((s) => s.routineId === r.id)).toEqual([])
  })
})

describe('spec 08 pages in this lane that name focus-extras but are not implemented here (not proven)', () => {
  it.todo('08.266 the record when the phone is shared with a family member: no per-person rows in this repo')
  it.todo('08.272 the app own first session after an update: no first-run record in this repo')
  it.todo('08.281 the app own first session on a new phone: no first-run record in this repo')
  it.todo('08.348 a session the user starts right after another: no session rows in this repo')
  it.todo('08.358 a session the user comes back to after weeks: no session rows in this repo')
})
