/**
 * A library item's text in more than one language (MKT-403), through the publish handler: each
 * field is checked against its own limit, and the answer says which languages the item carries so
 * the form can tell a publisher what a reader in the other language will see.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-l10n-')), 'l.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))
// No worker in a test: the send has to fail so the handler takes its offline path. The library route
// reaches the network through the address-pinned transport (#2752), so the mock is there now - a
// registered sender that throws, which is what an unreachable worker looks like.
vi.mock('@/server/pinned-sender', async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  getPinnedSender: () => async () => {
    throw new Error('offline')
  },
}))

let R: { POST: (r: Request) => Promise<Response> }

function body(localized: Record<string, unknown>) {
  return {
    type: 'deck',
    title: 'Memory biases',
    tags: [],
    shareString: 'LH1_localized',
    license: 'CC0',
    timestamp: Date.now(),
    nonce: crypto.randomUUID(),
    localized,
  }
}

const post = (payload: unknown) =>
  R.POST(
    new Request('http://localhost/api/online/library', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  )

interface Answer {
  ok: boolean
  code?: string
  issues?: { field: string; problem: string; limit: number | null }[]
  languages?: { filled: string[]; missing: string[] }
}

beforeAll(async () => {
  R = await import('../src/server/handlers/online/library/route')
})

describe('localized text', () => {
  it('refuses a name longer than its field limit in either language', async () => {
    const res = await post(
      body({ name: { en: 'ok', ar: 'ط'.repeat(201) }, description: { en: 'd' } }),
    )
    // The body schema carries the same limits the module enforces, so the over-long text is
    // stopped at the door with the field named.
    expect(res.status).toBe(400)
    const json = (await res.json()) as { error: string; detail?: { path: string }[] }
    expect(json.error).toBe('Invalid request body')
    expect(json.detail?.map((d) => d.path)).toContain('localized.name.ar')
  })

  it('refuses a description with no language at all', async () => {
    const res = await post(body({ name: { en: 'Memory biases' }, description: {} }))
    expect(res.status).toBe(422)
    expect(((await res.json()) as Answer).issues?.[0].field).toBe('description')
  })

  it('says which languages the item carries', async () => {
    const both = (await (
      await post(
        body({ name: { en: 'Memory biases', ar: 'التحيزات' }, description: { en: 'd', ar: 'و' } }),
      )
    ).json()) as Answer
    expect(both.languages?.filled).toEqual(['ar', 'en'])
    expect(both.languages?.missing).toEqual([])

    const englishOnly = (await (
      await post(body({ name: { en: 'Memory biases' }, description: { en: 'd' } }))
    ).json()) as Answer
    expect(englishOnly.languages?.filled).toEqual(['en'])
    expect(englishOnly.languages?.missing).toEqual(['ar'])
  })
})
