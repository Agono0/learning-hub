/**
 * The actor on a member write is the session's, never a body field.
 *
 * `POST /api/admin/members/role` and `POST /api/admin/members/remove` used to require an `actorId`
 * in the body and pass it to `assertMemberClaim`. The only screen that posts to either route,
 * `WorkspacePrincipalsStudio`, sends `workspaceId`, `memberId` and the change - no actor - so every
 * role change and every removal was refused as a malformed body before the handler ran, and the
 * person was told it was a ceiling. Both handlers now take the actor from the principal the way
 * `workspace/principals/suspend` already did.
 *
 * This is a source guard rather than a request test: it fails the moment either handler starts
 * reading the actor from the body again, or stops passing the session's actor to the repo call.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')

const ROUTES: Array<{ name: string; file: string; call: string }> = [
  {
    name: 'admin/members/role',
    file: 'src/server/handlers/admin/members/role/route.ts',
    call: 'changeMemberRole({ ...body, actorId })',
  },
  {
    name: 'admin/members/remove',
    file: 'src/server/handlers/admin/members/remove/route.ts',
    call: 'removeMember({ ...body, actorId })',
  },
]

describe('member writes take the actor from the session', () => {
  for (const route of ROUTES) {
    it(`${route.name} does not accept an actor in the body`, () => {
      const src = read(route.file)
      expect(src).not.toMatch(/actorId:\s*z\.string/)
      expect(src).not.toContain('body.actorId')
    })

    it(`${route.name} reads the actor off the principal`, () => {
      const src = read(route.file)
      expect(src).toContain('const actorId = principal.actorId')
      expect(src).toContain('assertMemberClaim(principal, body.workspaceId, actorId)')
    })

    it(`${route.name} hands that actor to the repo call`, () => {
      const src = read(route.file)
      expect(src).toContain(route.call)
    })
  }
})
