/**
 * The automation usage surface (AUE-009 rules 4 to 9, ACL-001).
 *
 * Overview: a usage line with used, limit and reset date; at the cap with drops, a banner that names
 * the quota and the reset date and is not a failure; per-rule counts. Rules: the same counts from
 * the one usage response, and the plan's count cap as a stated refusal with the count, never a
 * generic error. The lane's own keys are loaded here directly because the lane index is the
 * orchestra's file; the fixtures are the shape `GET /api/automations/usage` returns.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { en as usageEn } from '@learning-hub/core/i18n/catalogs/lanes/aue-usage'
import { ar as usageAr } from '@learning-hub/core/i18n/catalogs/lanes/aue-usage.ar'
import { en as quotaEn } from '@learning-hub/core/i18n/catalogs/lanes/aue-quota'
import { ar as quotaAr } from '@learning-hub/core/i18n/catalogs/lanes/aue-quota.ar'
import { OverviewPanel } from '../../src/components/automations/OverviewPanel'
import { RulesPanel } from '../../src/components/automations/RulesPanel'

const en = createTranslator('en', { en: { ...CATALOGS.en, ...usageEn, ...quotaEn } }).t
// The real Arabic catalog (registered by the suite setup) with this slice's lanes laid over it, so
// every label on the screen is the shipped Arabic copy, not an English fallback.
const ar = createTranslator('ar', {
  en: { ...CATALOGS.en, ...usageEn, ...quotaEn },
  ar: { ...CATALOGS.ar, ...usageAr, ...quotaAr },
}).t

const WS = 'ws-usage'
const PERIOD = '2026-12-01T00:00:00.000Z'
const RESET = '2027-01-01T00:00:00.000Z'

const indexRule = (id: string, name: string) => ({
  id,
  name,
  enabled: true,
  state: 'active',
  flags: [],
  triggerKind: 'event',
  triggerEvent: 'quest.completed',
  // A rule with runs this month has a last run: the index reads it from the same run rows.
  lastRunAt: Date.UTC(2026, 11, 21, 9),
  consecutiveFailures: 0,
  pausedReason: null,
  missedTriggers: 0,
})
const rule = (id: string, name: string, enabled: boolean) => ({
  id,
  name,
  enabled,
  pausedReason: null,
  triggerKind: 'event',
  triggerEvent: 'quest.completed',
  conditions: [],
  actions: [],
})
const usage = (over: Record<string, unknown> = {}) => ({
  limit: 100,
  unreadable: false,
  used: 40,
  periodStart: PERIOD,
  resetAt: RESET,
  drops: [],
  perRule: [
    { ruleId: 'r1', runs: 30 },
    { ruleId: 'r2', runs: 10 },
  ],
  enabled: { count: 2, cap: 5, unreadable: false },
  ...over,
})

type Reply = { status?: number; body: unknown }
let routes: Record<string, (init?: RequestInit) => Reply>
const calls: string[] = []

beforeEach(() => {
  cleanup()
  calls.length = 0
  routes = {
    '/api/automation-index': () => ({
      body: { rules: [indexRule('r1', 'Notify'), indexRule('r2', 'Log')] },
    }),
    '/api/automation-notices': () => ({ body: { notices: [] } }),
    '/api/automation-messages': () => ({ body: { messages: [] } }),
    '/api/automations': () => ({
      body: {
        rules: [rule('r1', 'Notify', true), rule('r2', 'Log', true), rule('r3', 'Third', false)],
      },
    }),
    '/api/automations/usage': () => ({ body: usage() }),
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).split('?')[0]!
      calls.push(`${init?.method ?? 'GET'} ${path}`)
      const reply = routes[path]?.(init) ?? { status: 404, body: {} }
      return new Response(JSON.stringify(reply.body), {
        status: reply.status ?? 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})
afterEach(() => vi.unstubAllGlobals())

const overview = (t = en) => render(<OverviewPanel t={t} workspaceId={WS} onOpenRules={() => {}} />)

describe('the Overview usage line and banner', () => {
  it('shows used over limit with the reset date, per-rule counts, and no banner under the cap', async () => {
    overview()
    const line = await screen.findByTestId('automation-usage-line')
    expect(line.textContent).toContain('40 of 100 automation runs used this month.')
    expect(line.textContent).toContain('Automation runs start again on')
    expect(screen.queryByTestId('automation-quota-banner')).toBeNull()
    const counts = (await screen.findAllByTestId('automation-rule-runs')).map((n) => n.textContent)
    expect(counts).toEqual(['30 runs this month', '10 runs this month'])
    // A rule that has run this month never reads "never run".
    expect(screen.queryByText(/Never run/)).toBeNull()
    // One request for the usage, not one per rule.
    expect(calls.filter((c) => c.endsWith('/api/automations/usage'))).toHaveLength(1)
  })

  it('at the cap with drops, names the quota and the reset date, and does not read as a failure', async () => {
    routes['/api/automations/usage'] = () => ({
      body: usage({
        used: 100,
        drops: [
          { ruleId: 'r1', runKey: 'k1', code: 'over_cap', at: Date.UTC(2026, 11, 20, 9) },
          { ruleId: 'r2', runKey: 'k2', code: 'over_cap', at: Date.UTC(2026, 11, 21, 9) },
        ],
      }),
    })
    overview()
    const banner = await screen.findByTestId('automation-quota-banner')
    expect(banner.textContent).toContain(en('automation.quota.banner', { limit: 100 }))
    expect(banner.textContent).toContain('Automation runs start again on')
    expect(banner.textContent).toContain(
      '2 runs were held back this month by the limit. The rules are still on.',
    )
    expect(banner.textContent).toContain('Most recent: Log on')
    // Not a failure tone: no alert role, and no rule was paused or switched off by it.
    expect(within(banner.parentElement!.parentElement!).queryByRole('alert')).toBeNull()
    expect(banner.textContent).not.toMatch(/paused|failed|went wrong/i)
    expect(screen.queryByText(en('l7.ov.state.paused'))).toBeNull()
  })

  it('is silent at the cap when nothing was actually dropped', async () => {
    routes['/api/automations/usage'] = () => ({ body: usage({ used: 100, drops: [] }) })
    overview()
    await screen.findByTestId('automation-usage-line')
    expect(screen.queryByTestId('automation-quota-banner')).toBeNull()
  })

  it('says the limit could not be read, instead of an unlimited plan, when runs are held back', async () => {
    routes['/api/automations/usage'] = () => ({
      body: usage({
        limit: null,
        unreadable: true,
        drops: [
          { ruleId: 'r1', runKey: 'k1', code: 'limit_unreadable', at: Date.UTC(2026, 11, 20) },
        ],
      }),
    })
    overview()
    const banner = await screen.findByTestId('automation-quota-banner')
    expect(banner.textContent).toContain(en('automation.usage.unreadable'))
    expect(screen.getByTestId('automation-usage-line').textContent).not.toMatch(/does not cap/)
  })

  it('says an uncapped plan is uncapped, in words', async () => {
    routes['/api/automations/usage'] = () => ({ body: usage({ limit: null, used: 7 }) })
    overview()
    const line = await screen.findByTestId('automation-usage-line')
    expect(line.textContent).toContain('7 automation runs this month. This plan does not cap runs.')
  })

  it('keeps the rules and notices when the usage read fails', async () => {
    routes['/api/automations/usage'] = () => ({ status: 500, body: {} })
    overview()
    expect(await screen.findByTestId('automation-usage-error')).toBeTruthy()
    expect(screen.getAllByTestId('l7-index-row')).toHaveLength(2)
    expect(screen.queryByTestId('automation-quota-banner')).toBeNull()
  })

  it('writes the Arabic banner with its plural and the reset date', async () => {
    routes['/api/automations/usage'] = () => ({
      body: usage({
        used: 100,
        drops: [{ ruleId: 'r1', runKey: 'k1', code: 'over_cap', at: Date.UTC(2026, 11, 20) }],
      }),
    })
    overview(ar)
    expect(await screen.findByText(ar('l7.ov.advice'))).toBeTruthy()
    const banner = await screen.findByTestId('automation-quota-banner')
    expect(banner.textContent).toContain('استهلكت مساحة العمل كل')
    expect(banner.textContent).toContain('تبدأ تشغيلات الأتمتة من جديد في')
    expect(banner.textContent).toContain('مُنع تشغيل واحد هذا الشهر')
    expect(banner.textContent).not.toMatch(/\{|automation\.(usage|quota)/)
  })
})

describe('the Rules list counts and the enable cap', () => {
  const rules = () => render(<RulesPanel t={en} workspaceId={WS} />)

  it('shows runs this month on each row and how many rules are on against the cap', async () => {
    rules()
    expect((await screen.findByTestId('automation-enabled-count')).textContent).toBe(
      '2 of 5 automations are on.',
    )
    const rows = await screen.findAllByTestId('l7-rule')
    expect(rows.map((r) => within(r).getByTestId('automation-rule-runs').textContent)).toEqual([
      '30 runs this month',
      '10 runs this month',
      '0 runs this month',
    ])
  })

  it('says "turn one off" with the count when the plan cap refuses a switch-on, not a generic error', async () => {
    routes['/api/automations/:id/enable'] = () => ({ status: 409, body: {} })
    routes['/api/automations/r3/enable'] = () => ({
      status: 409,
      body: {
        error: 'x',
        detail: { code: 'automation_limit', count: 5, cap: 5, filter: 'enabled' },
      },
    })
    let call = 0
    routes['/api/automations/usage'] = () => ({
      body: usage({ enabled: { count: call++ === 0 ? 4 : 5, cap: 5, unreadable: false } }),
    })
    rules()
    const rows = await screen.findAllByTestId('l7-rule')
    fireEvent.click(within(rows[2]!).getByRole('switch'))
    const refusal = await screen.findByTestId('automation-enable-refusal')
    await waitFor(() =>
      expect(refusal.textContent).toBe(
        '5 of 5 automations are on. Turn one off to switch this one on.',
      ),
    )
    expect(screen.queryByText(en('l7.common.error'))).toBeNull()
  })

  it('says the cap could not be read when that is why a switch-on was refused', async () => {
    routes['/api/automations/r3/enable'] = () => ({
      status: 409,
      body: { error: 'x', detail: { code: 'limit_unreadable', filter: 'enabled' } },
    })
    rules()
    const rows = await screen.findAllByTestId('l7-rule')
    fireEvent.click(within(rows[2]!).getByRole('switch'))
    expect((await screen.findByTestId('automation-enable-refusal')).textContent).toBe(
      en('automation.usage.enableUnreadable'),
    )
  })

  it('shows no counts, and no error, when the usage read fails', async () => {
    routes['/api/automations/usage'] = () => ({ status: 500, body: {} })
    rules()
    expect(await screen.findAllByTestId('l7-rule')).toHaveLength(3)
    expect(screen.queryByTestId('automation-rule-runs')).toBeNull()
    expect(screen.queryByTestId('automation-enabled-count')).toBeNull()
    expect(screen.queryByText(en('l7.common.error'))).toBeNull()
  })
})
