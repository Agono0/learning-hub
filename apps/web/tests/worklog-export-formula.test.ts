/**
 * A task title must not become a spreadsheet formula (#2902).
 *
 * `csvField` quoted on `[",\n]` only, so a title starting with `=`, `+`, `-` or `@` landed in the
 * export as a live formula: Excel, Sheets and LibreOffice strip the quotes and evaluate the cell,
 * so the file was a formula-execution surface for anyone who opened it. A lone CR was not quoted
 * either, although the docblock above the function claims RFC 4180 quoting on the title.
 *
 * The guard is a prefix, not more quoting: quoting does not stop a spreadsheet from evaluating the
 * cell, so a leading `=`, `+`, `-`, `@` or tab is written behind an apostrophe.
 */
import { describe, expect, it, vi } from 'vitest'

const titles: Record<number, string> = {
  1: '=HYPERLINK("http://example.invalid","open")',
  2: '+1',
  3: '-1',
  4: '@SUM(A1)',
  5: '\tTabbed',
  6: 'A\rB',
  7: 'plain title',
  8: 'with,comma',
}

vi.mock('@/lib/auth', () => ({ requirePrincipal: () => ({ actorId: 'owner' }) }))
vi.mock('@learning-hub/db/repos/tasks', () => ({
  listTimeLogs: () =>
    Object.keys(titles).map((key) => ({
      id: Number(key),
      taskId: Number(key),
      day: '2026-12-05',
      sessionMs: 25 * 60_000,
      source: 'timer',
      startedAt: '2026-12-05T09:00:00.000Z',
    })),
  getTaskItem: (id: number) => ({ id, title: titles[id] ?? '' }),
}))

import { GET } from '../src/server/handlers/tasks-worklog/export/route'

async function body(): Promise<string> {
  const res = await GET(new Request('http://localhost/api/tasks-worklog/export'))
  expect(res.status).toBe(200)
  return res.text()
}

describe('GET /api/tasks-worklog/export', () => {
  it('prefixes a title a spreadsheet would evaluate', async () => {
    const csv = await body()
    expect(csv).toContain(`"'=HYPERLINK(""http://example.invalid"",""open"")"`)
    expect(csv).toContain(`,'+1,`)
    expect(csv).toContain(`,'-1,`)
    expect(csv).toContain(`,'@SUM(A1),`)
    expect(csv).toContain(`,'\tTabbed,`)
  })

  it('quotes a title carrying a lone CR, so it cannot break the record', async () => {
    const csv = await body()
    expect(csv).toContain(`,"A\rB",`)
  })

  it('leaves an ordinary title alone and still quotes a comma', async () => {
    const csv = await body()
    expect(csv).toContain(`,plain title,`)
    expect(csv).toContain(`,"with,comma",`)
  })

  it('keeps one record per log', async () => {
    const csv = await body()
    expect(csv.split('\r\n')).toHaveLength(Object.keys(titles).length + 1)
  })
})
