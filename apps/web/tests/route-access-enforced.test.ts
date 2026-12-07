/**
 * The `access` declaration is read at request time (#2817).
 *
 * Before this, twenty-odd handler modules exported `access` and nothing in the application read it:
 * the suite asserted the values, so a reader could believe a capability was required when only a
 * principal was. Two things are checked here: the wrapper refuses a caller that lacks the declared
 * capability before the handler runs, and every module that declares access actually passes it to
 * the wrapper, so the declaration cannot quietly go back to being decoration.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ requirePrincipal: vi.fn() }))

vi.mock('@/lib/auth', async (orig) => ({ ...(await orig<object>()), requirePrincipal: auth.requirePrincipal }))

import { ApiError, withRoute } from '@/lib/api'
import { withAccess } from '@/server/route-access'

const ok = () => Response.json({ ok: true })

describe('withAccess', () => {
  it('refuses a caller without the declared capability, before the handler runs', async () => {
    auth.requirePrincipal.mockImplementation(() => {
      throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
    })
    const ran = vi.fn()
    const route = withAccess(
      { visibility: 'workspace', capability: 'courses.staff' },
      withRoute(async () => {
        ran()
        return ok()
      }),
    )
    await expect(route(new Request('http://x/api/curriculum/banks'), {})).rejects.toThrow('Not allowed')
    expect(ran).not.toHaveBeenCalled()
    expect(auth.requirePrincipal).toHaveBeenCalledWith(expect.anything(), {
      capability: 'courses.staff',
    })
  })

  it('lets the handler run when the capability is held', async () => {
    auth.requirePrincipal.mockReset()
    auth.requirePrincipal.mockReturnValue({ isOwner: true })
    const route = withAccess(
      { visibility: 'workspace', capability: 'courses.staff' },
      withRoute(async () => ok()),
    )
    const res = await route(new Request('http://x/api/curriculum/banks'), {})
    expect(res.status).toBe(200)
  })

  it('resolves a per-method declaration: a read needs read, a write needs the default', async () => {
    auth.requirePrincipal.mockReset()
    const route = withAccess(
      { visibility: 'workspace', capability: { default: 'courses.staff', GET: 'content.read' } },
      withRoute(async () => ok()),
    )
    await route(new Request('http://x/api/courses/teaching'), {})
    expect(auth.requirePrincipal).toHaveBeenLastCalledWith(expect.anything(), {
      capability: 'content.read',
    })
    await route(new Request('http://x/api/courses/teaching', { method: 'POST', body: '{}' }), {})
    expect(auth.requirePrincipal).toHaveBeenLastCalledWith(expect.anything(), {
      capability: 'courses.staff',
    })
  })

  it('leaves a declaration with no capability alone, and asks for no capability', async () => {
    auth.requirePrincipal.mockReset()
    const route = withAccess({ visibility: 'workspace' }, withRoute(async () => ok()))
    const res = await route(new Request('http://x/api/x'), {})
    expect(res.status).toBe(200)
    expect(auth.requirePrincipal).not.toHaveBeenCalled()
  })
})

describe('every declared access is enforced', () => {
  it('has no handler module that declares access without wrapping its handlers', () => {
    // Absolute, because the suite runs from `apps/web` under its own config and from the repo root
    // under the root one; a relative path only worked in the second.
    const handlers = fileURLToPath(new URL('../src/server/handlers', import.meta.url))
    const files = execFileSync('grep', ['-rl', 'export const access', handlers], {
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
      .filter(Boolean)
    expect(files.length).toBeGreaterThan(20)
    // A module that only re-exports another module's handler (`export { DELETE } from ...`) declares
    // access for its own path but has no body to wrap; the module that owns the body is the one
    // checked. Only files that create handlers with `withRoute` are judged.
    const unwrapped = files
      .filter((file) => readFileSync(file, 'utf8').includes('= withRoute('))
      .filter((file) => !readFileSync(file, 'utf8').includes('withAccess(access'))
    expect(unwrapped, `declares access but never reads it: ${unwrapped.join(', ')}`).toEqual([])
  })
})
