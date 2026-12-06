/**
 * NTI-141: the bell's exam ids come from the exam row id, not the title.
 *
 * Two exams that share a title must reach the bell as two distinct, stable ids, and the
 * href must name the exact exam. Before the dashboard handler passed the row id, both
 * items fell back to `exam:<title>` and the second became `exam:<title>#2`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'dashnotif-')), 'db.sqlite')

import { OwnerRequest } from './helpers/principal'

const dayOffset = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

it('gives two same-title exams distinct ids from their rows', async () => {
  const dashboard = await import('@/server/handlers/dashboard/route')
  const dbm = await import('@learning-hub/db')
  const { getDb, examDates } = dbm

  const first = getDb()
    .insert(examDates)
    .values({ title: 'Midterm', date: dayOffset(2), courseId: null })
    .returning()
    .get()
  const second = getDb()
    .insert(examDates)
    .values({ title: 'Midterm', date: dayOffset(3), courseId: null })
    .returning()
    .get()

  // The dashboard route resolves a principal before it reads anything, so the request carries the
  // owner's session. A bare Request is refused with 401 and never reaches the exam rows.
  const res = await dashboard.GET(new OwnerRequest('http://localhost/api/dashboard'))
  expect(res.status).toBe(200)
  const body = (await res.json()) as {
    notifications: Array<{ id: string; href?: string }>
  }
  const examIds = body.notifications.filter((n) => n.id.startsWith('exam:')).map((n) => n.id)

  expect(examIds).toContain(`exam:${first!.id}`)
  expect(examIds).toContain(`exam:${second!.id}`)
  expect(examIds.some((id) => id.includes('#2'))).toBe(false)
})
