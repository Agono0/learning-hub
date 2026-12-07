import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The audit screen reads the log as a chosen member and the server decides what that member may
 * see. A failed members request must not turn into an empty viewer, and the export and integrity
 * controls must not appear before the server has said the viewer may read everything.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(WEB, 'src/components/WorkspaceAuditStudio.tsx'), 'utf8')

describe('workspace audit viewer gate', () => {
  it('keeps a separate failure state for the members request and clears the viewer on failure', () => {
    expect(src).toContain('const [membersFailed, setMembersFailed] = useState(false)')
    expect(src).toMatch(/setViewerId\(''\)\s*\n\s*setMembersFailed\(true\)/)
  })

  it('does not load or export rows until a viewer is resolved', () => {
    expect(src).toContain('if (!workspaceId || !viewerId) return')
    expect(src).toContain('canReadAll === null || !viewerId ? null')
  })

  it('does not start with permission to read everything', () => {
    expect(src).toContain('useState<boolean | null>(null)')
    expect(src).not.toContain('useState(true)')
    expect(src).toContain('canReadAll === true && workspaceId && viewerId')
  })
})
