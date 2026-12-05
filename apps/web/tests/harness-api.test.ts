/**
 * POST /api/themes/harness/run: the report shape, the failing token named, and the two statements that
 * matter — nothing uploaded, and the diff skipped when the run is offline.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-harness-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/themes/harness/run/route')

const run = (body: unknown) =>
  R.POST(
    new Request('http://x/api/themes/harness/run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const theme = {
  light: { '--text': '#111111', '--surface': '#ffffff' },
  dark: { '--text': '#f5f5f5', '--surface': '#111111' },
}

beforeAll(async () => {
  R = await import('../src/server/handlers/themes/harness/run/route')
})

describe('POST /api/themes/harness/run', () => {
  it('never uploads and says the diff was skipped offline', async () => {
    const res = await run({ theme, offline: true })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      uploaded: boolean
      diffSkipped: boolean
      counts: Record<string, number>
      findings: { check: string; status: string; token: string | null }[]
    }
    expect(body.uploaded).toBe(false)
    expect(body.diffSkipped).toBe(true)
    expect(body.findings.length).toBeGreaterThan(0)
    expect(body.counts.pass + body.counts.warn + body.counts.fail + body.counts.skipped).toBe(
      body.findings.length,
    )
  })

  it('names the token a failing pair is about', async () => {
    const lowContrast = {
      light: { '--text': '#cccccc', '--surface': '#ffffff' },
      dark: { '--text': '#222222', '--surface': '#111111' },
    }
    const res = await run({ theme: lowContrast, offline: true })
    const body = (await res.json()) as {
      findings: { status: string; token: string | null; detail: string }[]
    }
    const failures = body.findings.filter((finding) => finding.status === 'fail')
    expect(failures.length).toBeGreaterThan(0)
    expect(failures.some((finding) => finding.token !== null)).toBe(true)
  })

  it('runs the diff when a published version is given', async () => {
    const res = await run({ theme, published: theme, offline: false })
    const body = (await res.json()) as { diffSkipped: boolean }
    expect(body.diffSkipped).toBe(false)
  })

  it('refuses a body that is not a theme', async () => {
    const res = await run({ theme: { light: {}, dark: {} } })
    expect(res.status).toBe(200)
    const res2 = await run({ nope: true })
    expect(res2.status).toBeGreaterThanOrEqual(400)
  })
})
