import { describe, expect, it } from 'vitest'
import {
  consoleRow,
  outboxConsoleItem,
  parkedReason,
  type ConsoleOutboxShape,
} from '@learning-hub/core/capture/queue-console'
import { QUEUE_POISON_ATTEMPTS } from '@learning-hub/core/capture/queue-durability'

/**
 * CAP-3 (spec 17.07 CST-007): the console's rows are the real outbox, mapped. Kind comes from the
 * path, size from the body, capture time from `queuedAt`, attempts from `tries`, the code from the
 * last send outcome, and a row parked at the poison count says why a retry will not help. The
 * mapping never carries content.
 */
function row(over: Partial<ConsoleOutboxShape> = {}): ConsoleOutboxShape {
  return {
    clientId: 'c1',
    path: '/api/hud/capture',
    body: { text: 'a capture', sourceUrl: '' },
    queuedAt: 1_700_000_000_000,
    tries: 0,
    state: 'waiting',
    ...over,
  }
}

describe('capture queue console: the outbox mapping', () => {
  it('reads kind from the path, size from the body, time and attempts from the row', () => {
    const item = outboxConsoleItem(row({ tries: 2 }))
    expect(item).toMatchObject({
      id: 'c1',
      kind: 'capture',
      byteSize: JSON.stringify({ text: 'a capture', sourceUrl: '' }).length,
      capturedAt: 1_700_000_000_000,
      attempts: 2,
      code: null,
      state: 'pending',
    })
    expect(consoleRow(item).content).toBeNull()
    expect(consoleRow(item).words).toBe('capture.console.noError')
  })

  it('maps the last send outcome to a code the catalog has plain words for', () => {
    expect(outboxConsoleItem(row({ lastReason: 'offline_or_server_error' })).code).toBe('offline')
    expect(outboxConsoleItem(row({ lastReason: 'rejected' })).code).toBe('validation')
    expect(outboxConsoleItem(row({ lastReason: 'something-new' })).code).toBe('unknown')
    expect(outboxConsoleItem(row({ lastReason: null })).code).toBeNull()
    expect(
      consoleRow(outboxConsoleItem(row({ lastReason: 'offline_or_server_error' }))).words,
    ).toBe('capture.console.code.offline')
  })

  it('parks a failed row at the poison count and fails one below it', () => {
    expect(outboxConsoleItem(row({ state: 'sending' })).state).toBe('pending')
    expect(
      outboxConsoleItem(row({ state: 'failed', tries: QUEUE_POISON_ATTEMPTS - 1 })).state,
    ).toBe('failed')
    const parkedItem = outboxConsoleItem(
      row({ state: 'failed', tries: QUEUE_POISON_ATTEMPTS, lastReason: 'offline_or_server_error' }),
    )
    expect(parkedItem.state).toBe('parked')
    expect(parkedReason(parkedItem)).toEqual({
      parked: true,
      reason: 'capture.console.parked.offline',
    })
    expect(parkedReason(outboxConsoleItem(row()))).toEqual({ parked: false, reason: null })
  })
})
