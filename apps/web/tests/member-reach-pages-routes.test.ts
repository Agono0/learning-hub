/**
 * Which page sub-routes a member session may reach (Main's ruling): the ones that read or contribute
 * inside a page the member already passes `pageScope` for. Routes that change who can see or do
 * something, a page's identity or its lifecycle stay owner-only. This pins the split by source, so a
 * route cannot move between the two lists without this test changing.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const DIR = resolve(__dirname, '../src/server/handlers/pages/[id]')
const src = (r: string) => readFileSync(resolve(DIR, r, 'route.ts'), 'utf8')

// member reach: pageScope (the seat and page check) decides, so these must say so.
const MEMBER_REACH = ['mentions', 'mentions/scan', 'link-annotations', 'graph']
// owner-only: a bare requirePrincipal, no allowMember.
const OWNER_ONLY = ['grants', 'permissions', 'slug', 'restore']

describe('member reach on page sub-routes', () => {
  it.each(MEMBER_REACH)('%s admits a member and leaves the decision to pageScope', (r) => {
    const s = src(r)
    // LH-AUTH: the call may carry the capability the route needs (`content.edit`, ...).
    expect(s).toMatch(/pageScope\(req(?:, '[^']+')?\)/)
    expect(s).not.toMatch(/requirePrincipal\(req\)\s*$/m)
    expect(s).toMatch(/requirePrincipal\(req, \{ allowMember: true \}\)/)
  })
  it.each(OWNER_ONLY)('%s stays owner-only', (r) => {
    expect(src(r)).not.toMatch(/allowMember/)
  })
})
