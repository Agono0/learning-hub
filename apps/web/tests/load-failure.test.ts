/**
 * A load that failed must not read as an empty page. These pin the wording of the
 * notice and the two screens where a failure used to look like "you have nothing".
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { inboxEmptyState } from '@learning-hub/core/capture/inbox-empty'
import { loadFailureNotice, loadFailureText } from '../src/lib/load-failure'

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')

describe('loadFailureNotice', () => {
  it('names what did not load and keeps the recovery wording', () => {
    const notice = loadFailureNotice(new Error('boom'), { what: 'your metrics', online: true })
    expect(notice.title).toBe("Couldn't load your metrics.")
    expect(notice.description.length).toBeGreaterThan(0)
    expect(notice.tone).toBe('danger')
  })

  it('reports offline as offline, not as a server error', () => {
    const offline = loadFailureNotice(new Error('fetch failed'), {
      what: 'this page',
      online: false,
    })
    const server = loadFailureNotice(new Error('fetch failed'), { what: 'this page', online: true })
    expect(offline.description).not.toBe(server.description)
    expect(offline.description.toLowerCase()).toContain('reconnect')
  })

  it('carries whether a retry can help', () => {
    const validation = loadFailureNotice(Object.assign(new Error('bad'), { status: 400 }), {
      what: 'this page',
    })
    expect(validation.canRetry).toBe(false)
  })
})

describe('a failed load is not an empty page', () => {
  it('the review screen does not say "no cards due" when the session failed', () => {
    const page = read('../app/review/page.tsx')
    const errorBranch = page.indexOf('if (session.isError)')
    // The empty-deck branch is the last `if (!current)` in the file (an earlier one is another function).
    const emptyBranch = page.lastIndexOf('if (!current)')
    expect(errorBranch).toBeGreaterThan(0)
    expect(emptyBranch).toBeGreaterThan(0)
    // The failure branch is reached first, so the empty-deck line can only mean empty.
    expect(errorBranch).toBeLessThan(emptyBranch)
    expect(page).toContain('what="this review session"')
  })

  it('the schedule does not read as a free week when the load failed', () => {
    const page = read('../app/schedule/page.tsx')
    expect(page).toContain('what="your schedule"')
    const errorBranch = page.indexOf('scheduleQ.isError || tasksQ.isError')
    const emptyBranch = page.indexOf('days.every((d) => d.blocks.length === 0)')
    expect(errorBranch).toBeGreaterThan(0)
    expect(emptyBranch).toBeGreaterThan(0)
    expect(errorBranch).toBeLessThan(emptyBranch)
  })

  it('the inbox does not read as empty when the load failed', () => {
    const page = read('../app/inbox/page.tsx')
    expect(page).toContain('what="your inbox"')
    // The empty state comes from inboxEmptyState(), so the anchor is a call to the imported
    // function, not a copy of any sentence it ends up showing. Both anchors must exist: an
    // indexOf of -1 would make the ordering check below pass or fail for no reason.
    const failed = page.indexOf('items.isError')
    const empty = page.indexOf(`${inboxEmptyState.name}(`)
    expect(failed).toBeGreaterThan(0)
    expect(empty).toBeGreaterThan(0)
    // The failure branch is reached first, so the empty state can only mean empty.
    expect(failed).toBeLessThan(empty)
    // And the state it guards is a real one: an empty, settled inbox does show an ending, which
    // is exactly what a failed load must never be allowed to reach.
    const zero = { new: 0, accepted: 0, deferred: 0, discarded: 0, clearedToday: 0 }
    expect(inboxEmptyState({ loading: false, filterActive: false, counts: zero }).show).toBe(true)
  })

  it('the focus metrics section does not report zero minutes when the read failed', () => {
    const section = read('../src/components/metrics/FocusMetricsSection.tsx')
    expect(section).toContain('what="your focus time"')
    // The first read of the zero-defaulted total is what renders "0 min" over a failure.
    const errorBranch = section.indexOf('focus.isError')
    const todayTotal = section.indexOf('data?.totals.todayMinutes')
    expect(errorBranch).toBeGreaterThan(0)
    expect(todayTotal).toBeGreaterThan(0)
    expect(errorBranch).toBeLessThan(todayTotal)
  })

  it('exam packs does not say none are installed when the list never loaded', () => {
    const studio = read('../src/components/exam-profiles/ExamPacksStudio.tsx')
    expect(studio).toContain('what="your exam packs"')
    expect(studio.indexOf('packsQ.isError')).toBeLessThan(studio.indexOf('exam.packs.empty.title'))
  })

  it('motivation does not report level 1 and a zero streak when the streak never loaded', () => {
    const page = read('../app/motivation/page.tsx')
    expect(page).toContain("what={t('s4.failure.what.levelStreak')}")
    const errorBranch = page.indexOf('status.isError')
    const zeroDefault = page.indexOf('status.data?.xp.total')
    expect(errorBranch).toBeGreaterThan(0)
    expect(zeroDefault).toBeGreaterThan(0)
    expect(errorBranch).toBeLessThan(zeroDefault)
  })

  it('the planner does not read as nothing planned when the study plan never loaded', () => {
    const page = read('../app/planner/page.tsx')
    expect(page).toContain("what={tShared('planner.failure.what')}")
    expect(page.indexOf('isError &&')).toBeLessThan(page.indexOf('<CatchUpCard'))
  })

  it('finish-day does not say the day is still open when the tasks never loaded', () => {
    const page = read('../app/tasks/finish-day/page.tsx')
    expect(page).toContain('what="today\'s tasks"')
    const errorBranch = page.indexOf('tasksQ.isError')
    const openDayBranch = page.indexOf('result === null')
    expect(errorBranch).toBeGreaterThan(0)
    expect(openDayBranch).toBeGreaterThan(0)
    expect(errorBranch).toBeLessThan(openDayBranch)
  })

  it('the physiology log does not read as nothing-logged when the load failed', () => {
    const page = read('../app/physiology/page.tsx')
    expect(page).toContain("what={t('s4.failure.what.physio')}")
    const errorBranch = page.indexOf('data.isError')
    const nothingLogged = page.indexOf('i?.exercise.hoursAfterLearning')
    expect(errorBranch).toBeGreaterThan(0)
    expect(nothingLogged).toBeGreaterThan(0)
    expect(errorBranch).toBeLessThan(nothingLogged)
  })

  it('the workload studio does not tell someone to import cards when the forecast failed', () => {
    const studio = read('../src/components/WorkloadStudio.tsx')
    expect(studio).toContain('what="your workload forecast"')
    // The component exposes the empty state only as an <EmptyState title="..."> literal, so the
    // anchor is the element, the first one in the file.
    const errorBranch = studio.indexOf('workloadQ.isError')
    const emptyState = studio.indexOf('<EmptyState')
    expect(errorBranch).toBeGreaterThan(0)
    expect(emptyState).toBeGreaterThan(0)
    expect(errorBranch).toBeLessThan(emptyState)
  })

  it('the metrics screen does not say "no tracked time yet" when the load failed', () => {
    const page = read('../app/metrics/page.tsx')
    expect(page).toContain('what="your metrics"')
    const errorBranch = page.indexOf('sessions.isError || reviews.isError')
    const emptyBranch = page.indexOf('trackedDays.length === 0')
    expect(errorBranch).toBeGreaterThan(0)
    expect(emptyBranch).toBeGreaterThan(0)
    expect(errorBranch).toBeLessThan(emptyBranch)
  })
})

describe('a failure sentence ends in exactly one period', () => {
  it('the shared sentence already carries its own full stop', () => {
    const text = loadFailureText(Object.assign(new Error('boom'), { status: 500 }), 'this')
    expect(text.endsWith('.')).toBe(true)
    expect(text).not.toContain('..')
  })

  it('no screen adds a second period after the sentence it interpolates', () => {
    // `{someError}.` is the doubled period: the sentence already ends in one, so the screen must
    // start its follow-up clause with a space and no full stop of its own.
    for (const file of [
      '../src/components/PlatformRuntimeSurfacePanel.tsx',
      '../src/components/PlatformOutboxSection.tsx',
    ]) {
      expect(read(file), file).not.toMatch(/\{[A-Za-z]*[Ee]rror\}\./)
    }
  })
})
