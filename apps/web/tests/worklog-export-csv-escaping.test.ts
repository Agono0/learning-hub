/**
 * The worklog CSV export lands in a spreadsheet, so a cell a spreadsheet would evaluate is not text:
 * a leading `=`, `+`, `-` or `@` is defused with an apostrophe, and a bare CR is quoted under RFC
 * 4180 rather than splitting the row. Driven through the route against an isolated temp SQLite DB,
 * because `csvField` is local to the handler.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

// single test file -> single module registry; the db module reads this at import time
const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-worklog-csv-')), 'worklog-csv.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  tasks: typeof import('../app/api/tasks/route')
  tick: typeof import('../app/api/tasks-time/tick/route')
  exportRoute: typeof import('../app/api/tasks-worklog/export/route')
}
let M: Modules

function req(url: string, method: string, body?: unknown): Request {
  return new Request(`http://localhost${url}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

const DAY = '2026-04-05'

async function tracked(title: string): Promise<void> {
  const created = await M.tasks.POST(req('/api/tasks', 'POST', { title }))
  expect(created.status).toBe(201)
  const id = (await created.json()).task.id
  const ticked = await M.tick.POST(
    req('/api/tasks-time/tick', 'POST', {
      taskId: id,
      sessionMs: 120_000,
      startedAt: `${DAY}T09:00:00.000Z`,
    }),
  )
  expect(ticked.status).toBe(201)
}

async function exportBody(): Promise<string> {
  const res = await M.exportRoute.GET(req(`/api/tasks-worklog/export?from=${DAY}&to=${DAY}`, 'GET'))
  expect(res.status).toBe(200)
  return res.text()
}

beforeAll(async () => {
  M = {
    tasks: await import('../app/api/tasks/route'),
    tick: await import('../app/api/tasks-time/tick/route'),
    exportRoute: await import('../app/api/tasks-worklog/export/route'),
  }
})

describe('the worklog CSV export and cells a spreadsheet would act on', () => {
  it('leaves an ordinary title as it is, and defuses each formula-leading one', async () => {
    await tracked('Ordinary title')
    await tracked('=SUM(A1:A2)')
    await tracked('+1 555 0100')
    await tracked('-draft notes')
    await tracked('@someone')

    const body = await exportBody()
    const lines = body.split('\r\n')
    expect(lines[0]).toBe('task_id,title,day,minutes,source,started_at')
    // The apostrophe is the spreadsheet's "this is text", and nothing else about the field moves.
    expect(body).toContain(',Ordinary title,')
    expect(body).toContain(",'=SUM(A1:A2),")
    expect(body).toContain(",'+1 555 0100,")
    expect(body).toContain(",'-draft notes,")
    expect(body).toContain(",'@someone,")
    // One row per tracked task: nothing above split a row in two.
    expect(lines.filter((line) => line.length > 0)).toHaveLength(6)
  })

  it('quotes a title that carries a bare carriage return instead of letting it split the row', async () => {
    await tracked('carriage\rreturn')
    const body = await exportBody()
    // RFC 4180 quoting, and the CR stays inside the quoted field rather than ending the record.
    expect(body).toContain('"carriage\rreturn"')
    const rows = body.split('\r\n').filter((line) => line.includes('carriage'))
    expect(rows).toHaveLength(1)
  })
})
