/**
 * GET /api/commitments stays a read (spec 31/ECO-1006): it previews the weekly
 * adjudication and writes nothing. POST /api/commitments/adjudicate is the only
 * writer, and it is idempotent so a client may call it on every app open.
 * Harness shape copied from apps/web/tests/world-ledger-export.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-commit-adjudicate-')), 'adjudicate.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  commitments: typeof import('../src/server/handlers/commitments/route')
  adjudicate: typeof import('../src/server/handlers/commitments/adjudicate/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

type Adjudication = {
  id: number
  previousStatus: string
  status: string
  met: boolean
  changed: boolean
}
type ListBody = { commitments: { id: number; status: string }[]; adjudications: Adjudication[] }
type AdjudicateBody = { ok: boolean; changed: number; adjudications: Adjudication[] }

function statusOf(id: number): string {
  return M.db
    .getDb()
    .select()
    .from(M.db.commitments)
    .all()
    .find((c) => c.id === id)!.status
}

beforeAll(async () => {
  M = {
    commitments: await import('../src/server/handlers/commitments/route'),
    adjudicate: await import('../src/server/handlers/commitments/adjudicate/route'),
    db: await import('@learning-hub/db'),
  }
})

describe('GET /api/commitments leaves the rows unchanged (ECO-1006)', () => {
  it('previews a broken decision without persisting it', async () => {
    const row = M.db.createCommitment({
      title: 'Preview only route',
      metric: 'lessons',
      threshold: 10,
      endsAt: '2026-04-01',
    })

    const res = await M.commitments.GET(authed('http://localhost/api/commitments'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as ListBody
    const mine = body.adjudications.find((a) => a.id === row.id)!
    expect(mine.status).toBe('broken')
    expect(mine.changed).toBe(true)

    // The read wrote nothing: the stored status is still the insert default.
    expect(statusOf(row.id)).toBe('active')
    expect(body.commitments.find((c) => c.id === row.id)!.status).toBe('active')
  })
})

describe('POST /api/commitments/adjudicate persists and is idempotent', () => {
  it('writes the decision once and reports nothing to change on a second call', async () => {
    const row = M.db.createCommitment({
      title: 'Persist this one',
      metric: 'lessons',
      threshold: 10,
      endsAt: '2026-04-01',
    })
    expect(statusOf(row.id)).toBe('active')

    const first = await M.adjudicate.POST(
      authed('http://localhost/api/commitments/adjudicate', { method: 'POST' }),
    )
    expect(first.status).toBe(200)
    const firstBody = (await first.json()) as AdjudicateBody
    expect(firstBody.ok).toBe(true)
    expect(firstBody.changed).toBeGreaterThan(0)
    expect(statusOf(row.id)).toBe('broken')

    const second = await M.adjudicate.POST(
      authed('http://localhost/api/commitments/adjudicate', { method: 'POST' }),
    )
    const secondBody = (await second.json()) as AdjudicateBody
    expect(secondBody.changed).toBe(0)
    expect(statusOf(row.id)).toBe('broken')
  })
})
