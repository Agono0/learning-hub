/**
 * The workspace a new reading source is written to follows the exam rule: a pin wins, the unpinned
 * install owner acts in the install's own rows and answers `null`, anyone else is refused.
 */
import { describe, expect, it } from 'vitest'
import type { Principal } from '@learning-hub/core/auth/index'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'

const principal = (over: Partial<Principal>): Principal => ({
  actorId: 'actor-1',
  workspaceId: null,
  capabilities: ['*'],
  isOwner: true,
  via: 'session',
  ...over,
})

describe('sourcesWorkspace', () => {
  it('the unpinned owner answers null, the one spelling of no workspace', () => {
    expect(sourcesWorkspace(principal({}))).toBeNull()
  })
  it('a pinned principal writes to its pin, owner or not', () => {
    expect(sourcesWorkspace(principal({ workspaceId: 'ws-1' }))).toBe('ws-1')
    expect(sourcesWorkspace(principal({ workspaceId: 'ws-1', isOwner: false }))).toBe('ws-1')
  })
  it('anyone else is refused with wrong_workspace', () => {
    expect(() => sourcesWorkspace(principal({ isOwner: false }))).toThrow(
      expect.objectContaining({ status: 403, code: 'wrong_workspace' }),
    )
  })
})
