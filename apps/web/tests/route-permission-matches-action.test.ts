/**
 * LH-AUTH ratchet: a member-facing write must ask for more than a read.
 *
 * The class behind three holes fixed together: a route that admits a member (`allowMember: true`)
 * and then calls `pageScope(req)` with no need, so the seat it checks is `content.read`, while the
 * action it performs is a grant, an invite, or a write to someone else's data. Decide and guests were
 * both like that: a viewer could approve an access request and invite a guest at edit.
 *
 * Rule 1: every POST, PUT, PATCH or DELETE handler in a route that takes `allowMember` and calls
 * `pageScope(req)` bare must be in PERSONAL below, with the reason a read seat is enough.
 * Rule 2: no route may check a seat in `principal.workspaceId` for a resource named by an id in the
 * path (the raids bug: the seat was the caller's own, not the resource's).
 *
 * A new route that trips a rule fails here. Add it to PERSONAL only when the write is the caller's own
 * data or a request any reader may make, and say why.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../src/server/handlers')

const PERSONAL: Record<string, string> = {
  'graph/filters/route.ts POST': "saves the caller's own filter",
  'graph/filters/[id]/route.ts DELETE': 'repo refuses unless owner_id is the caller',
  'graph/presets/route.ts POST': "saves the caller's own preset",
  'graph/presets/[id]/route.ts PATCH': 'repo refuses unless owner_id is the caller',
  'graph/presets/[id]/route.ts DELETE': 'repo refuses unless owner_id is the caller',
  'graph/presets/[id]/scope/route.ts PATCH': 'repo refuses unless owner_id is the caller',
  'graph/presets/[id]/copy/route.ts POST': 'copies a preset the caller may already read',
  'graph/presets/[id]/default/route.ts POST': "the caller's own default",
  'pages/[id]/access-requests/route.ts POST': 'any reader may ask for more access',
  'pages/[id]/seen/route.ts POST': "the caller's own read marker",
  'pages/[id]/changes/route.ts POST': "dismisses the caller's own banner",
  'reviews/approvals/route.ts POST': 'checks page access and the rule for the reviewer',
  'comments/inbox/read/route.ts POST': "the caller's own inbox",
  'bookmarks/route.ts POST': "the caller's own bookmarks",
  'bookmarks/groups/route.ts POST': "the caller's own bookmarks",
  'bookmarks/groups/[id]/route.ts DELETE': "the caller's own bookmarks",
  'bookmarks/[id]/route.ts PATCH': "the caller's own bookmarks",
  'bookmarks/[id]/route.ts DELETE': "the caller's own bookmarks",
  'bookmarks/[id]/route.ts PUT': "the caller's own bookmarks",
  'home/layout/route.ts PUT': "the caller's own home",
  'home/note/route.ts PUT': "the caller's own home",
  'home/note/route.ts DELETE': "the caller's own home",
  'home/note/route.ts POST': "the caller's own home",
}

function routeFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...routeFiles(full))
    else if (name === 'route.ts') out.push(full)
  }
  return out
}

const WRITE = /export const (POST|PUT|PATCH|DELETE) = withRoute\(([\s\S]*?)\n\}\)/g

describe('member-facing routes ask for a permission that matches the action', () => {
  const files = routeFiles(ROOT)

  it('every bare pageScope in a member write is accounted for', () => {
    const found: string[] = []
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
      if (!src.includes('allowMember: true')) continue
      const rel = file.slice(ROOT.length + 1)
      for (const m of src.matchAll(WRITE)) {
        if (m[2]!.includes('allowMember: true') && /pageScope\(req\)/.test(m[2]!))
          found.push(`${rel} ${m[1]}`)
      }
    }
    const unexplained = found.filter((k) => !(k in PERSONAL))
    expect(unexplained).toEqual([])
    const stale = Object.keys(PERSONAL).filter((k) => !found.includes(k))
    expect(stale).toEqual([])
  })

  it("no route checks a seat in the caller's own workspace for a resource named in the path", () => {
    const offenders = files
      .filter((f) => f.includes('[')) // a resource named in the path; collection routes have none
      .filter((f) =>
        /requireWorkspaceMember\(\s*principal\s*,\s*principal\.workspaceId/.test(
          readFileSync(f, 'utf8'),
        ),
      )
      .map((f) => f.slice(ROOT.length + 1))
    expect(offenders).toEqual([])
  })
})
