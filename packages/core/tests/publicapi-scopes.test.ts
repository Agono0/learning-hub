/**
 * A key's scopes bound what it can do (PAPI-003; D3).
 *
 * Three things are checked here, and each one failed before this change:
 *
 *  1. the scope catalog and the capability catalog are the same vocabulary seen twice, so every
 *     scope names a capability that exists (and every capability a scope grants is in the table);
 *  2. a key principal built from scopes answers `hasCapability` the way a session does, which is
 *     what lets a route gate on `{ capability }` without locking every key out;
 *  3. a money write is refused to a key outright, because a money mark is a step-up action.
 */
import { describe, expect, it } from 'vitest'
import {
  ADMIN_ONLY_RESOURCES,
  SCOPE_CAPABILITIES,
  SCOPE_CATALOG,
  ScopeError,
  allScopes,
  authorizeScopes,
  capabilitiesForScopes,
  expandScopes,
  isWidening,
  scopesGranting,
  validateScopes,
} from '../src/publicapi/scopes'
import { hasCapability } from '../src/auth/principal'
import { ar as scopeAr } from '../src/i18n/catalogs/lanes/api-scopes.ar'
import { en as scopeEn } from '../src/i18n/catalogs/lanes/api-scopes'
import {
  BUILTIN_ROLE_CAPABILITIES,
  CAPABILITIES,
  ROUTE_CAPABILITIES,
  isCapabilityId,
} from '../src/workspace/capabilities'

describe('scope catalog and capability catalog', () => {
  it('gives every scope it sells a row in the capability table', () => {
    for (const info of SCOPE_CATALOG) {
      const mapped = SCOPE_CAPABILITIES[info.scope]
      expect(mapped, `${info.scope} has no capability`).toBeDefined()
      expect(mapped!.length, `${info.scope} maps to nothing`).toBeGreaterThan(0)
    }
  })

  it('names no scope the create sheet cannot offer', () => {
    const sold = new Set(allScopes())
    for (const scope of Object.keys(SCOPE_CAPABILITIES)) {
      expect(sold.has(scope), `${scope} is in the table but not in the catalog`).toBe(true)
    }
  })

  it('maps only onto capabilities that exist in the catalog', () => {
    for (const [scope, capabilities] of Object.entries(SCOPE_CAPABILITIES)) {
      for (const capability of capabilities) {
        expect(isCapabilityId(capability), `${scope} grants unknown ${capability}`).toBe(true)
      }
    }
  })

  it('keeps the ids a route names inside the catalog', () => {
    for (const [name, id] of Object.entries(ROUTE_CAPABILITIES)) {
      expect(isCapabilityId(id), `ROUTE_CAPABILITIES.${name} (${id}) is not a capability`).toBe(
        true,
      )
    }
    // The three names that used to be bare strings at call sites.
    for (const id of ['courses.staff', 'collab.edit', 'study.state']) {
      expect(isCapabilityId(id), `${id} is still an ad-hoc name`).toBe(true)
    }
  })

  it('gives every scope a description key with copy in both locales', () => {
    // The create sheet renders `t(descriptionKey)`. Until this lane existed no catalog held a single
    // `api.scope.*` key, so the sheet showed the key itself. The English copy is the catalog's own
    // sentence, so the two cannot drift; the Arabic only has to be there and be Arabic.
    for (const info of SCOPE_CATALOG) {
      expect(scopeEn[info.descriptionKey], info.scope).toBe(info.description)
      expect((scopeAr[info.descriptionKey] ?? '').trim().length, info.scope).toBeGreaterThan(0)
    }
  })

  it('holds every capability in at least one built-in role', () => {
    const held = new Set(Object.values(BUILTIN_ROLE_CAPABILITIES).flat())
    for (const capability of CAPABILITIES) {
      if (
        [
          'marketplace.moderate',
          'ai:invoke',
          'backup.read',
          'backup.restore',
          'calendar.feeds',
          'embeddings.manage',
          'insights.read',
          'leagues.remote',
          'online.manage',
          'push.manage',
          'settings.read',
          'settings.write',
          'social.leaderboard',
        ].includes(capability.id)
      )
        continue // allowlist-only
      expect(held.has(capability.id), `${capability.id} is held by no role`).toBe(true)
    }
  })
})

describe('a key principal answers capability questions', () => {
  const key = (scopes: string[]) => ({ capabilities: capabilitiesForScopes(scopes) })

  it('refuses a write a page:read key did not ask for', () => {
    expect(hasCapability(key(['page:read']), 'content.read')).toBe(true)
    expect(hasCapability(key(['page:read']), 'content.edit')).toBe(false)
    expect(hasCapability(key(['page:read']), 'content.create')).toBe(false)
  })

  it('allows the write a page:write key asked for, and its read', () => {
    expect(hasCapability(key(['page:write']), 'content.edit')).toBe(true)
    expect(hasCapability(key(['page:write']), 'content.create')).toBe(true)
    expect(hasCapability(key(['page:write']), 'content.read')).toBe(true)
    expect(hasCapability(key(['page:write']), 'content.delete')).toBe(false)
    expect(hasCapability(key(['page:write']), 'members.invite')).toBe(false)
  })

  it('leaves a read-only key a reader of rows, decks, forms and events', () => {
    for (const scope of ['row:read', 'deck:read', 'form:read', 'event:read']) {
      expect(hasCapability(key([scope]), 'content.read'), scope).toBe(true)
      expect(hasCapability(key([scope]), 'content.edit'), scope).toBe(false)
    }
  })

  it('refuses a key the export ability, which no scope grants', () => {
    // `export` is a resource no key may hold at all (ADMIN_ONLY_RESOURCES), so the route that takes
    // content out of the app asks `content.export`, and nothing in the scope table stands for it:
    // this fails the day a scope is mapped to it, or the day the catalog loses the name.
    expect(isCapabilityId('content.export')).toBe(true)
    expect(scopesGranting('content.export')).toEqual([])
    for (const info of SCOPE_CATALOG) {
      expect(hasCapability(key([info.scope]), 'content.export'), info.scope).toBe(false)
    }
  })

  it('carries the automation, billing, usage and exam capabilities its scopes name', () => {
    expect(capabilitiesForScopes(['automation:write'])).toEqual([
      'automation.read',
      'automation.write',
    ])
    expect(capabilitiesForScopes(['billing:read'])).toEqual(['billing.view'])
    expect(capabilitiesForScopes(['usage:read'])).toEqual(['billing.view'])
    expect(capabilitiesForScopes(['exam:write'])).toEqual(['exam.read', 'exam.sit'])
    expect(hasCapability(key(['exam:write']), 'exam.sit')).toBe(true)
  })

  it('keeps each webhook capability explicit and non-implied', () => {
    const names = ['read', 'write', 'secrets', 'deliver'] as const
    const caps = ['webhooks.read', 'webhooks.write', 'webhooks.secrets', 'webhooks.deliver']
    for (let i = 0; i < names.length; i++) {
      const principal = key([`webhooks:${names[i]}`])
      expect(hasCapability(principal, caps[i]!)).toBe(true)
      for (let j = 0; j < caps.length; j++) {
        if (i !== j) expect(hasCapability(principal, caps[j]!)).toBe(false)
      }
    }
    expect(hasCapability(key(['webhooks:write']), 'webhooks.read')).toBe(false)
    expect(hasCapability(key(['webhooks:write']), 'content.delete')).toBe(false)
  })

  it('says which scopes would satisfy a capability it lacks', () => {
    expect(scopesGranting('content.edit')).toEqual([
      'deck:write',
      'form:write',
      'page:write',
      'row:write',
    ])
    expect(scopesGranting('exam.sit')).toEqual(['exam:write'])
    expect(scopesGranting('no.such.capability')).toEqual([])
  })
})

describe('what a key may be granted', () => {
  it('lets a key read billing and usage', () => {
    expect(validateScopes(['billing:read'])).toEqual(['billing:read'])
    expect(validateScopes(['usage:read'])).toEqual(['usage:read'])
  })

  it('refuses a key that could move money', () => {
    for (const scope of ['billing:write']) {
      expect(() => validateScopes([scope])).toThrow(ScopeError)
      try {
        validateScopes([scope])
      } catch (err) {
        expect((err as ScopeError).code).toBe('scope_admin_only')
        expect((err as ScopeError).scope).toBe(scope)
      }
    }
  })

  it('keeps the admin-only resources unholdable and unsold', () => {
    const sold = new Set(allScopes())
    for (const resource of ADMIN_ONLY_RESOURCES) {
      for (const action of ['read', 'write']) {
        expect(sold.has(`${resource}:${action}`), `${resource}:${action} is sold`).toBe(false)
        expect(() => validateScopes([`${resource}:${action}`])).toThrow(ScopeError)
      }
    }
  })

  it('refuses an empty set and an unknown scope', () => {
    expect(() => validateScopes([])).toThrow(ScopeError)
    expect(() => validateScopes(['page:delete'])).toThrow(ScopeError)
  })

  it('still expands a write to its read and still calls that narrowing', () => {
    expect([...expandScopes(['page:write'])].sort()).toEqual(['page:read', 'page:write'])
    expect(isWidening(['page:read'], ['page:read', 'page:write'])).toBe(true)
    expect(isWidening(['page:write'], ['page:read'])).toBe(false)
  })

  it('still refuses a scope the owner role does not allow', () => {
    expect(() => authorizeScopes(['page:read'], ['page:read'], () => true)).not.toThrow()
    expect(() => authorizeScopes(['page:read'], ['page:write'], () => true)).toThrow(ScopeError)
    expect(() => authorizeScopes(['page:read'], ['page:read'], () => false)).toThrow(ScopeError)
  })
})
