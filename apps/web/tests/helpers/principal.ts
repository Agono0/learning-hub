/**
 * Test double for `@/lib/auth` (identity lane). Route tests that exercise social or curriculum
 * handlers call `vi.mock('@/lib/auth', () => authDouble())` at the top of the file and then
 * `signInAs(...)`/`signOut()`. Once the identity lane ships a test sign-in helper, replace this
 * file's body with it; the call sites stay the same.
 */
import { ApiError } from '../../src/lib/api'

export interface TestPrincipal {
  actorId: string
  workspaceId: string
  capabilities: string[]
}

let current: TestPrincipal | null = null

export function signInAs(p: Partial<TestPrincipal> & { actorId: string }): TestPrincipal {
  current = { workspaceId: 'ws-test', capabilities: [], ...p }
  return current
}

export function signOut(): void {
  current = null
}

/** Factory for `vi.mock('@/lib/auth', ...)`: 401 with no principal, else the signed-in one. */
export function authDouble() {
  return {
    requirePrincipal: async (): Promise<TestPrincipal> => {
      if (!current) throw new ApiError(401, 'sign in required')
      return current
    },
  }
}
