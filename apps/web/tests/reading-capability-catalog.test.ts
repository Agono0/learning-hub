/**
 * `reading.read` is a real catalog capability, and the grant mirrors the reader family instead of
 * inventing a policy.
 *
 * The route test next door proves the page-bytes route asks for the capability, and the refusal
 * test proves a principal without it is refused. This one covers the other half, which is the half
 * that keeps the fix from being a lockout: the capability exists, the roles that hold the sibling
 * read capability hold this one too, and a role that does not hold it is refused.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  BUILTIN_ROLES,
  BUILTIN_ROLE_CAPABILITIES,
  ROUTE_CAPABILITIES,
  isCapabilityId,
  resolveRoleCapabilities,
} from '@learning-hub/core/workspace/capabilities'
import { hasCapability } from '@learning-hub/core/auth/index'

const ROLE = 'reading.read'

const SOURCE = readFileSync(
  new URL('../src/server/handlers/reading/page/route.ts', import.meta.url),
  'utf8',
)

describe('reading.read in the workspace capability catalog', () => {
  it('is a catalog capability and the id the page-bytes route names', () => {
    expect(isCapabilityId(ROLE)).toBe(true)
    expect(ROUTE_CAPABILITIES.readingPage).toBe(ROLE)
    // The call site and the catalog entry cannot drift apart without this failing.
    expect(SOURCE).toContain(`capability: '${ROUTE_CAPABILITIES.readingPage}'`)
  })

  it('is held by exactly the roles that hold the sibling read capability', () => {
    for (const role of BUILTIN_ROLES) {
      const held = BUILTIN_ROLE_CAPABILITIES[role]
      expect(held.includes(ROLE), `${role} and content.read disagree about ${ROLE}`).toBe(
        held.includes('content.read'),
      )
    }
  })

  it('passes a principal whose role holds it and refuses one whose role does not', () => {
    const viewer = { capabilities: resolveRoleCapabilities({ baseRole: 'viewer' }) }
    expect(hasCapability(viewer, ROLE)).toBe(true)

    // A custom role narrowed to nothing is the principal that has to be refused.
    const narrowed = {
      capabilities: resolveRoleCapabilities({ baseRole: 'viewer', capabilities: [] }),
    }
    expect(hasCapability(narrowed, ROLE)).toBe(false)
  })
})
