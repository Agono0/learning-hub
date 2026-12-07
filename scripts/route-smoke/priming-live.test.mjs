/**
 * The verdict rules of the live priming pass, on fixtures.
 *
 * The pass itself needs a built app and a browser, which is why it runs in CI. What can be tested
 * anywhere is the part that decides pass or fail: reading the panel's state off the page, and
 * holding the screen to the stored row. A rule that passes a mismatch is worse than no rule, so
 * each one is given a fixture that must fail.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { compareScreenToApi, panelFromTexts, PLANNED_SECONDS } from './priming-live.mjs'

const readyTexts = [
  'Priming sessions',
  'Sessions: 1 · Minutes paced: 2',
  '7 Dec · 2 min · 12 cycles',
  'No heart rate is recorded: the pacer counts cycles and time, nothing else.',
]

const session = {
  id: 'p1',
  protocol: 'resonance_0_1hz',
  plannedSeconds: PLANNED_SECONDS,
  practicedSeconds: PLANNED_SECONDS,
  completedCycles: 12,
  taps: 0,
  source: 'physiology',
  startedAt: '2026-12-07T09:00:00.000Z',
  endedAt: '2026-12-07T09:02:00.000Z',
  localDate: '2026-12-07',
}

const body = {
  sessions: [session],
  summary: { sessions: 1, pacedMinutes: 2, cycles: 12, todayCount: 1 },
}

describe('panelFromTexts', () => {
  it('reads the row and the summary off a ready panel', () => {
    const panel = panelFromTexts(readyTexts)
    assert.equal(panel.empty, false)
    assert.deepEqual(panel.rows, ['7 Dec · 2 min · 12 cycles'])
    assert.deepEqual(panel.summary, { sessions: 1, pacedMinutes: 2 })
  })

  it('names each of the panel states it can be in', () => {
    assert.equal(
      panelFromTexts(['No priming session recorded yet. A session is written when…']).empty,
      true,
    )
    assert.equal(panelFromTexts(['Loading priming history…']).loading, true)
    assert.equal(panelFromTexts(['The priming history could not be loaded.']).failed, true)
  })
})

describe('compareScreenToApi', () => {
  it('passes when the screen and the stored row are the same numbers', () => {
    const verdict = compareScreenToApi(panelFromTexts(readyTexts), body)
    assert.deepEqual(verdict, { ok: true, findings: [] })
  })

  it('fails when nothing was written', () => {
    const verdict = compareScreenToApi(panelFromTexts(readyTexts), { sessions: [], summary: null })
    assert.equal(verdict.ok, false)
    assert.match(verdict.findings.join(' '), new RegExp('no session'))
  })

  it('fails when the panel still shows its empty state after a session', () => {
    const verdict = compareScreenToApi(panelFromTexts(['No priming session recorded yet.']), body)
    assert.equal(verdict.ok, false)
    assert.match(verdict.findings.join(' '), new RegExp('empty state'))
  })

  it('fails when the panel counts a different number of sessions than the API', () => {
    const panel = panelFromTexts(['Sessions: 2 · Minutes paced: 4', '7 Dec · 2 min · 12 cycles'])
    const verdict = compareScreenToApi(panel, body)
    assert.equal(verdict.ok, false)
    assert.match(verdict.findings.join(' '), new RegExp('the panel counts 2 sessions, the API 1'))
  })

  it('fails when the row disagrees with the stored session', () => {
    const panel = panelFromTexts(['Sessions: 1 · Minutes paced: 2', '7 Dec · 3 min · 12 cycles'])
    const verdict = compareScreenToApi(panel, body)
    assert.equal(verdict.ok, false)
    assert.match(verdict.findings.join(' '), new RegExp('the row says 3 min, the stored session 2'))
  })

  it('fails when the stored session is not the planned length', () => {
    const short = { ...body, sessions: [{ ...session, plannedSeconds: 60 }] }
    const verdict = compareScreenToApi(panelFromTexts(readyTexts), short)
    assert.equal(verdict.ok, false)
    assert.match(verdict.findings.join(' '), new RegExp('planned 60s'))
  })
})
