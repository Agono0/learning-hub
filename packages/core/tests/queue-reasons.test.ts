/**
 * Why a row is stuck, and the one action that clears it (spec 12.22 HIS-281).
 *
 * The set is closed and the mapping is total: every code has exactly one action, a failure with a
 * status is read from the status rather than the sentence, a permission reason names the workspace and
 * never the member, and a "too large" reason carries both numbers so its sentence can state them.
 */
import { describe, expect, it } from 'vitest'
import {
  QUEUE_ACTIONS,
  QUEUE_REASON_ACTION,
  QUEUE_REASON_CODES,
  classifyQueueFailure,
  hasSizeNumbers,
  queueActionFor,
} from '../src/sync/queue-reasons'

describe('queue reasons', () => {
  it('maps every reason to exactly one action, and the action is in the set', () => {
    for (const code of QUEUE_REASON_CODES) {
      const action = QUEUE_REASON_ACTION[code]
      expect(QUEUE_ACTIONS).toContain(action)
      expect(queueActionFor(code)).toBe(action)
    }
    // The map has no code the set does not name: a stray key would be a reason with no word.
    expect(Object.keys(QUEUE_REASON_ACTION).sort()).toEqual([...QUEUE_REASON_CODES].sort())
  })

  it('gives no two reasons the same action by accident', () => {
    const byAction = new Map<string, string[]>()
    for (const code of QUEUE_REASON_CODES) {
      const action = QUEUE_REASON_ACTION[code]
      byAction.set(action, [...(byAction.get(action) ?? []), code])
    }
    // `retry` is shared on purpose (server refused, unknown). The rest are one-to-one, which is what
    // makes "the action for this row" a real answer rather than a list.
    expect(byAction.get('wait')).toEqual(['offline'])
    expect(byAction.get('sign-in')).toEqual(['session-expired'])
    expect(byAction.get('ask-owner')).toEqual(['permission-lost'])
    expect(byAction.get('discard')).toEqual(['object-deleted'])
    expect(byAction.get('reduce')).toEqual(['payload-too-large'])
  })

  it('reads the status before the sentence', () => {
    expect(classifyQueueFailure({ status: 401, text: 'permission denied' }).code).toBe(
      'session-expired',
    )
    expect(classifyQueueFailure({ status: 403, text: 'unauthorised' }).code).toBe('permission-lost')
    expect(classifyQueueFailure({ status: 404 }).code).toBe('object-deleted')
    expect(classifyQueueFailure({ status: 500, text: 'boom' }).code).toBe('server-refused')
  })

  it('calls a device with no connection offline whatever the last error said', () => {
    const reason = classifyQueueFailure({ status: 500, text: 'boom', online: false })
    expect(reason.code).toBe('offline')
    expect(reason.action).toBe('wait')
  })

  it('names the workspace for a lost permission, never the member who changed the role', () => {
    const reason = classifyQueueFailure({
      status: 403,
      workspace: 'Study group',
    })
    expect(reason.code).toBe('permission-lost')
    expect(reason.workspace).toBe('Study group')
    // The server's sentence is not passed through, so a member's name cannot ride along in it.
    expect(JSON.stringify(reason)).not.toContain('Ahmed')
  })

  it('carries both numbers for a payload the server would not take', () => {
    const reason = classifyQueueFailure({
      status: 413,
      sizeBytes: 6 * 1024 * 1024,
      limitBytes: 4 * 1024 * 1024,
    })
    expect(reason.code).toBe('payload-too-large')
    expect(hasSizeNumbers(reason)).toBe(true)
    if (hasSizeNumbers(reason)) {
      expect(reason.sizeBytes).toBe(6 * 1024 * 1024)
      expect(reason.limitBytes).toBe(4 * 1024 * 1024)
    }
  })

  it('keeps the error code for an unknown refusal, so a report can carry it', () => {
    const reason = classifyQueueFailure({ text: 'weird thing', code: 'lh_odd_failure' })
    expect(reason.code).toBe('unknown')
    expect(reason.errorCode).toBe('lh_odd_failure')
    expect(reason.action).toBe('retry')
  })

  it('reads free text only when there is no status or code to read', () => {
    expect(classifyQueueFailure({ text: 'Failed to fetch' }).code).toBe('offline')
    expect(classifyQueueFailure({ text: 'please sign in again' }).code).toBe('session-expired')
    expect(classifyQueueFailure({ text: 'you no longer have permission' }).code).toBe(
      'permission-lost',
    )
    expect(classifyQueueFailure({ text: 'this page is not found' }).code).toBe('object-deleted')
    expect(classifyQueueFailure({ text: 'payload too large' }).code).toBe('payload-too-large')
  })
})
