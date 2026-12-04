/**
 * Server-rendered markup of the S6-AD screens, in both locales: the copy control on a shared plan,
 * the list of copied plans, and the access grant list. Assertions are about data and layout
 * contracts (direction, rows, state, controls), not catalog words, because the lane's strings are
 * registered by the section orchestra in a generated file.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { SharedPlanPayload } from '@learning-hub/core/share/plan-view'
import { SharedPlanView } from '@/components/share/SharedPlanView'
import { CopiedPlansList } from '@/components/share/CopiedPlansPanel'
import { AccessGrantList, type GrantRowView } from '@/components/access/AccessGrantPanel'

const payload = (copyAllowed: boolean): SharedPlanPayload => ({
  mode: 'plan',
  publishedAt: Date.UTC(2026, 11, 1),
  title: 'Biology',
  courseName: 'Biology',
  blocks: [{ title: 'Biology' }],
  completion: { done: 1, total: 2 },
  copyAllowed,
  notes: [],
  excluded: ['noteText'],
})

describe('SharedPlanView copy control', () => {
  const render = (copyAllowed: boolean, locale = 'en', onCopy?: () => void) =>
    renderToStaticMarkup(
      createElement(SharedPlanView, { payload: payload(copyAllowed), locale, onCopy }),
    )

  it('shows the copy button only when the owner allowed it', () => {
    expect(render(true, 'en', () => {})).toContain('data-testid="shared-plan-copy"')
    expect(render(false, 'en', () => {})).not.toContain('shared-plan-copy')
  })

  it('shows no copy button when no copy handler is given', () => {
    expect(render(true)).not.toContain('shared-plan-copy')
  })

  it('keeps Arabic right to left', () => {
    expect(render(true, 'ar', () => {})).toContain('dir="rtl"')
  })
})

describe('CopiedPlansList', () => {
  const plans = [
    {
      id: 'pc_1',
      ownerId: 'me',
      title: 'Biology',
      courseName: 'Bio 101',
      blocks: [{ title: 'a', dailyTarget: null }],
      examDate: '2027-03-01',
    },
  ]
  it('lists each copied plan with its title and exam date', () => {
    const html = renderToStaticMarkup(createElement(CopiedPlansList, { plans }))
    expect(html).toContain('Biology')
    expect(html).toContain('Bio 101')
    expect(html).toContain('2027-03-01')
  })
  it('renders in both locales', () => {
    expect(renderToStaticMarkup(createElement(CopiedPlansList, { plans, locale: 'ar' }))).toContain(
      'dir="rtl"',
    )
  })
})

describe('AccessGrantList', () => {
  const grants: GrantRowView[] = [
    {
      pageId: 'p1',
      pageTitle: 'Notes',
      principalId: 'alice',
      level: 'view',
      scope: 'page',
      effect: 'allow',
      expiresAt: null,
      state: 'permanent',
    },
    {
      pageId: 'p2',
      pageTitle: 'Plan',
      principalId: 'bob',
      level: 'edit',
      scope: 'tree',
      effect: 'deny',
      expiresAt: 5,
      state: 'expired',
    },
  ]
  const render = (extra: Record<string, unknown> = {}, locale = 'en') =>
    renderToStaticMarkup(createElement(AccessGrantList, { grants, locale, ...extra }))

  it('renders one row per grant with its state', () => {
    const html = render()
    expect(html.match(/data-testid="grant-row"/g)).toHaveLength(2)
    expect(html).toContain('data-state="permanent"')
    expect(html).toContain('data-state="expired"')
    expect(html).toContain('alice')
  })
  it('shows a revoke control only when revoking is wired', () => {
    expect(render()).not.toContain('grant-revoke')
    expect(render({ onAskRevoke: () => {}, onRevoke: () => {} })).toContain(
      'data-testid="grant-revoke"',
    )
  })
  it('asks once on the row before it revokes', () => {
    const html = render({ onAskRevoke: () => {}, onRevoke: () => {}, confirming: 'p1::alice' })
    expect(html).toContain('data-testid="grant-revoke-confirm"')
  })
  it('renders in Arabic right to left, and an empty list as an empty state', () => {
    expect(render({}, 'ar')).toContain('dir="rtl"')
    expect(renderToStaticMarkup(createElement(AccessGrantList, { grants: [] }))).not.toContain(
      'grant-row',
    )
  })
})
