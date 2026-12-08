/**
 * Shared pieces for the "an alias change adds no read" tests (#3963).
 *
 * The social and guild panels read through `@/lib/transport`, which each test file mocks at the
 * module with `vi.hoisted`; this module supplies the refusal those mocks resolve to and the settle
 * that lets a rejected read land before the count is compared. Nothing here touches the network, a
 * timer or a query cache.
 *
 * The count is always read as a delta - the reads after the alias change minus the reads before it -
 * rather than as a total. A panel decides for itself how many reads one load is (the presence panel
 * makes two), and a test that pinned a total would be asserting that number instead of the thing
 * under test.
 */
import { act } from '@testing-library/react'
import { vi } from 'vitest'

export interface CountedTransport {
  get: ReturnType<typeof vi.fn>
  send: ReturnType<typeof vi.fn>
}

const REFUSAL = 'panel-fetch-count: no transport in this test'

/** Reset both counters and make every read and write refuse, so a panel renders its own error state. */
export function primeRefusal(transport: CountedTransport): void {
  transport.get.mockReset()
  transport.send.mockReset()
  transport.get.mockImplementation(() => Promise.reject(new Error(REFUSAL)))
  transport.send.mockImplementation(() => Promise.reject(new Error(REFUSAL)))
}

/** Reads made so far. A delta between two of these is what the tests assert on. */
export function reads(transport: CountedTransport): number {
  return transport.get.mock.calls.length
}

/** Let the reads already in flight settle, so a count taken now is not a count taken mid-load. */
export async function settle(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}
