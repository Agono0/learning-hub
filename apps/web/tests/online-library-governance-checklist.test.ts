/**
 * /api/online/library/governance: the checklist before a workspace shares designs. Three rows are
 * verified by the app, three are the admin's, the rollout stays off while any row is open, and a
 * completed checklist leaves a record naming who cleared it.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-govcheck-')), 'g.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

interface ChecklistAnswer {
  ok: boolean
  rows: { item: string; verified: boolean; satisfied: boolean }[]
  complete: boolean
  remaining: string[]
  code?: string
  record?: { completedBy: string; completedAt: number }
}

let R: { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> }

const ALL = { memberThemeDecided: true, contrastMinimumChosen: true, exitPlanStated: true }
const NONE = { memberThemeDecided: false, contrastMinimumChosen: false, exitPlanStated: false }

const post = (body: unknown) =>
  R.POST(
    new Request('http://localhost/api/online/library/governance', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  const { createDesign, getDb, setActiveDesign } = await import('@learning-hub/db')
  const { BUILTIN_DESIGNS, duplicateDesignSystem } =
    await import('@learning-hub/core/design-systems')
  // A default design has to exist, or the app's own row stays open and nothing can ever complete.
  getDb()
  const created = createDesign({ doc: { ...BUILTIN_DESIGNS[0], id: 'house', name: 'House' } })
  setActiveDesign(created.design.id)
  R =
    (await import('../src/server/handlers/online/library/governance/route')) as unknown as typeof R
})

describe('the checklist', () => {
  it('lists six rows, three of them verified by the app', async () => {
    const res = await R.GET(new Request('http://localhost/api/online/library/governance'))
    expect(res.status).toBe(200)
    const json = (await res.json()) as ChecklistAnswer
    expect(json.rows).toHaveLength(6)
    expect(json.rows.filter((row) => row.verified)).toHaveLength(3)
    // Nothing declared on a first visit, so the rollout is off.
    expect(json.complete).toBe(false)
  })

  it('keeps the rollout off and names what is left while a row is open', async () => {
    const res = await post({ workspaceId: 'default', answers: NONE })
    expect(res.status).toBe(409)
    const json = (await res.json()) as ChecklistAnswer
    expect(json.code).toBe('checklist_incomplete')
    expect(json.remaining).toContain('member_theme_decided')
    expect(json.record).toBeUndefined()
  })

  it('records who cleared it once every row is satisfied', async () => {
    const res = await post({ workspaceId: 'default', answers: ALL, completedBy: 'lea' })
    expect(res.status).toBe(200)
    const json = (await res.json()) as ChecklistAnswer
    expect(json.ok).toBe(true)
    expect(json.record?.completedBy).toBe('lea')
    expect(typeof json.record?.completedAt).toBe('number')
  })
})
