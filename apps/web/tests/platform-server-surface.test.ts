/**
 * The platform server's rules, driven through the real handler (unit C6, spec PLAT-1770 to PLAT-1779).
 *
 * What this proves, and it is behaviour rather than an import: a digest plan over the webhooks this
 * machine is configured with names every subscriber and skips nothing; a retryable answer earns a
 * retry with its delay while a 404 is a give-up the subscriber chose; the digest window is seven
 * days; the guard refuses a cross-site write and allows a same-origin read; and no webhook URL
 * reaches the response, because these URLs can carry a token in the path or query.
 *
 * The environment is set here rather than read from the machine, so the suite states its inputs.
 */
import { type Body } from './helpers/json'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-platform-server-')), 'platform.db')
process.env.LEARNING_HUB_DB = tempDbFile
process.env.LEARNING_HUB_WEBHOOKS =
  'https://hooks.example.com/hub/weekly-secret-1,https://hooks.example.com/b'
delete process.env.VAPID_PUBLIC_KEY
delete process.env.VAPID_PRIVATE_KEY

const route = await import('@/server/handlers/diagnostics/platform-server/route')
const readJson = async (res: Response) => (await res.json()) as Body

let asOwner: Awaited<ReturnType<typeof makeTestOwner>>

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
})

describe('the platform server screen', () => {
  it('refuses an anonymous caller before it reports anything', async () => {
    const res = await route.GET(new Request('http://localhost/api/diagnostics/platform-server'))
    // 401 exactly: a 403 here would mean the handler decided the caller was signed in but not
    // allowed, which is a different and much worse answer for a request carrying no credentials.
    expect(res.status).toBe(401)
  })

  it('plans the digest over every configured webhook and skips none', async () => {
    const report = await readJson(
      await route.GET(asOwner.request('/api/diagnostics/platform-server')),
    )
    expect(report.digest.plan.subscriberCount).toBe(2)
    expect(report.digest.plan.targets).toEqual(['webhook-1', 'webhook-2'])
    expect(report.digest.plan.skipped).toEqual([])
    expect(report.digest.plan.fatalOnFailure).toBe(false)
  })

  it('anchors the window on the clock it ran at, not on itself', async () => {
    // A fixed clock, because a window checked against its own timestamps proves only that the two
    // numbers are seven days apart - which is equally true of a window anchored on the wrong day.
    const ranAt = new Date('2026-12-03T03:00:00.000Z')
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(ranAt)
    try {
      const report = await readJson(
        await route.GET(asOwner.request('/api/diagnostics/platform-server')),
      )
      expect(report.digest.window.until).toBe(ranAt.toISOString())
      expect(report.digest.window.since).toBe(
        new Date(ranAt.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('retries a 503 and gives up on a 404, which is the subscriber answering', async () => {
    const report = await readJson(
      await route.GET(asOwner.request('/api/diagnostics/platform-server')),
    )
    const byStatus = new Map(report.delivery.outcomes.map((o: Body) => [o.status, o.decision]))
    expect(byStatus.get(503)).toMatchObject({ kind: 'retry' })
    expect((byStatus.get(503) as { delayMs: number }).delayMs).toBeGreaterThan(0)
    expect(byStatus.get(404)).toMatchObject({ kind: 'give-up', reason: 'not-retryable' })
  })

  it('allows a same-origin read and refuses a cross-site write', async () => {
    const report = await readJson(
      await route.GET(asOwner.request('/api/diagnostics/platform-server')),
    )
    const verdicts = report.guard.verdicts as Array<{
      label: string
      verdict: { ok: boolean; status?: number }
    }>
    const read = verdicts.find((v) => v.label.includes('same-origin GET'))
    const crossSite = verdicts.find((v) => v.label.includes('cross-site POST'))
    expect(read?.verdict.ok).toBe(true)
    expect(crossSite?.verdict.ok).toBe(false)
    expect([401, 403]).toContain(crossSite?.verdict.status)
  })

  it('finds the surface this build serves and names the one it does not', async () => {
    // The route table is the app's own, read from the files this build ships. A probe that answered
    // "match" for everything would be worse than no probe: it would tell a maintainer a declared
    // path is served when the app would 404 it.
    const served = await readJson(
      await route.GET(
        asOwner.request('/api/diagnostics/platform-server?path=/api/platform/deliveries'),
      ),
    )
    const absent = await readJson(
      await route.GET(asOwner.request('/api/diagnostics/platform-server?path=/api/not-a-surface')),
    )
    expect(served.probes.route.kind).toBe('match')
    expect(absent.probes.route.kind).toBe('miss')
    expect(String(absent.probes.route.line)).toMatch(/not found|404/i)
  })

  it('counts the fragments it withholds for each subscriber instead of printing them', async () => {
    const report = await readJson(
      await route.GET(asOwner.request('/api/diagnostics/platform-server')),
    )
    const counts = report.redaction.fragmentsPerSubscriber as number[]
    expect(counts).toHaveLength(report.digest.plan.subscriberCount)
    expect(counts.every((count) => count > 0)).toBe(true)
    // The subscriber with the secret in its path withholds strictly more than the plain one.
    expect(counts[0]).toBeGreaterThan(counts[1])
  })

  it('never returns a webhook URL, only the prefix that is safe to log', async () => {
    const res = await route.GET(asOwner.request('/api/diagnostics/platform-server'))
    const body = JSON.stringify(await res.json())
    expect(body).not.toContain('weekly-secret-1')
    expect(body).not.toContain('/hub/')
    expect(body).toContain('hooks.example.com')
  })
})
