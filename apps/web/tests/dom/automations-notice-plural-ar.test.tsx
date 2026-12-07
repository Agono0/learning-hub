/**
 * The failing-rule notice in Arabic (l7.ov.notice.failing).
 *
 * The Arabic sentence is an ICU plural on `{n}`: it says "فشلت مرة واحدة", "فشلت مرتين", "# مرات
 * متتالية". The English sentence is not a plural, so it prints whatever it is handed. The panel
 * handed both of them `String(notice.failures)`, which the plural formatter refuses - it throws
 * (packages/core/src/i18n/plural.ts, FMT-004 rule 3) - so the whole overview panel threw on an
 * Arabic page the moment a rule had failed, and rendered English without a word about it.
 *
 * This is the guard: the count reaches the Arabic sentence as a number.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

const notices = [
  {
    id: 'notice-1',
    ruleId: 'rule_1',
    kind: 'failing' as const,
    errorClass: 'over_cap',
    actionType: 'pause',
    failures: 3,
    createdAt: Date.parse('2026-12-03T05:00:00.000Z'),
  },
]

vi.mock('../../src/lib/l7-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/l7-api')>()
  return {
    ...actual,
    l7: {
      ...actual.l7,
      automationIndex: async () => [
        {
          id: 'rule_1',
          name: 'Nightly digest',
          enabled: true,
          state: 'failing',
          flags: [],
          triggerKind: 'event',
          triggerEvent: 'quest.completed',
          missedTriggers: 0,
          runCount: 3,
          lastRunAt: Date.parse('2026-12-03T05:00:00.000Z'),
          lastRunStatus: 'failed',
          noticeOpen: true,
        },
      ],
      notices: async () => notices,
      messages: async () => [],
      dismissNotice: async () => undefined,
    },
  }
})

vi.mock('../../src/lib/automation-usage-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/automation-usage-api')>()
  return {
    ...actual,
    fetchAutomationUsage: async () => {
      throw new Error('no usage in this test')
    },
  }
})

import { OverviewPanel } from '../../src/components/automations/OverviewPanel'

beforeEach(() => {
  cleanup()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

describe('the failing-rule notice in Arabic', () => {
  it('renders the plural sentence with the count as a number', async () => {
    const { t } = createTranslator('ar')
    render(<OverviewPanel t={t} workspaceId="ws-notices" onOpenRules={() => undefined} />)

    const notice = await screen.findByTestId('l7-notice')
    // "فشلت القاعدة "Nightly digest" # مرات متتالية" - the few/other form of the Arabic plural.
    expect(notice.textContent).toContain('فشلت القاعدة')
    expect(notice.textContent).toContain('3')
    expect(notice.textContent).toContain('مرات متتالية')
    // A raw catalog key on screen means the message never resolved.
    expect(notice.textContent).not.toContain('l7.')
  })

  it('agrees with a single failure, which Arabic says in its own words', async () => {
    notices[0]!.failures = 1
    const { t } = createTranslator('ar')
    render(<OverviewPanel t={t} workspaceId="ws-notices" onOpenRules={() => undefined} />)

    const notice = await screen.findByTestId('l7-notice')
    expect(notice.textContent).toContain('مرة واحدة')
  })
})
