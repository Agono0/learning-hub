/**
 * Where a workspace's design policy lives, as a port (MKT-501).
 *
 * The policy has no column yet: neither `workspaces` nor `user_settings` carries one, and the
 * workspace-admin page that would edit it is owed with it. So this port is the seam, and it is
 * honest about the gap rather than papering over it: with nothing behind it, a read answers the
 * default policy and says it is not stored, and a write answers that there is nowhere to put it.
 * When the column and the page arrive, one implementation goes here and nothing in the route moves.
 *
 * Tests put a store behind it, which is how the refusal branches - a locked member theme, a locked
 * surface override, a contrast minimum the design misses, an exception that has run out - are
 * reachable today.
 */
import {
  DEFAULT_POLICY,
  type DesignPolicy,
  type PolicyException,
} from '@learning-hub/core/design-systems/policy'

/** What a store holds: the policy itself and the per member, per design exceptions. */
export interface StoredDesignPolicy {
  policy: DesignPolicy
  exceptions: PolicyException[]
}

/** The policy the app decides against when nothing is stored. */
export const UNSTORED_DESIGN_POLICY: StoredDesignPolicy = {
  policy: DEFAULT_POLICY,
  exceptions: [],
}

export interface DesignPolicyStore {
  read(): StoredDesignPolicy
  write(next: StoredDesignPolicy): void
}

let active: DesignPolicyStore | null = null

/** The active store, or null when the app has nowhere to keep a policy. */
export function getDesignPolicyStore(): DesignPolicyStore | null {
  return active
}

/** Seam for tests, and for the implementation the column will bring. */
export function setDesignPolicyStore(store: DesignPolicyStore | null): void {
  active = store
}
