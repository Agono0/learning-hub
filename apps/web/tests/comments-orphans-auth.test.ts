/**
 * The orphan routes refuse an unsettled caller before they read a body (LH-AUTH).
 *
 * The sweep that caught this sends an anonymous POST and expects a refusal. A 400 means the body was
 * parsed first, which answers a question about authentication with a question about shape, so this
 * asserts the refusal and that the body was never touched.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/auth', async () => {
  const { ApiError } = await import('../src/lib/api')
  return {
    requirePrincipal: () => {
      throw new ApiError(401, 'Authentication required', undefined, 'unauthenticated')
    },
    requireWorkspaceMember: () => {
      throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
    },
  }
})

describe('orphan routes and an unsettled caller', () => {
  it('refuses an anonymous POST before parsing the body', async () => {
    const { POST } = await import('../src/server/handlers/comments/orphans/route')
    const res = await POST(
      new Request('http://localhost/api/comments/orphans', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nonsense: true }),
      }),
    )
    expect(res.status).toBe(401)
    const body = (await res.json()) as { error?: string; code?: string }
    // Not 400: a 400 here would mean the body was parsed before the caller was settled.
    expect(body.code ?? body.error).toBeTruthy()
  })

  it('refuses an anonymous GET the same way', async () => {
    const { GET } = await import('../src/server/handlers/comments/orphans/route')
    const res = await GET(
      new Request('http://localhost/api/comments/orphans?workspaceId=01M8WZQNZ470KKFH5PTB79P5T1'),
    )
    expect(res.status).toBe(401)
  })

  it('refuses the candidates route before it reads its query', async () => {
    const { GET } = await import('../src/server/handlers/comments/orphans/candidates/route')
    const res = await GET(
      new Request('http://localhost/api/comments/orphans/candidates?workspaceId=bad'),
    )
    expect(res.status).toBe(401)
  })
})
