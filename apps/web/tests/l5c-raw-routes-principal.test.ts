/**
 * Four handlers that never went through `withRoute` answered without a principal. They now start
 * with requirePrincipal: no credentials is 401, an owner is served (L5c, carried from #432).
 */
import { describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-l5c-raw-')), 'raw.db')

const url = (p: string) => `http://localhost${p}`
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

describe('raw GET routes require a principal', () => {
  it('images/[id]', async () => {
    const { GET } = await import('@/server/handlers/images/[id]/route')
    expect((await GET(new Request(url('/api/images/1')), ctx('1'))).status).toBe(401)
    const owner = await GET(
      new Request(url('/api/images/999999'), { headers: ownerHeaders() }),
      ctx('999999'),
    )
    expect(owner.status).toBe(404)
  })
  it('habits/reminders', async () => {
    const { GET } = await import('@/server/handlers/habits/reminders/route')
    expect((await GET(new Request(url('/api/habits/reminders')))).status).toBe(401)
    expect(
      (await GET(new Request(url('/api/habits/reminders'), { headers: ownerHeaders() }))).status,
    ).toBe(200)
  })
  it('habits/session-time', async () => {
    const { GET } = await import('@/server/handlers/habits/session-time/route')
    expect((await GET(new Request(url('/api/habits/session-time')))).status).toBe(401)
    expect(
      (await GET(new Request(url('/api/habits/session-time'), { headers: ownerHeaders() }))).status,
    ).toBe(200)
  })
  it('habits/[id]/insights', async () => {
    const { GET } = await import('@/server/handlers/habits/[id]/insights/route')
    expect((await GET(new Request(url('/api/habits/1/insights')), ctx('1'))).status).toBe(401)
    expect(
      (
        await GET(
          new Request(url('/api/habits/424242/insights'), { headers: ownerHeaders() }),
          ctx('424242'),
        )
      ).status,
    ).toBe(404)
  })
})
