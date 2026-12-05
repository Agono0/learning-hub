/**
 * The series behind the insights report (spec 38, LSI-805): the loader the MCP
 * tool and the Analytics page share returns one entry per local day, null where
 * nothing was logged, and the retention ratio only on days with enough mature
 * reviews.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MIN_MATURE_REVIEWS_PER_DAY, loadInsightInput } from '../src/repos/insights'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'insights-')), 'db.sqlite') })
}

const NOW = new Date('2026-12-01T09:00:00.000Z')

describe('loadInsightInput', () => {
  it('returns one entry per local day, all null on an empty database', async () => {
    const db = await setup()
    const input = loadInsightInput({ db, now: NOW })
    expect(input.sleep).toHaveLength(60)
    expect(input.retention).toHaveLength(60)
    expect(input.sleep.at(-1)).toEqual({ date: '2026-12-01', value: null })
    expect(input.retention.every((d) => d.value === null)).toBe(true)
  })

  it('reads sleep, mood and exercise by their own day', async () => {
    const db = await setup()
    db.$client
      .prepare(
        'INSERT INTO physio_log (date, sleep_hours, sleep_quality, exercise_minutes) VALUES (?,?,?,?)',
      )
      .run('2026-11-30', 7.5, 4, 30)
    db.$client
      .prepare('INSERT INTO journal_entries (date, mood, created_at) VALUES (?,?,?)')
      .run('2026-11-30', 3, '2026-11-30T20:00:00.000Z')
    const input = loadInsightInput({ db, now: NOW })
    const day = input.sleep.find((d) => d.date === '2026-11-30')!
    expect(day.value).toBe(7.5)
    expect(input.sleepQuality.find((d) => d.date === '2026-11-30')!.value).toBe(4)
    expect(input.exercise.find((d) => d.date === '2026-11-30')!.value).toBe(30)
    expect(input.mood.find((d) => d.date === '2026-11-30')!.value).toBe(3)
    expect(input.sleep.find((d) => d.date === '2026-11-29')!.value).toBeNull()
  })

  it('keeps retention null on a day with too few mature reviews', async () => {
    const db = await setup()
    expect(MIN_MATURE_REVIEWS_PER_DAY).toBe(5)
    const input = loadInsightInput({ db, now: NOW })
    expect(input.reviews.every((d) => d.value === null)).toBe(true)
  })

  it('counts days back from the requested local day', async () => {
    const db = await setup()
    const input = loadInsightInput({ db, now: NOW, tzOffset: -120 })
    expect(input.sleep).toHaveLength(60)
    // UTC+2 at 09:00Z is 11:00 local, still 2026-12-01
    expect(input.sleep.at(-1)!.date).toBe('2026-12-01')
    const short = loadInsightInput({ db, now: NOW, windowDays: 7 })
    expect(short.sleep).toHaveLength(7)
  })
})
