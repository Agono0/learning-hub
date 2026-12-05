import { describe, expect, it } from 'vitest'
import {
  BURST_LIMIT,
  IDLE_REQUIRED_MS,
  IDLE_REQUIRED_PAGES,
  backfillPaused,
  canStartNow,
  enqueueJob,
  finishJob,
  orderPages,
  pagePriority,
  planSavePasses,
  queueView,
  requiresIdle,
  type IndexJob,
} from '../src/link-index/schedule'

function job(overrides: Partial<IndexJob> = {}): IndexJob {
  return {
    id: 'j1',
    workspaceId: 'ws',
    kind: 'save',
    state: 'queued',
    queuedAt: 0,
    startedAt: null,
    finishedAt: null,
    reason: 'save',
    pageIds: ['p1'],
    ...overrides,
  }
}

describe('page priority', () => {
  const input = {
    savedPageId: 'saved',
    openTabPageIds: new Set(['tab']),
    changedWithinHour: new Set(['recent']),
  }

  it('ranks the page just saved first, then tabs, then recent changes', () => {
    expect(pagePriority('saved', input)).toBe('just-saved')
    expect(pagePriority('tab', input)).toBe('open-tab')
    expect(pagePriority('recent', input)).toBe('recent')
    expect(pagePriority('other', input)).toBe('background')
  })

  it('orders pages by that priority and keeps the input order inside one rank', () => {
    expect(orderPages(['other', 'recent', 'tab', 'saved'], input)).toEqual([
      'saved',
      'tab',
      'recent',
      'other',
    ])
    expect(orderPages(['b', 'a'], input)).toEqual(['b', 'a'])
  })
})

describe('burst coalescing', () => {
  it('coalesces more than twenty saves in ten seconds into one pass', () => {
    const saves = Array.from({ length: 21 }, (_, i) => ({ pageId: `p${i}`, at: i * 100 }))
    const passes = planSavePasses(saves)
    expect(passes).toHaveLength(1)
    expect(passes[0]!.pageIds).toHaveLength(21)
  })

  it('coalesces repeated saves of one page into one entry', () => {
    const saves = Array.from({ length: 25 }, () => ({ pageId: 'p1', at: 100 }))
    const passes = planSavePasses(saves)
    expect(passes[0]!.pageIds).toEqual(['p1'])
  })

  it('keeps one pass per save below the limit', () => {
    const saves = Array.from({ length: BURST_LIMIT }, (_, i) => ({ pageId: `p${i}`, at: i }))
    expect(planSavePasses(saves)).toHaveLength(BURST_LIMIT)
  })

  it('does not count saves outside the window', () => {
    const saves = [
      ...Array.from({ length: 21 }, (_, i) => ({ pageId: `p${i}`, at: i })),
      { pageId: 'late', at: 60_000 },
    ]
    const passes = planSavePasses(saves)
    expect(passes).toHaveLength(2)
    expect(passes[0]!.pageIds).not.toContain('late')
    expect(passes[1]!.pageIds).toEqual(['late'])
  })

  it('plans nothing for no saves', () => {
    expect(planSavePasses([])).toEqual([])
  })
})

describe('backfill', () => {
  it('pauses while a build or a repair runs', () => {
    expect(backfillPaused({ buildRunning: true, repairRunning: false })).toBe(true)
    expect(backfillPaused({ buildRunning: false, repairRunning: true })).toBe(true)
    expect(backfillPaused({ buildRunning: false, repairRunning: false })).toBe(false)
  })
})

describe('one job per workspace', () => {
  it('starts when nothing is running', () => {
    const result = enqueueJob({ queue: [], job: job(), running: null })
    expect(result.result.action).toBe('started')
    expect(result.result.job.state).toBe('running')
    expect(result.result.job.startedAt).toBe(0)
  })

  it('queues a second trigger while one runs', () => {
    const running = job({ id: 'run', state: 'running' })
    const result = enqueueJob({ queue: [running], job: job({ id: 'j2' }), running })
    expect(result.result.action).toBe('queued')
    expect(result.queue).toHaveLength(2)
  })

  it('starts a job for another workspace', () => {
    const running = job({ id: 'run', state: 'running', workspaceId: 'other' })
    const result = enqueueJob({ queue: [running], job: job({ id: 'j2' }), running })
    expect(result.result.action).toBe('started')
  })

  it('merges a trigger into an identical queued job instead of duplicating it', () => {
    const queued = job({ id: 'q1', pageIds: ['p1'] })
    const result = enqueueJob({
      queue: [queued],
      job: job({ id: 'q2', pageIds: ['p2'] }),
      running: job({ id: 'run', state: 'running' }),
    })
    expect(result.result.action).toBe('duplicate')
    expect(result.queue).toHaveLength(1)
    expect(result.queue[0]!.pageIds).toEqual(['p1', 'p2'])
  })

  it('records why a pass ran', () => {
    const result = enqueueJob({
      queue: [],
      job: job({ kind: 'backfill', reason: 'backfill' }),
      running: null,
    })
    expect(result.result.job.reason).toBe('backfill')
  })
})

describe('idle requirement', () => {
  it('needs an idle workspace only above five hundred pages', () => {
    expect(requiresIdle(IDLE_REQUIRED_PAGES)).toBe(false)
    expect(requiresIdle(IDLE_REQUIRED_PAGES + 1)).toBe(true)
  })

  it('starts a small pass at once', () => {
    expect(canStartNow(job(), { idleFor: 0 })).toEqual({ start: true })
  })

  it('waits with the reason for a large pass', () => {
    const big = job({ pageIds: Array.from({ length: 600 }, (_, i) => `p${i}`) })
    expect(canStartNow(big, { idleFor: 0 })).toEqual({
      start: false,
      key: 'index.schedule.waiting-idle',
      params: { idleFor: 0, required: IDLE_REQUIRED_MS },
    })
    expect(canStartNow(big, { idleFor: IDLE_REQUIRED_MS })).toEqual({ start: true })
  })
})

describe('queue view', () => {
  it('shows state, reason, pages and why a job waits', () => {
    const rows = queueView([job({ id: 'q1' }), job({ id: 'r1', state: 'running' })])
    expect(rows[0]).toMatchObject({
      id: 'q1',
      state: 'queued',
      waitingKey: 'index.schedule.queued',
    })
    expect(rows[1]).toMatchObject({ id: 'r1', state: 'running', waitingKey: null })
    expect(rows[0]!.reason).toBe('save')
    expect(rows[0]!.pages).toBe(1)
  })
})

describe('finishing', () => {
  it('marks the job finished and starts the next queued one for the workspace', () => {
    const queue = [job({ id: 'run', state: 'running' }), job({ id: 'next' })]
    const result = finishJob(queue, 'run', 500)
    expect(result.queue.find((j) => j.id === 'run')).toMatchObject({
      state: 'finished',
      finishedAt: 500,
    })
    expect(result.next?.id).toBe('next')
    expect(result.next?.state).toBe('running')
  })

  it('starts nothing when the queue is empty', () => {
    expect(finishJob([job({ id: 'run', state: 'running' })], 'run', 10).next).toBeNull()
  })

  it('does not start a job from another workspace', () => {
    const queue = [job({ id: 'run', state: 'running' }), job({ id: 'other', workspaceId: 'x' })]
    expect(finishJob(queue, 'run', 10).next).toBeNull()
  })
})
