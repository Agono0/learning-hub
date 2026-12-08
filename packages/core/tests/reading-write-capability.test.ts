/**
 * `reading.write` was declared and assigned to no role, which is a broken catalog rather than a
 * boundary: a capability nobody holds is a capability that does not exist, and every route that
 * asked for it refused the members who use it. It now sits with the role that writes content, and
 * not with the two that only read.
 *
 * The second half is the one that keeps it fixed: an id left in `UNDECIDED_ROLE_CAPABILITIES` is
 * excluded from the admin row as well, so the row can be granted and still leave the seat without it.
 */
import { describe, expect, it } from 'vitest'
import {
  BUILTIN_ROLE_CAPABILITIES,
  UNDECIDED_ROLE_CAPABILITIES,
} from '../src/workspace/capabilities'

describe('reading.write', () => {
  it('is held by the editor, admin and owner, and by neither role that only reads', () => {
    expect(BUILTIN_ROLE_CAPABILITIES.editor).toContain('reading.write')
    expect(BUILTIN_ROLE_CAPABILITIES.admin).toContain('reading.write')
    expect(BUILTIN_ROLE_CAPABILITIES.owner).toContain('reading.write')
    expect(BUILTIN_ROLE_CAPABILITIES.commenter).not.toContain('reading.write')
    expect(BUILTIN_ROLE_CAPABILITIES.viewer).not.toContain('reading.write')
  })

  it('is not left undecided, which is what kept it out of every role', () => {
    expect(UNDECIDED_ROLE_CAPABILITIES).not.toContain('reading.write')
  })
})
