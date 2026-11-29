/**
 * Scenes linked to habits (spec 08 file 33): link store, fallback, offer
 * rules, shared device, routines, time per habit, and copy limits.
 */
import { describe, expect, it } from 'vitest'
import {
  EMPTY_HABIT_LINK,
  ROUTINE_MAX_STEPS,
  ROUTINE_STALE_HOURS,
  beginStep,
  clearHabitLinksOnSignOut,
  closeIfStale,
  endRoutineEarly,
  finishStep,
  getHabitLink,
  habitLinkKey,
  habitStartQuery,
  habitTimeCsv,
  habitTimeTotals,
  offerSession,
  parseHabitStartQuery,
  resolveHabitLink,
  setHabitLink,
  skipStep,
  startRoutineRun,
  validateRoutine,
  visibleHabitLinks,
  type LinkStorage,
  type Routine,
} from '../src/habits/scene-link'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

function memory(): LinkStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

describe('link store (AMB-400, AMB-404)', () => {
  it('keeps one scene and one soundscape per habit and removes on empty', () => {
    const s = memory()
    setHabitLink(s, 'a', 7, { sceneId: 'scene-1', soundscapeId: 'snd-1' })
    expect(getHabitLink(s, 'a', 7)).toEqual({ sceneId: 'scene-1', soundscapeId: 'snd-1' })
    setHabitLink(s, 'a', 7, EMPTY_HABIT_LINK)
    expect(getHabitLink(s, 'a', 7)).toBeNull()
  })
  it('keeps accounts apart and reads garbage as empty', () => {
    const s = memory()
    setHabitLink(s, 'a', 1, { sceneId: 'x', soundscapeId: null })
    expect(getHabitLink(s, 'b', 1)).toBeNull()
    s.setItem(habitLinkKey('c'), '{not json')
    expect(getHabitLink(s, 'c', 1)).toBeNull()
  })
  it('a missing scene falls back with a note and the stored link is untouched', () => {
    const s = memory()
    const link = { sceneId: 'gone', soundscapeId: 'snd-1' }
    setHabitLink(s, 'a', 1, link)
    const r = resolveHabitLink(link, ['other'], ['snd-1'], {
      sceneId: 'default',
      soundscapeId: null,
    })
    expect(r).toEqual({ sceneId: 'default', soundscapeId: 'snd-1', notes: ['scene-missing'] })
    expect(getHabitLink(s, 'a', 1)).toEqual(link)
  })
  it('a shared device shows no links when signed out and clears them on sign out', () => {
    const s = memory()
    setHabitLink(s, 'a', 1, { sceneId: 'x', soundscapeId: null })
    expect(visibleHabitLinks(s, null, { shared: true })).toEqual({})
    expect(visibleHabitLinks(s, 'a', { shared: false })['1']).toBeDefined()
    clearHabitLinksOnSignOut(s, 'a', { shared: false })
    expect(getHabitLink(s, 'a', 1)).not.toBeNull()
    clearHabitLinksOnSignOut(s, 'a', { shared: true })
    expect(getHabitLink(s, 'a', 1)).toBeNull()
  })
})

describe('start offer (AMB-401)', () => {
  const link = { sceneId: 'x', soundscapeId: null }
  const base = {
    link,
    sessionRunning: false,
    sharedView: false,
    dismissedForThisCheckIn: false,
    targetMinutes: null,
    defaultMinutes: 25,
  }
  it('offers the habit target length, else the mode default', () => {
    expect(offerSession({ ...base, targetMinutes: 40 })).toEqual({ offer: true, minutes: 40 })
    expect(offerSession(base)).toEqual({ offer: true, minutes: 25 })
  })
  it('never offers without a link, while running, in a shared view or once dismissed', () => {
    expect(offerSession({ ...base, link: null })).toEqual({ offer: false, reason: 'no-link' })
    expect(offerSession({ ...base, link: EMPTY_HABIT_LINK }).offer).toBe(false)
    expect(offerSession({ ...base, sessionRunning: true })).toEqual({
      offer: false,
      reason: 'session-running',
    })
    expect(offerSession({ ...base, sharedView: true }).offer).toBe(false)
    expect(offerSession({ ...base, dismissedForThisCheckIn: true }).offer).toBe(false)
  })
  it('round trips and bounds the start query', () => {
    expect(parseHabitStartQuery('5', '30')).toEqual({ habitId: 5, minutes: 30 })
    expect(parseHabitStartQuery('5', '99999')).toEqual({ habitId: 5, minutes: null })
    expect(parseHabitStartQuery('x', '30')).toBeNull()
    expect(habitStartQuery(5, 30)).toBe('habit=5&minutes=30')
  })
})

describe('routines (AMB-402)', () => {
  const routine: Routine = {
    id: 'r',
    name: 'Morning',
    steps: [
      { minutes: 25, sceneId: null, soundscapeId: null },
      { minutes: 15, sceneId: null, soundscapeId: null },
      { minutes: 10, sceneId: null, soundscapeId: null },
    ],
  }
  it('has at most three steps and valid lengths', () => {
    expect(validateRoutine(routine)).toEqual([])
    expect(
      validateRoutine({ ...routine, steps: [...routine.steps, routine.steps[0]!] }).length,
    ).toBe(1)
    expect(ROUTINE_MAX_STEPS).toBe(3)
    expect(
      validateRoutine({ ...routine, steps: [{ minutes: 0, sceneId: null, soundscapeId: null }] })
        .length,
    ).toBe(1)
  })
  it('nothing chains: each step waits for begin, finish only moves to waiting', () => {
    let run = startRoutineRun(routine, 0)
    expect(run.status).toBe('waiting')
    run = beginStep(run, routine)
    expect(run.status).toBe('running')
    run = finishStep(run, routine)
    expect(run).toMatchObject({ status: 'waiting', next: 1, done: [0] })
    expect(beginStep(beginStep(run, routine), routine).active).toBe(1)
  })
  it('skip is silent and the last step closes the run', () => {
    let run = startRoutineRun(routine, 0)
    run = skipStep(run, routine)
    run = skipStep(run, routine)
    run = skipStep(run, routine)
    expect(run.status).toBe('closed')
    expect(run.skipped).toEqual([0, 1, 2])
    expect(Object.keys(run)).not.toContain('reason')
  })
  it('ending early keeps finished steps', () => {
    let run = beginStep(startRoutineRun(routine, 0), routine)
    run = finishStep(run, routine)
    expect(endRoutineEarly(run)).toMatchObject({ status: 'closed', done: [0] })
  })
  it('closes a run left open over 6 hours or from another day', () => {
    const run = startRoutineRun(routine, 0)
    const h = 3_600_000
    expect(closeIfStale(run, (ROUTINE_STALE_HOURS - 1) * h).status).toBe('waiting')
    expect(closeIfStale(run, 7 * h).status).toBe('closed')
    expect(closeIfStale(run, h, false).status).toBe('closed')
  })
  it('has no score or percentage field', () => {
    const keys = Object.keys(startRoutineRun(routine, 0))
    expect(keys.some((k) => /score|percent|rate/i.test(k))).toBe(false)
  })
})

describe('time per habit (AMB-405)', () => {
  const rec = (
    habitId: number | undefined,
    localDate: string,
    focusedSeconds: number,
    priv = false,
  ) => ({
    habitId,
    localDate,
    focusedSeconds,
    ...(priv ? { private: true } : {}),
  })
  it('sums 30 days, zero for none, skips private and out of window', () => {
    const totals = habitTimeTotals(
      [
        rec(1, '2026-09-30', 1500),
        rec(1, '2026-09-01', 600), // day 30 back: inside
        rec(1, '2026-08-31', 999), // outside
        rec(1, '2026-09-20', 300, true), // private
        rec(2, '2026-09-10', 900),
        rec(undefined, '2026-09-10', 5000),
      ],
      [1, 2, 3],
      '2026-09-30',
    )
    expect(totals).toEqual([
      { habitId: 1, seconds: 2100 },
      { habitId: 2, seconds: 900 },
      { habitId: 3, seconds: 0 },
    ])
  })
  it('exports a plain table of names and minutes', () => {
    expect(
      habitTimeCsv([
        { name: 'Read, daily', seconds: 1500 },
        { name: 'Walk', seconds: 0 },
      ]),
    ).toBe('habit,minutes\n"Read, daily",25\nWalk,0\n')
  })
})

describe('habit link copy (AMB-403, AMB-406)', () => {
  const banned =
    /streak|lapse|back on track|consisten|improv|building a routine|missed|behind|suggest|recommend|you should/i
  it('uses no streak, lapse or consistency wording in either language', () => {
    for (const cat of [en, ar] as Record<string, string>[]) {
      for (const [k, v] of Object.entries(cat)) {
        if (/^habits\.(link|offer|routine|time)\./.test(k)) expect(v, k).not.toMatch(banned)
      }
    }
  })
  it('has the same keys in both languages', () => {
    const keys = (c: Record<string, string>) =>
      Object.keys(c)
        .filter((k) => /^habits\.(link|offer|routine|time)\./.test(k))
        .sort()
    expect(keys(en)).toEqual(keys(ar))
    expect(keys(en).length).toBeGreaterThan(15)
  })
})
