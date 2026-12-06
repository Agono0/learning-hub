/**
 * The admin console asks for its workspace once (found in the render harness: `/api/workspaces`
 * was fetched twice on a single load of /settings/admin).
 *
 * This is a structural assertion, and it is labelled as one: it reads the console's own modules and
 * requires that exactly one of them calls `/api/workspaces`. It catches the regression that
 * actually happened - a second panel adding its own query with its own key, which react-query
 * cannot dedupe - without needing a document, a transport mock or a running server. The behavioural
 * count (one request, seven endpoints, once each on a load) is measured by the render harness; this
 * is what keeps it from drifting back to two when nobody is looking.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const CONSOLE_MODULES = [
  'src/lib/console-workspace.ts',
  'src/components/AdminConsolePanel.tsx',
  'src/components/SecurityPolicyPanel.tsx',
  'src/components/AdminRuntimePanel.tsx',
]

const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

describe('the admin console and its workspace list', () => {
  it('calls /api/workspaces from exactly one module', () => {
    const callers = CONSOLE_MODULES.filter((path) => read(path).includes("'/api/workspaces'"))
    expect(callers).toEqual(['src/lib/console-workspace.ts'])
  })

  it('has every console panel take the shared hook rather than its own query key', () => {
    for (const path of [
      'src/components/AdminConsolePanel.tsx',
      'src/components/SecurityPolicyPanel.tsx',
    ]) {
      const source = read(path)
      expect(source).toContain("from '@/lib/console-workspace'")
      expect(source).toContain('useConsoleWorkspace()')
    }
  })

  it('keeps one query key for that fact', () => {
    const source = read('src/lib/console-workspace.ts')
    expect(source).toContain(
      "export const WORKSPACES_KEY = ['admin-console', 'workspaces'] as const",
    )
    // The second key that caused the double read is gone from the policy panel.
    expect(read('src/components/SecurityPolicyPanel.tsx')).not.toContain("'security', 'workspace'")
  })
})
