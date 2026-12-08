/**
 * The nav's destination table, and the two ways a row matches (#6794).
 *
 * A row is a whole href or a prefix of one. The exact row wins over any prefix, a prefix covers the
 * screens under it that have no row of their own, and a destination with neither is offered to
 * every seat - which is what keeps the personal settings screens out of the admin gate.
 */
import { describe, expect, it } from 'vitest'
import {
  BUILTIN_ROLE_CAPABILITIES,
  capabilityForDestination,
  destinationVisible,
} from '../src/workspace/capabilities'

describe('capabilityForDestination', () => {
  it('resolves a whole href from its own row', () => {
    expect(capabilityForDestination('/workspace-roles')).toBe('settings.roles')
  })

  it('falls back to the longest matching prefix', () => {
    expect(capabilityForDestination('/workspace-members/invite')).toBe('members.read')
    expect(capabilityForDestination('/admin/members/7')).toBe('audit.read')
    expect(capabilityForDestination('/billing/invoices/2026')).toBe('billing.view')
  })

  it('keeps the exact row when a prefix would also match', () => {
    // `/workspace-members` has its own row and `/workspace-` is a prefix of it.
    expect(capabilityForDestination('/workspace-members')).toBe('members.read')
    expect(capabilityForDestination('/workspace-roles')).toBe('settings.roles')
  })

  it('leaves a destination with no row and no prefix ungated', () => {
    expect(capabilityForDestination('/review')).toBeNull()
    expect(capabilityForDestination('/decks')).toBeNull()
    // The personal settings screens are the reason `/settings` is not a prefix row: a member uses
    // them, and the sweep in #6794 has `/settings/account` answering an editor seat 200.
    expect(capabilityForDestination('/settings/account')).toBeNull()
    expect(capabilityForDestination('/settings/shortcuts')).toBeNull()
  })

  it('ignores a query string and a fragment', () => {
    expect(capabilityForDestination('/billing?tab=invoices')).toBe('billing.view')
    expect(capabilityForDestination('/admin#top')).toBe('audit.read')
  })
})

describe('destinationVisible', () => {
  const editor = BUILTIN_ROLE_CAPABILITIES.editor
  const owner = BUILTIN_ROLE_CAPABILITIES.owner

  it('hides the admin areas from an editor seat', () => {
    for (const href of [
      '/admin/members',
      '/workspace-members',
      '/workspace-roles',
      '/settings/vault-erasure',
      '/settings/security',
      '/billing',
      '/audit',
      '/operator',
    ])
      expect(destinationVisible(editor, href)).toBe(false)
  })

  it('keeps the study surfaces and the personal settings for that seat', () => {
    for (const href of [
      '/review',
      '/decks',
      '/planner',
      '/settings/account',
      '/settings/shortcuts',
    ])
      expect(destinationVisible(editor, href)).toBe(true)
  })

  it('keeps every one of them for the owner', () => {
    for (const href of [
      '/admin/members',
      '/workspace-members',
      '/settings/vault-erasure',
      '/billing',
    ])
      expect(destinationVisible(owner, href)).toBe(true)
  })

  it('is not a yes when the seat powers are unknown', () => {
    expect(destinationVisible(null, '/admin/members')).toBe(false)
    expect(destinationVisible(null, '/review')).toBe(true)
  })
})
