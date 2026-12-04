import { describe, expect, it } from 'vitest'
import {
  ANNOUNCEMENT_BODY_MAX,
  announcementRecord,
  bannerState,
  publishAnnouncement,
  type Announcement,
} from '../src/workspace/announcements'
import {
  DORMANT_AFTER_DAYS,
  dormancyAndPlan,
  dormancyState,
  latestActivity,
} from '../src/workspace/dormancy'
import { askCopy, askForPlanChange, decideAsk } from '../src/billing/plan-change-request'
import { annualToMonthlyNote, decidePeriodSwitch } from '../src/billing/billing-period'

describe('an announcement to all members (ANC-001 to ANC-003)', () => {
  const base = {
    actorIsOwner: true,
    actorId: 'u1',
    authorName: 'Nadia',
    id: 'an_1',
    title: ' Maintenance Saturday ',
    body: 'We will be down 9-11.',
    publishedOn: '2026-06-01',
    expiresOn: '2026-06-05',
    liveAnnouncementId: null,
  }

  it('publishes a signed, dated banner and replaces the live one', () => {
    const d = publishAnnouncement(base)
    expect(d).toMatchObject({
      ok: true,
      replacesLiveBanner: null,
      signedWithAuthorAndDate: true,
      announcement: {
        title: 'Maintenance Saturday',
        authorName: 'Nadia',
        publishedOn: '2026-06-01',
      },
      audit: { action: 'workspace.announcement.published', announcementId: 'an_1' },
    })
    expect(publishAnnouncement({ ...base, liveAnnouncementId: 'an_0' })).toMatchObject({
      replacesLiveBanner: 'an_0',
    })
  })

  it('refuses a non-owner, an empty title or body, an over-long body and a past expiry', () => {
    expect(publishAnnouncement({ ...base, actorIsOwner: false }).ok).toBe(false)
    expect(publishAnnouncement({ ...base, title: ' ' }).ok).toBe(false)
    expect(publishAnnouncement({ ...base, body: ' ' }).ok).toBe(false)
    expect(publishAnnouncement({ ...base, body: 'x'.repeat(ANNOUNCEMENT_BODY_MAX + 1) }).ok).toBe(
      false,
    )
    expect(publishAnnouncement({ ...base, expiresOn: '2026-06-01' }).ok).toBe(false)
  })

  it('hides a dismissed or expired banner but keeps the record', () => {
    const live: Announcement = {
      id: 'an_1',
      title: 't',
      body: 'b',
      authorName: 'Nadia',
      publishedOn: '2026-06-01',
      expiresOn: '2026-06-05',
    }
    expect(
      bannerState({ announcement: live, dismissedByMember: false, today: '2026-06-02' }),
    ).toMatchObject({
      show: true,
    })
    expect(
      bannerState({ announcement: live, dismissedByMember: true, today: '2026-06-02' }),
    ).toMatchObject({
      show: false,
      stillInNoticeList: true,
    })
    expect(
      bannerState({ announcement: live, dismissedByMember: false, today: '2026-06-06' }).reason,
    ).toMatch(/expired/)
    expect(announcementRecord({ announcements: [live] }).dismissalDeletesNothing).toBe(true)
  })
})

describe('a dormant workspace (DOR-001 to DOR-003)', () => {
  it('marks dormancy past one stated threshold with the date and the definition', () => {
    const quiet = dormancyState({ lastActivityOn: '2026-01-01', today: '2026-06-01' })
    expect(quiet.dormant).toBe(true)
    expect(quiet.mark?.line).toContain('2026-01-01')
    expect(quiet.mark?.definition).toMatch(/signed-in action/)
    expect(quiet.dormant && quiet.restrictsAnything).toBe(false)
    expect(DORMANT_AFTER_DAYS).toBe(120)
  })

  it('clears at once on new activity and never touches money or retention', () => {
    const fresh = dormancyState({ lastActivityOn: '2026-05-30', today: '2026-06-01' })
    expect(fresh.dormant).toBe(false)
    expect(fresh.mark).toBeNull()
    expect(
      latestActivity([
        { kind: 'edit', on: '2026-04-01' },
        { kind: 'review', on: '2026-05-20' },
      ]),
    ).toBe('2026-05-20')
    expect(dormancyAndPlan()).toEqual({
      paidWorkspacesCanBeDormant: true,
      changesPlanState: false,
      shownInBillingUi: false,
      shortensRetention: false,
    })
  })
})

describe('approving a plan change (PLC-001 to PLC-003)', () => {
  const base = {
    actorRole: 'member' as const,
    actorId: 'm1',
    limitId: 'seats',
    reason: 'two new teachers',
    targetPlan: 'team',
    priceDifferenceMinor: 1900,
    currency: 'USD',
    hasBillingContact: true,
    openAskForSameLimit: false,
  }

  it('carries the limit, the reason and the money, and promises nothing', () => {
    const d = askForPlanChange(base)
    expect(d).toMatchObject({
      ok: true,
      deliveredTo: { owners: true, billingContact: true, asTask: true },
      updatesExistingAsk: false,
      promisesNothing: true,
      statesPriceCanChange: true,
      request: { limitId: 'seats', priceDifferenceMinor: 1900, targetPlan: 'team' },
    })
    expect(askForPlanChange({ ...base, openAskForSameLimit: true })).toMatchObject({
      updatesExistingAsk: true,
    })
    expect(askForPlanChange({ ...base, actorRole: 'owner' }).ok).toBe(false)
    expect(askForPlanChange({ ...base, reason: ' ' }).ok).toBe(false)
    expect(askCopy().toMember).toEqual({ key: 'billing.records.planask.member' })
  })

  it('is approved or declined by the owner only, and approval runs the upgrade flow', () => {
    expect(
      decideAsk({
        actorRole: 'owner',
        actorId: 'u1',
        approve: true,
        priceDifferenceMinor: 1900,
        currency: 'USD',
      }),
    ).toMatchObject({
      ok: true,
      state: 'approved',
      runsUpgradeFlow: true,
      money: { priceDifferenceMinor: 1900, currency: 'USD' },
      audit: { action: 'billing.plan_change.approved' },
    })
    expect(
      decideAsk({
        actorRole: 'owner',
        actorId: 'u1',
        approve: false,
        priceDifferenceMinor: 1900,
        currency: 'USD',
      }),
    ).toMatchObject({
      ok: true,
      state: 'declined',
    })
    expect(
      decideAsk({
        actorRole: 'admin',
        actorId: 'a1',
        approve: true,
        priceDifferenceMinor: 1,
        currency: 'USD',
      }).ok,
    ).toBe(false)
  })
})

describe('changing the billing period (BPR-001 to BPR-003)', () => {
  const base = {
    actorRole: 'owner' as const,
    actorId: 'u1',
    actorIsBillingContact: true,
    from: 'monthly' as const,
    to: 'annual' as const,
    newAmountMinor: 18900,
    currency: 'USD',
    newPeriodStartsOn: '2026-07-01',
    proration: { creditMinor: 950, chargeMinor: 18900, annualRemainderNote: null },
  }

  it('shows the credit and the charge as two lines, with the plan unchanged', () => {
    const d = decidePeriodSwitch(base)
    expect(d.ok).toBe(true)
    if (!d.ok) return
    expect(d.panel.lines).toEqual([
      { label: 'Credit for unused monthly time', amountMinor: 950, direction: 'credit' },
      { label: 'Annual charge', amountMinor: 18900, direction: 'charge' },
    ])
    expect(d.panel.planUnchangedLine).toMatch(/plan is unchanged/)
    expect(d.panel.recomputesProration).toBe(false)
    expect(d.notifiesBillingContact).toBe(false)
  })

  it('states the annual remainder going the other way and refuses a bad switch', () => {
    const back = decidePeriodSwitch({
      ...base,
      from: 'annual',
      to: 'monthly',
      actorIsBillingContact: false,
    })
    expect(back.ok && back.notifiesBillingContact).toBe(true)
    expect(annualToMonthlyNote({ annualRemainderNote: null })).toMatch(/billing provider/)
    expect(decidePeriodSwitch({ ...base, to: 'monthly', from: 'monthly' }).ok).toBe(false)
    expect(decidePeriodSwitch({ ...base, actorRole: 'member' }).ok).toBe(false)
    expect(decidePeriodSwitch({ ...base, newAmountMinor: 0 }).ok).toBe(false)
  })
})
