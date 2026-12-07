import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authStub,
  get,
  invitesStub,
  post,
  principalsStub,
  requirePrincipal,
  reviewServiceStub,
} from './helpers/route-stubs'

const habits = vi.hoisted(() => ({ checkinHabit: vi.fn() }))
const bus = vi.hoisted(() => ({ eventBus: { emit: vi.fn() } }))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)

vi.mock('@learning-hub/db/repos/habits', () => habits)
vi.mock('@learning-hub/core/events', () => bus)

import { POST } from '@/server/handlers/habits/checkin/route'

const call = (body: unknown) => POST(post('/api/habits/checkin', body), {})

describe('POST /api/habits/checkin', () => {
  beforeEach(() => vi.clearAllMocks())

  it('needs habits.write', async () => {
    habits.checkinHabit.mockReturnValue({ date: '2026-12-07', xpAwarded: 5 })
    await call({ habitId: 1 })
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'habits.write' })
  })

  it('a first check-in answers 201, reports XP and announces habit.checked', async () => {
    habits.checkinHabit.mockReturnValue({ date: '2026-12-07', xpAwarded: 5 })
    const res = await call({ habitId: 3, note: 'ran' })
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({
      ok: true,
      alreadyDone: false,
      date: '2026-12-07',
      xpAwarded: 5,
    })
    expect(habits.checkinHabit.mock.calls[0]![0]).toMatchObject({ habitId: 3, note: 'ran' })
    expect(bus.eventBus.emit).toHaveBeenCalledWith('habit.checked', { habitId: 3 })
  })

  it('a second check-in the same day is 200 alreadyDone, pays no XP and emits nothing', async () => {
    habits.checkinHabit.mockReturnValue({ alreadyDone: true, date: '2026-12-07' })
    const res = await call({ habitId: 3 })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, alreadyDone: true, date: '2026-12-07' })
    expect(bus.eventBus.emit).not.toHaveBeenCalled()
  })

  it('an unknown habit is a 404 and emits nothing', async () => {
    habits.checkinHabit.mockReturnValue({ notFound: true })
    expect((await call({ habitId: 99 })).status).toBe(404)
    expect(bus.eventBus.emit).not.toHaveBeenCalled()
  })

  it('refuses a missing, zero or fractional habitId with 400 before touching the repo', async () => {
    for (const body of [{}, { habitId: 0 }, { habitId: 1.5 }, { habitId: 'x' }]) {
      expect((await call(body)).status).toBe(400)
    }
    expect(habits.checkinHabit).not.toHaveBeenCalled()
  })

  it('accepts a numeric string habitId (form posts)', async () => {
    habits.checkinHabit.mockReturnValue({ date: 'd', xpAwarded: 0 })
    await call({ habitId: '4' })
    expect(habits.checkinHabit.mock.calls[0]![0]).toMatchObject({ habitId: 4 })
  })
})
