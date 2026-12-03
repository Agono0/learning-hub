/**
 * What the webhook catalog never carries (WNX-001/002, spec 14.114).
 *
 * The test that keeps the boundary honest against future additions: it
 * enumerates the platform catalog and asserts none of it lands on the far side
 * of the line, so a new event that names money, identity or the audit trail
 * fails here instead of leaking to a URL someone can log.
 */
import { describe, expect, it } from 'vitest'
import {
  CATALOG_EVENTS,
  EXCLUDED_EVENT_PREFIXES,
  isExcludedEvent,
} from '../src/automations/triggers'
import {
  subscribableEvents,
  validateSubscription,
  WEBHOOK_SELF_EVENTS,
  WebhookError,
} from '../src/webhooks'
import {
  NEVER_WEBHOOK_PREFIXES,
  WEBHOOK_EVENT_CLASSES,
  WEBHOOK_EXCLUSION_NOTE_KEY,
  assertWebhookCatalogBoundary,
  catalogIsWebhookSafe,
  classifyWebhookEvent,
  webhookCatalog,
} from '../src/webhooks/catalog'
import { createTranslator } from '../src/i18n'

describe('the catalog boundary (WNX-001)', () => {
  it('holds no billing, identity or audit name today', () => {
    // Rule 6: the whole catalog, enumerated, against the excluded prefixes.
    for (const name of subscribableEvents()) {
      expect(isExcludedEvent(name)).toBe(false)
      expect(classifyWebhookEvent(name)).not.toBe('excluded')
    }
    expect(catalogIsWebhookSafe()).toBe(true)
  })

  it('states the same excluded prefixes beside the catalog as the trigger module', () => {
    expect(NEVER_WEBHOOK_PREFIXES).toEqual(EXCLUDED_EVENT_PREFIXES)
    expect(NEVER_WEBHOOK_PREFIXES).toContain('billing.')
    expect(NEVER_WEBHOOK_PREFIXES).toContain('identity.')
    expect(NEVER_WEBHOOK_PREFIXES).toContain('audit.')
  })

  it('refuses the names an integrator would hunt for', () => {
    for (const name of ['billing.invoice.paid', 'identity.member.joined', 'audit.log.entry']) {
      expect(classifyWebhookEvent(name)).toBe('excluded')
      expect(() => validateSubscription([name])).toThrow(WebhookError)
      expect(() => assertWebhookCatalogBoundary([name])).toThrow(WebhookError)
    }
  })

  it('is closed by default: an event nobody classified is not webhook-safe', () => {
    // WNX-002 rule 2: the default on a privacy boundary is closed, so a name
    // that arrives without its class declaration is treated as excluded.
    expect(classifyWebhookEvent('something.brand.new')).toBe('excluded')
  })

  it('offers the catalog as name and class, and never an excluded name', () => {
    const catalog = webhookCatalog()
    expect(catalog.map((e) => e.name).sort()).toEqual([...subscribableEvents()].sort())
    expect(catalog.every((e) => e.class === 'form' || e.class === 'content')).toBe(true)
    expect(catalog.some((e) => isExcludedEvent(e.name))).toBe(false)
  })

  it('declares a class for every event the catalog carries (WNX-002)', () => {
    for (const name of subscribableEvents()) {
      expect(WEBHOOK_EVENT_CLASSES[name]).toBeTruthy()
    }
  })

  it("keeps the webhook system's own events off the webhook catalog", () => {
    expect(WEBHOOK_SELF_EVENTS.length).toBeGreaterThan(0)
    for (const name of WEBHOOK_SELF_EVENTS) {
      expect(CATALOG_EVENTS as readonly string[]).toContain(name)
      expect(subscribableEvents()).not.toContain(name)
      expect(webhookCatalog().some((e) => e.name === name)).toBe(false)
      expect(() => validateSubscription([name])).toThrow(WebhookError)
    }
  })

  it('has the one-line note in both locales, naming the reason and the real channels', () => {
    for (const locale of ['en', 'ar']) {
      const t = createTranslator(locale)
      const note = t.t(WEBHOOK_EXCLUSION_NOTE_KEY)
      expect(note).not.toBe(WEBHOOK_EXCLUSION_NOTE_KEY)
      expect(note.length).toBeGreaterThan(20)
    }
    // The English line carries the reason (a URL is not a named reader) and
    // routes the legitimate jobs to their channels (rule 5).
    const note = createTranslator('en').t(WEBHOOK_EXCLUSION_NOTE_KEY)
    expect(note).toMatch(/billing/i)
    expect(note).toMatch(/audit/i)
  })
})
