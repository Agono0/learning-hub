/**
 * The add-group control at the cap (disabled-with-reason sweep): inert, focusable, and its reason
 * stays announced through aria-describedby.
 */
import { describe, expect, it } from 'vitest'
import { GROUPS_CAP_REASON_ID, addGroupControl } from '../src/components/graph/Groups'

describe('add group control', () => {
  it('is inert and points at the cap reason once the cap is reached', () => {
    expect(addGroupControl(true)).toEqual({
      'aria-disabled': true,
      'aria-describedby': GROUPS_CAP_REASON_ID,
    })
  })

  it('is live with no description below the cap', () => {
    expect(addGroupControl(false)).toEqual({
      'aria-disabled': false,
      'aria-describedby': undefined,
    })
  })
})
