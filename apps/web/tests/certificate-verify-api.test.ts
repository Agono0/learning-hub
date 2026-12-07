/** /api/verify/certificate: public, no session, minimal body, limited per address (LMS-133). */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-verify-')), 'r.db')
// The visitor address is read from X-Forwarded-For only when the install names its proxy.
process.env.LH_TRUSTED_PROXIES = '10.0.0.1'

let R: typeof import('../src/server/handlers/verify/certificate/route')
const url = 'http://x/api/verify/certificate'
const get = (qs: string, ip = '203.0.113.7') =>
  new Request(`${url}?${qs}`, { headers: { 'x-forwarded-for': ip } })

const codes: Record<string, string> = {}

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const core = await import('@learning-hub/core/courses')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  let n = 0
  const make = (title: string, extra: Record<string, unknown>) => {
    const courseId = client
      .insert(db.courses)
      .values({ trackId: track.id, title })
      .returning()
      .all()[0]!.id
    const bytes = Array.from({ length: core.CERT_BODY_LENGTH }, (_, i) => (i * 7 + n * 3) % 32)
    n++
    const code = core.newCertificateCode(bytes)
    client
      .insert(db.certificates)
      .values({
        courseId,
        code,
        issuedAt: '2026-05-01T00:00:00.000Z',
        snapshot: { examScore: 0.93, title },
        ...extra,
      })
      .run()
    return code
  }
  codes.named = make('Drawing', { holderName: 'Sam Rivers' })
  codes.hidden = make('Painting', {})
  codes.revoked = make('Sculpture', {
    state: 'revoked',
    revokeReason: 'integrity_finding',
    revokeNote: 'copied',
  })
  R = await import('../src/server/handlers/verify/certificate/route')
})

describe('public certificate check', () => {
  it('answers with no session, showing title, state, date and an opted-in name only', async () => {
    const res = await R.GET(get(`code=${codes.named}`))
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('x-robots-tag')).toContain('noindex')
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')
    const out = (await res.json()) as { check: Record<string, unknown> }
    expect(out.check).toMatchObject({
      found: true,
      state: 'issued',
      courseTitle: 'Drawing',
      holderName: 'Sam Rivers',
    })
    expect(JSON.stringify(out)).not.toMatch(/0\.93|examScore|courseId|userId/)
  })

  it('hides a name the holder did not choose to show', async () => {
    const out = (await (await R.GET(get(`code=${codes.hidden}`, '203.0.113.8'))).json()) as {
      check: Record<string, unknown>
    }
    expect(out.check.found).toBe(true)
    expect('holderName' in out.check).toBe(false)
  })

  it('shows a revoked code by state and title only, with no reason or note', async () => {
    const out = (await (await R.GET(get(`code=${codes.revoked}`, '203.0.113.9'))).json()) as {
      check: Record<string, unknown>
    }
    expect(out.check).toEqual({ found: true, state: 'revoked', courseTitle: 'Sculpture' })
  })

  it('gives the same body for a mistyped, partial and unknown code', async () => {
    const typo = codes.named!.slice(0, -1) + (codes.named!.endsWith('A') ? 'B' : 'A')
    const bodies = []
    for (const c of [typo, codes.named!.slice(0, 5), 'ZZZZZZZZZZ', '']) {
      const res = await R.GET(get(`code=${c}`, '203.0.113.10'))
      bodies.push(await res.json())
    }
    for (const b of bodies) expect(b).toEqual({ ok: true, check: { found: false } })
  })

  it('limits one address and states the limit, while another address still works', async () => {
    let last: Response | null = null
    for (let i = 0; i < 11; i++) last = await R.GET(get('code=NOPE', '198.51.100.5'))
    expect(last!.status).toBe(429)
    expect(last!.headers.get('retry-after')).not.toBeNull()
    const body = (await last!.json()) as { message: string }
    expect(body.message).toContain('10 per minute')
    expect((await R.GET(get('code=NOPE', '198.51.100.6'))).status).toBe(200)
  })
})
