/**
 * The plan-change screen has its words in both languages (PLC-001 to PLC-003, spec 15.36).
 *
 * `PlanRequestsSection` is the first surface to paint these keys, and the rule module returns
 * refusals as `Message`s rather than sentences, so a key with no catalog entry reaches a member as
 * `billing.planreq.state.open`. This pins every key the section names, in English and in Arabic, and
 * renders the refusals the rule module actually returns.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, ensureCatalog } from '@learning-hub/core/i18n/index'
import { askForPlanChange } from '@learning-hub/core/billing/plan-change-request'

const KEYS = [
  'billing.planreq.title',
  'billing.planreq.note',
  'billing.planreq.empty',
  'billing.planreq.state.open',
  'billing.planreq.state.approved',
  'billing.planreq.state.declined',
  'billing.planreq.state.expired',
  'billing.planreq.state.moot',
  'billing.planreq.limit',
  'billing.planreq.plan',
  'billing.planreq.reason',
  'billing.planreq.ask',
  'billing.planreq.promise',
  'billing.planreq.asked',
  'billing.planreq.expires',
  'billing.planreq.decide.note',
  'billing.planreq.decide.hint',
  'billing.planreq.approve',
  'billing.planreq.decline',
  'billing.planreq.price.missing',
  'billing.planreq.price.difference',
  'billing.planreq.error.workspace',
] as const

describe('the plan-change screen copy', () => {
  it('resolves every key in English', () => {
    const t = createTranslator('en').t
    for (const key of KEYS) {
      expect(t(key), key).not.toBe(key)
    }
  })

  it('resolves every key in Arabic, translated rather than falling back', async () => {
    await ensureCatalog('ar')
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    for (const key of KEYS) {
      expect(ar(key), key).not.toBe(key)
      expect(ar(key), key).not.toBe(en(key))
    }
  })

  it('renders the refusals the rule module returns, not the key', () => {
    const t = createTranslator('en').t
    const refused = askForPlanChange({
      actorRole: 'member',
      actorId: 'm1',
      limitId: '',
      reason: '',
      targetPlan: 'paid',
      priceDifferenceMinor: 0,
      currency: 'USD',
      hasBillingContact: false,
      openAskForSameLimit: false,
    })
    if (refused.ok) throw new Error('expected a refusal')
    expect(t(refused.reason.key)).not.toBe(refused.reason.key)
    expect(t(refused.reason.key).length).toBeGreaterThan(3)
  })
})
