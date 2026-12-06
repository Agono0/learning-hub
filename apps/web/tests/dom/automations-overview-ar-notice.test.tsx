/**
 * A failing rule's notice in Arabic: the count reaches the plural block as a number.
 *
 * The panel used to hand `String(n.failures)` to `l7.ov.notice.failing`. English reads that key as a
 * plain `{n}`, so nothing showed; the Arabic value is a plural block, and plural.ts refuses a string
 * ("needs a finite number, got the string "3""), so the whole /automations page fell into the error
 * boundary and its Arabic shots never found a heading (#3524). The assertion is the few/many choice,
 * not the digits: 3 must read "مرات" and 11 "مرة".
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { en as l7En } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'
import { ar as l7Ar } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export.ar'
import { OverviewPanel } from '../../src/components/automations/OverviewPanel'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const ar = createTranslator('ar', {
  en: { ...CATALOGS.en, ...l7En },
  ar: { ...CATALOGS.ar, ...l7Ar },
}).t

const WS = 'ws-notice'

const indexRule = (id: string, name: string) => ({
  id,
  name,
  enabled: true,
  state: 'failing',
  flags: [],
  consecutiveFailures: 3,
  runCount: 41,
  lastRunAt: Date.UTC(2026, 11, 3, 6),
  lastRunStatus: 'failed',
  triggerKind: 'schedule',
  triggerEvent: 'daily',
  missedTriggers: 2,
  noticeOpen: true,
})

const notice = (failures: number) => ({
  id: 'n1',
  ruleId: 'r1',
  kind: 'failing',
  errorClass: 'timeout',
  actionType: 'notify',
  failures,
  createdAt: Date.UTC(2026, 11, 3, 6),
})

let failures = 3

beforeEach(() => {
  cleanup()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input).split('?')[0]!
      const body: Record<string, unknown> =
        path === '/api/automation-index'
          ? { rules: [indexRule('r1', 'Daily review digest')] }
          : path === '/api/automation-notices'
            ? { notices: [notice(failures)] }
            : path === '/api/automation-messages'
              ? { messages: [] }
              : path === '/api/automations/usage'
                ? {
                    limit: 100,
                    used: 40,
                    unreadable: false,
                    periodStart: '2026-12-01T00:00:00.000Z',
                    resetAt: '2027-01-01T00:00:00.000Z',
                    drops: [],
                    perRule: [],
                    enabled: { count: 1, cap: 5, unreadable: false },
                  }
                : {}
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})
afterEach(() => vi.unstubAllGlobals())

const renderPanel = () => render(<OverviewPanel t={ar} workspaceId={WS} onOpenRules={() => {}} />)

describe('the Arabic failing notice', () => {
  it('selects the few form for 3 failures instead of throwing on a string', async () => {
    failures = 3
    renderPanel()
    const text = stripIsolates((await screen.findByTestId('l7-notice')).textContent ?? '')
    expect(text).toContain('فشلت القاعدة "Daily review digest"')
    expect(text).toContain('مرات متتالية')
    expect(text).toContain('انتهت مهلة الطلب')
  })

  it('selects the many form for 11 failures', async () => {
    failures = 11
    renderPanel()
    const text = stripIsolates((await screen.findByTestId('l7-notice')).textContent ?? '')
    expect(text).toContain('مرة متتالية')
    expect(text).not.toContain('مرات متتالية')
  })

  it('counts the rule row streak and its missed triggers as numbers too', async () => {
    failures = 3
    renderPanel()
    await screen.findByTestId('l7-notice')
    const rows = stripIsolates(
      (await screen.findAllByTestId('l7-index-row')).map((r) => r.textContent ?? '').join(' '),
    )
    expect(rows).toContain('فشلت 3 مرات متتالية')
    expect(rows).toContain('مرات')
  })
})
