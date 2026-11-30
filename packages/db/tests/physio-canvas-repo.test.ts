import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  canvases,
  chatSessions,
  createCanvas,
  createChatSession,
  deleteCanvas,
  deletePhysioLog,
  deleteChatSession,
  getCanvas,
  getChatSession,
  getPhysioInsights,
  getPhysioLog,
  getRawDb,
  backupAll,
  mergeBackup,
  listTombstones,
  gradeChatSession,
  initDb,
  listCanvases,
  listChatSessions,
  listPhysioLogs,
  physioLog,
  setDb,
  updateCanvas,
  updateChatSessionMessages,
  updateChatSessionTitle,
  upsertPhysioLog,
  type LearningHubDB,
} from '../src/index'
import { computeRecordNaturalKey } from '../src/sync'

let testDb: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-physio-canvas-'))
  testDb = await initDb({ path: join(tmp, 'physio-canvas.db') })
  setDb(testDb)
})

beforeEach(() => {
  testDb.delete(physioLog).run()
  testDb.delete(canvases).run()
  testDb.delete(chatSessions).run()
})

afterAll(() => {
  try {
    ;(testDb as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('Physiology repository (Batch B6)', () => {
  it('upserts, clamps metrics, lists history, and computes insights', () => {
    // 1. Initial creation
    const { log: l1, created: c1 } = upsertPhysioLog(
      {
        date: '2026-11-08',
        sleepHours: 7.5,
        sleepQuality: 4,
        exerciseMinutes: 45,
        exerciseHoursAfterLearning: 4.0,
        caffeineCutoffHour: 14,
        arousal: 6,
        notes: 'Good focus day',
      },
      { db: testDb },
    )

    expect(c1).toBe(true)
    expect(l1.sleepHours).toBe(7.5)
    expect(l1.arousal).toBe(6)

    // 2. Updating same date updates values idempotently
    const { log: l1Updated, created: c2 } = upsertPhysioLog(
      {
        date: '2026-11-08',
        sleepHours: 8.0,
        notes: 'Updated: great focus day',
      },
      { db: testDb },
    )

    expect(c2).toBe(false)
    expect(l1Updated.sleepHours).toBe(8.0)
    expect(l1Updated.sleepQuality).toBe(4) // preserved
    expect(l1Updated.notes).toBe('Updated: great focus day')

    // 3. Clamping boundary checks
    const { log: clamped } = upsertPhysioLog(
      {
        date: '2026-11-09',
        sleepHours: 99, // clamped to 24
        sleepQuality: 10, // clamped to 5
        exerciseMinutes: 1000, // clamped to 600
        arousal: 20, // clamped to 10
      },
      { db: testDb },
    )

    expect(clamped.sleepHours).toBe(24)
    expect(clamped.sleepQuality).toBe(5)
    expect(clamped.exerciseMinutes).toBe(600)
    expect(clamped.arousal).toBe(10)
    expect(getPhysioLog('2026-11-09', { db: testDb })?.sleepHours).toBe(24)

    // 4. History and insights
    const history = listPhysioLogs({ db: testDb })
    expect(history).toHaveLength(2)

    const insightsResult = getPhysioInsights({ bedtimeHour: 22, db: testDb })
    expect(insightsResult.history).toHaveLength(2)
    expect(insightsResult.insights.caffeine).toBeDefined()
    expect(insightsResult.insights.arousal.value).toBe(10)
    expect(insightsResult.bedtimeHour).toBe(22)
  })
})

describe('Physiology repository: clear, delete and merge rules', () => {
  it('null or missing values leave a stored field unchanged, and zero overwrites', () => {
    upsertPhysioLog({ date: '2026-11-08', sleepHours: 7.5, exerciseMinutes: 45 }, { db: testDb })
    const kept = upsertPhysioLog(
      { date: '2026-11-08', sleepHours: null, exerciseMinutes: 0 },
      { db: testDb },
    )
    expect(kept.created).toBe(false)
    expect(kept.log.sleepHours).toBe(7.5)
    expect(kept.log.exerciseMinutes).toBe(0)
  })

  it('clear empties only the named fields', () => {
    upsertPhysioLog(
      { date: '2026-11-08', sleepHours: 7, arousal: 6, notes: 'wrong day' },
      { db: testDb },
    )
    const { log } = upsertPhysioLog({ date: '2026-11-08', clear: ['notes'] }, { db: testDb })
    expect(log.notes).toBeNull()
    expect(log.sleepHours).toBe(7)
    expect(log.arousal).toBe(6)
  })

  it('refuses a field that is both set and cleared', () => {
    expect(() =>
      upsertPhysioLog({ date: '2026-11-08', sleepHours: 7, clear: ['sleepHours'] }, { db: testDb }),
    ).toThrow(RangeError)
  })

  it('two first saves for one date merge into one row (created only once)', () => {
    const first = upsertPhysioLog({ date: '2026-03-01', sleepHours: 7 })
    const second = upsertPhysioLog({ date: '2026-03-01', exerciseMinutes: 30 })
    expect([first.created, second.created]).toEqual([true, false])
    expect(listPhysioLogs()).toHaveLength(1)
    expect(second.log).toMatchObject({ sleepHours: 7, exerciseMinutes: 30 })
  })

  it('a refused clear leaves the stored row untouched', () => {
    upsertPhysioLog({ date: '2026-03-02', sleepHours: 6 })
    expect(() =>
      upsertPhysioLog({ date: '2026-03-02', sleepHours: 8, clear: ['sleepHours'] }),
    ).toThrow(RangeError)
    expect(getPhysioLog('2026-03-02')?.sleepHours).toBe(6)
  })

  it('insights report the arousal zone as unrated until a rating is logged', () => {
    upsertPhysioLog({ date: '2026-03-03', sleepHours: 7 })
    expect(getPhysioInsights().insights.arousal).toMatchObject({ value: null, zone: 'unrated' })
    upsertPhysioLog({ date: '2026-03-03', arousal: 6 })
    expect(getPhysioInsights().insights.arousal).toMatchObject({ value: 6, zone: 'optimal' })
  })

  it('historyLimit pages the history without changing the insights', () => {
    for (let d = 1; d <= 9; d++) {
      upsertPhysioLog({ date: `2026-02-0${d}`, sleepHours: 5 + d / 10, exerciseMinutes: d })
    }
    const base = getPhysioInsights({ limit: 3 })
    const wide = getPhysioInsights({ limit: 3, historyLimit: 8 })
    expect(base.history).toHaveLength(3)
    expect(wide.history).toHaveLength(8)
    expect(wide.history.slice(0, 3)).toEqual(base.history)
    expect(wide.insights).toEqual(base.insights)
  })

  describe('a save with no date near midnight', () => {
    afterEach(() => vi.useRealTimers())
    it('files under the caller local day when a tzOffset is given, else the UTC day', () => {
      vi.useFakeTimers()
      // 23:30 UTC on 10 March is 01:30 on 11 March in Cairo (getTimezoneOffset -120).
      vi.setSystemTime(new Date('2026-03-10T23:30:00Z'))
      expect(upsertPhysioLog({ sleepHours: 7, tzOffset: -120 }).log.date).toBe('2026-03-11')
      testDb.delete(physioLog).run()
      expect(upsertPhysioLog({ sleepHours: 7 }).log.date).toBe('2026-03-10')
    })
  })

  it('a second row for the same date fails on the unique date index, even through raw SQL', () => {
    upsertPhysioLog({ date: '2026-03-04', sleepHours: 7 })
    expect(() =>
      getRawDb()
        .prepare("INSERT INTO physio_log (date, sleep_hours) VALUES ('2026-03-04', 5)")
        .run(),
    ).toThrow(/UNIQUE|unique/)
    expect(listPhysioLogs()).toHaveLength(1)
  })

  it('a row with one metric reads back null elsewhere, and a stored 0 stays 0', () => {
    const only = upsertPhysioLog({ date: '2026-03-05', caffeineCutoffHour: 14 }).log
    expect(only).toMatchObject({
      caffeineCutoffHour: 14,
      sleepHours: null,
      sleepQuality: null,
      exerciseMinutes: null,
      exerciseHoursAfterLearning: null,
      arousal: null,
      notes: null,
    })
    upsertPhysioLog({ date: '2026-03-05', sleepHours: 0, exerciseMinutes: 0 })
    const back = getPhysioLog('2026-03-05')
    expect(back?.sleepHours).toBe(0)
    expect(back?.exerciseMinutes).toBe(0)
    expect(back?.arousal).toBeNull()
  })

  it('the sync natural key of a physio row is its date', () => {
    expect(computeRecordNaturalKey('physio_log', { date: '2026-03-06', id: 41 })).toBe(
      'date:2026-03-06',
    )
  })

  it('listPhysioLogs falls back to 50 rows for a negative or non-finite limit', () => {
    for (let d = 1; d <= 3; d++) upsertPhysioLog({ date: `2026-04-0${d}`, sleepHours: 6 })
    expect(listPhysioLogs({ limit: -1 })).toHaveLength(3)
    expect(listPhysioLogs({ limit: Number.NaN })).toHaveLength(3)
    expect(listPhysioLogs({ limit: 2 }).map((r) => r.date)).toEqual(['2026-04-03', '2026-04-02'])
  })

  it('deletePhysioLog removes the row and reports whether one existed', () => {
    upsertPhysioLog({ date: '2026-11-08', sleepHours: 7 }, { db: testDb })
    expect(deletePhysioLog('2026-11-08', { db: testDb })).toBe(true)
    expect(getPhysioLog('2026-11-08', { db: testDb })).toBeNull()
    expect(deletePhysioLog('2026-11-08', { db: testDb })).toBe(false)
  })

  it('insights.caffeine carries the cutoff hour and no advice text', () => {
    const { insights } = getPhysioInsights({ bedtimeHour: 22, db: testDb })
    expect(insights.caffeine).toEqual({ cutoffHour: 14 })
  })
})

describe('Canvas repository (Batch B6)', () => {
  it('creates, lists, updates items and edges, and deletes canvas boards', () => {
    const board = createCanvas(
      {
        title: 'Cognitive Architecture Diagram',
        scope: 'idea',
        items: [
          { id: 'i1', kind: 'note', text: 'Working Memory', x: 100, y: 100, w: 200 },
          { id: 'i2', kind: 'card', text: 'Long-term Consolidation', x: 400, y: 100, w: 200 },
        ],
        edges: [{ id: 'e1', from: 'i1', to: 'i2', label: 'transfers to' }],
      },
      { db: testDb },
    )

    expect(board.id).toBeDefined()
    expect(board.title).toBe('Cognitive Architecture Diagram')

    const listed = listCanvases({ db: testDb })
    expect(listed).toHaveLength(1)

    const fetched = getCanvas(board.id, { db: testDb })
    expect(fetched?.items).toHaveLength(2)
    expect(fetched?.edges).toHaveLength(1)

    // Update items
    const updated = updateCanvas(
      board.id,
      {
        title: 'Updated Cognitive Architecture',
        edges: [],
      },
      { db: testDb },
    )

    expect(updated?.title).toBe('Updated Cognitive Architecture')
    expect(updated?.edges).toHaveLength(0)

    // Delete canvas
    const deleted = deleteCanvas(board.id, { db: testDb })
    expect(deleted).toBe(true)
    expect(getCanvas(board.id, { db: testDb })).toBeNull()
  })
})

describe('Chat Sessions repository (Batch B6)', () => {
  it('creates, lists summaries, appends messages, grades, and deletes chat sessions', () => {
    const session = createChatSession(
      {
        kind: 'tutor',
        contextType: 'lesson',
        contextId: 10,
        title: 'Socratic Tutor: Synaptic Plasticity',
        messages: [{ role: 'user', content: 'What is LTP?' }],
      },
      { db: testDb },
    )

    expect(session.id).toBeDefined()
    expect(session.hintsUsed).toBe(0)

    // List summaries (omits messages array for efficient list rendering)
    const summaries = listChatSessions({ kind: 'tutor', db: testDb })
    expect(summaries).toHaveLength(1)
    expect(summaries[0]!.id).toBe(session.id)
    expect(summaries[0]!.title).toBe('Socratic Tutor: Synaptic Plasticity')
    expect((summaries[0] as unknown as { messages?: unknown[] }).messages).toBeUndefined()

    // Append messages & increment hints
    const updated = updateChatSessionMessages(
      session.id,
      {
        messages: [
          { role: 'user', content: 'What is LTP?' },
          { role: 'assistant', content: 'Long-Term Potentiation is persistent strengthening…' },
        ],
        hintsUsed: 1,
      },
      { db: testDb },
    )

    expect(updated?.messages).toHaveLength(2)
    expect(updated?.hintsUsed).toBe(1)

    // Rename session
    const renamed = updateChatSessionTitle(session.id, 'Renamed Socratic Tutor', { db: testDb })
    expect(renamed).toBe(true)
    expect(getChatSession(session.id, { db: testDb })?.title).toBe('Renamed Socratic Tutor')

    // Grade session
    const graded = gradeChatSession(
      session.id,
      { score: 92, feedback: 'Clear, concise explanation' },
      { db: testDb },
    )
    expect(graded).toBe(true)
    expect(getChatSession(session.id, { db: testDb })?.score).toEqual({
      score: 92,
      feedback: 'Clear, concise explanation',
    })

    // Delete session
    const deleted = deleteChatSession(session.id, { db: testDb })
    expect(deleted).toBe(true)
    expect(getChatSession(session.id, { db: testDb })).toBeNull()
  })
})

describe('Physiology tombstone round trip', () => {
  it('keeps a deleted global day absent when an older backup is merged', async () => {
    const date = '2026-10-01'
    upsertPhysioLog({ date, sleepHours: 7 })
    const raw = getRawDb()
    const older = backupAll(raw)
    expect(deletePhysioLog(date)).toBe(true)
    expect(listTombstones({ tableName: 'physio_log' }).length).toBeGreaterThan(0)
    await mergeBackup(older, raw)
    expect(getPhysioLog(date)).toBeNull()
  })
})
