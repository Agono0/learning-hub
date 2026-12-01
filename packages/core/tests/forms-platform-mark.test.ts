/**
 * The platform mark on a public form (PMK-001/PMK-002, spec 14.115).
 *
 * The plan gate is the whole feature: free pages carry the credit, a paid plan
 * may hide it, and the free screen tells the truth instead of showing a switch
 * that does nothing. The mark also has to stay off every artifact that leaves
 * the page, and the owner's branding has to be refused when it imitates ours.
 */
import { describe, expect, it } from 'vitest'
import {
  PLATFORM_MARK_FEATURE,
  PLATFORM_MARK_NAME,
  PLATFORM_MARK_SURFACES,
  brandingImitationRefusal,
  markAllowedOn,
  platformMarkState,
} from '../src/forms'
import { resolveEntitlements } from '../src/plans/resolve'
import { createTranslator } from '../src/i18n'

const NOW = '2026-12-01T00:00:00.000Z'

describe('the plan gate (PMK-001)', () => {
  it('shows the mark on the free plan and says the plan cannot hide it', () => {
    const state = platformMarkState({ planId: 'free', now: NOW })
    expect(state).toEqual({ show: true, canHide: false })
  })

  it('ignores a stale hide flag on free rather than honouring it quietly', () => {
    // A workspace that downgraded keeps its old setting. The page and the
    // settings must agree, so the flag cannot win where the plan does not.
    expect(platformMarkState({ planId: 'free', hideMark: true, now: NOW }).show).toBe(true)
  })

  it('lets a paid plan remove it, and a paid plan that has not is still showing it', () => {
    expect(platformMarkState({ planId: 'paid', now: NOW })).toEqual({ show: true, canHide: true })
    expect(platformMarkState({ planId: 'paid', hideMark: true, now: NOW })).toEqual({
      show: false,
      canHide: true,
    })
  })

  it('resolves an unknown plan as free, which is the closed default', () => {
    expect(platformMarkState({ planId: 'enterprise-plus', now: NOW }).canHide).toBe(false)
  })

  it('reads a resolved set, so a grant can reach it like any other feature', () => {
    const granted = resolveEntitlements({
      planId: 'free',
      now: NOW,
      grants: [
        {
          key: PLATFORM_MARK_FEATURE,
          value: true,
          reason: 'launch partner',
          author: 'support',
          expiresAt: '2027-01-01T00:00:00.000Z',
        },
      ],
    })
    expect(platformMarkState({ entitlements: granted, hideMark: true })).toEqual({
      show: false,
      canHide: true,
    })
    // An expired grant stops applying, so the mark comes back.
    const expired = resolveEntitlements({
      planId: 'free',
      now: NOW,
      grants: [
        {
          key: PLATFORM_MARK_FEATURE,
          value: true,
          reason: 'launch partner',
          author: 'support',
          expiresAt: '2026-11-01T00:00:00.000Z',
        },
      ],
    })
    expect(platformMarkState({ entitlements: expired }).canHide).toBe(false)
  })
})

describe('where the credit may appear (rules 4 and 5)', () => {
  it('is the page and nothing else', () => {
    expect(PLATFORM_MARK_SURFACES.filter(markAllowedOn)).toEqual(['page'])
    for (const surface of ['export', 'email', 'receipt', 'qr', 'print'] as const) {
      expect(markAllowedOn(surface)).toBe(false)
    }
  })
})

describe('the wording and the owner branding (PMK-002)', () => {
  it('credits in both locales and never claims to operate the form', () => {
    for (const locale of ['en', 'ar']) {
      const t = createTranslator(locale)
      for (const key of ['l7.forms.mark.title', 'l7.forms.mark.free', 'l7.forms.mark.wording']) {
        expect(t.t(key)).not.toBe(key)
      }
    }
    // Attribution, not operation: the credit names the product, and the free
    // line explains the plan rather than the platform running the form.
    expect(PLATFORM_MARK_NAME).toBe('Learning HUB')
    expect(createTranslator('en').t('l7.forms.mark.free')).toMatch(/made with/i)
  })

  it('refuses branding that imitates our name or our mark', () => {
    expect(brandingImitationRefusal({ text: 'Learning HUB support' })).toBe('branding_name_ours')
    expect(brandingImitationRefusal({ text: 'learninghub forms' })).toBe('branding_name_ours')
    expect(brandingImitationRefusal({ usesOurMark: true })).toBe('branding_mark_ours')
  })

  it('leaves the owner their own branding', () => {
    expect(brandingImitationRefusal({ text: 'Al Noor Academy' })).toBeNull()
    expect(brandingImitationRefusal({})).toBeNull()
  })
})
