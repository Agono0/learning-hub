/**
 * The prerequisite graph is the install's own content, so a workspace member cannot change it (#8296).
 *
 * The table is `source_concept` → `target_concept` with no workspace and no course, and the per-course
 * graph has its own tables, so this one belongs to the install. What was wrong was the door:
 * `content.edit` said the caller could change content somewhere, and a member of one workspace could
 * rewrite an edge every other workspace's remedial verdict reads.
 */
import { describe, expect, it } from 'vitest'
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError } from '../src/lib/api'
import { requireInstallContentWrite } from '../src/server/handlers/curriculum/graph/_install-content'

const principal = (over: Partial<Principal>): Principal => ({
  actorId: 'actor-1',
  workspaceId: null,
  capabilities: ['content.edit', 'content.delete', 'content.read'],
  isOwner: true,
  via: 'session',
  ...over,
})

describe('requireInstallContentWrite', () => {
  it('admits the owner, pinned to a workspace or not', () => {
    expect(() => requireInstallContentWrite(principal({ workspaceId: null }))).not.toThrow()
    expect(() => requireInstallContentWrite(principal({ workspaceId: 'ws-atlas' }))).not.toThrow()
  })

  it('admits the owner arriving with a key', () => {
    expect(() =>
      requireInstallContentWrite(principal({ via: 'api_key', workspaceId: 'ws-atlas' })),
    ).not.toThrow()
  })

  it('refuses a member holding content.edit, and says why', () => {
    const member = principal({ isOwner: false, workspaceId: 'ws-atlas' })
    let thrown: unknown
    try {
      requireInstallContentWrite(member)
    } catch (err) {
      thrown = err
    }
    expect(thrown).toBeInstanceOf(ApiError)
    expect((thrown as ApiError).status).toBe(403)
    expect((thrown as ApiError).code).toBe('install_content_owner_only')
  })

  it('refuses a member with no workspace pin too', () => {
    expect(() =>
      requireInstallContentWrite(principal({ isOwner: false, workspaceId: null })),
    ).toThrow(ApiError)
  })
})
