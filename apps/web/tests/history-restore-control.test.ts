/**
 * The restore control's disabled state (the disabled-with-reason sweep): it is aria-disabled so the
 * reason stays announced, and the reason line is only referenced when it is on screen.
 */
import { describe, expect, it } from 'vitest'
import { RESTORE_OFF_REASON_ID, restoreControl } from '../src/components/history/VersionList'

describe('restore control', () => {
  it('is inert and points at the reason when the page is locked or read-only', () => {
    expect(restoreControl(true, false)).toEqual({
      'aria-disabled': true,
      'aria-describedby': RESTORE_OFF_REASON_ID,
    })
  })

  it('is inert with no description while a restore is in flight', () => {
    expect(restoreControl(false, true)).toEqual({
      'aria-disabled': true,
      'aria-describedby': undefined,
    })
  })

  it('is live when nothing blocks it', () => {
    expect(restoreControl(false, false)).toEqual({
      'aria-disabled': false,
      'aria-describedby': undefined,
    })
  })
})
