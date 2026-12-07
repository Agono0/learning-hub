/**
 * The policy follows a re-export chain, and refuses to guess when it cannot.
 *
 * Two classes were misreported before this test:
 *
 * - `app/api/courses/[id]` re-exports `handlers/courses/[id]`, which re-exports
 *   `handlers/curriculum/courses/[id]`, where `DELETE` asks for `courses.staff`. The table called it
 *   `none`, which reads as a route with no identity at all - the opposite of a route with a
 *   capability check.
 * - `app/offline` and `app/capture/share-target` are their own handlers. With no
 *   `@/server/handlers` re-export the table called them `refuse`, which reads as a route a key can
 *   reach on identity alone. Nothing in either reads a key.
 *
 * The third case is the rule the generator now keeps: a route whose method body cannot be read has
 * no policy written for it. `refuse` is an answer about a route the file could read, and a route it
 * cannot read is a question.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildKeyRoutePolicy } from '../../../scripts/gen-key-route-policy.mjs'

describe('the generated policy', () => {
  it('follows a re-export chain to the module that names the capability', () => {
    const { routes } = buildKeyRoutePolicy()
    expect(routes['/api/courses/[id]']?.DELETE?.session).toBe('capability:courses.staff')
    expect(routes['/api/courses/[id]']?.DELETE?.key).toBe('capability:courses.staff')
  })

  it('reads a route that is its own handler instead of calling it a refusal', () => {
    const { routes } = buildKeyRoutePolicy()
    expect(routes['/offline']?.GET).toEqual({ key: 'none', session: 'none' })
    expect(routes['/capture/share-target']?.POST).toEqual({ key: 'none', session: 'none' })
  })

  it('reports a route whose method it cannot read instead of writing a policy for it', () => {
    const root = mkdtempSync(join(tmpdir(), 'lh-policy-'))
    const dir = join(root, 'apps/web/app/api/opaque')
    mkdirSync(dir, { recursive: true })
    // The shim exports a method, and neither it nor any module it names defines one.
    writeFileSync(join(dir, 'route.ts'), "export { GET } from '@/server/handlers/nowhere/route'\n")
    const { unreadable } = buildKeyRoutePolicy(root)
    expect(unreadable).toContain('/api/opaque GET')
  })

  it('builds a tree that has no pages handler instead of throwing on it', () => {
    // The page floor is read from `pages/route.ts`, and a fixture tree has no such file. The build
    // used to throw ENOENT there, before it could report anything about the routes it was given, so
    // the one test above could never run.
    const root = mkdtempSync(join(tmpdir(), 'lh-policy-empty-'))
    mkdirSync(join(root, 'apps/web/app'), { recursive: true })
    const built = buildKeyRoutePolicy(root)
    expect(built.routes).toEqual({})
    expect(built.unreadable).toEqual([])
    expect(built.bounds).toEqual({})
  })
})
