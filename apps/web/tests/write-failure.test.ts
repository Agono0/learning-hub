import { describe, expect, it } from 'vitest'
import {
  WRITE_FAILED_EVENT,
  reportWriteFailure,
  writeFailureNotice,
  type WriteFailedDetail,
  type WriteFailureNotice,
} from '../src/lib/write-failure'

describe('writeFailureNotice', () => {
  it('names what did not save and keeps the recovery wording', () => {
    const notice = writeFailureNotice(new Error('boom'), { what: 'your grade', online: true })
    expect(notice.title).toBe("Couldn't save your grade.")
    expect(notice.description.length).toBeGreaterThan(0)
    expect(notice.tone).toBe('danger')
  })

  it('reports offline as offline, not as a server error', () => {
    const offline = writeFailureNotice(Object.assign(new Error('fetch failed'), { status: 500 }), {
      what: 'this reflection',
      online: false,
    })
    const server = writeFailureNotice(new Error('fetch failed'), {
      what: 'this reflection',
      online: true,
    })
    expect(offline.description).not.toBe(server.description)
    expect(offline.description.toLowerCase()).toContain('reconnect')
  })

  it('carries whether a retry can help', () => {
    const validation = writeFailureNotice(Object.assign(new Error('bad'), { status: 400 }), {
      what: 'this entry',
    })
    const server = writeFailureNotice(Object.assign(new Error('down'), { status: 503 }), {
      what: 'this entry',
    })
    expect(validation.canRetry).toBe(false)
    expect(server.canRetry).toBe(true)
  })
})

describe('reportWriteFailure', () => {
  const dispatch = (fn: () => void) => {
    const seen: CustomEvent[] = []
    const fakeWindow = {
      dispatchEvent: (event: Event) => {
        seen.push(event as CustomEvent)
        return true
      },
    }
    const had = 'window' in globalThis
    const previous = (globalThis as { window?: unknown }).window
    ;(globalThis as { window?: unknown }).window = fakeWindow
    try {
      fn()
    } finally {
      if (had) (globalThis as { window?: unknown }).window = previous
      else delete (globalThis as { window?: unknown }).window
    }
    return seen
  }

  it('announces the failure so the toast host can show it from anywhere', () => {
    const seen = dispatch(() => reportWriteFailure(new Error('boom'), 'your deck'))
    expect(seen).toHaveLength(1)
    expect(seen[0]!.type).toBe(WRITE_FAILED_EVENT)
    const detail = (seen[0] as CustomEvent<WriteFailedDetail>).detail
    expect(detail.notice.title).toBe("Couldn't save your deck.")
    expect(detail.notice.tone).toBe('danger')
  })

  it('returns the same notice it announces, for callers that also render it inline', () => {
    let notice: WriteFailureNotice | undefined
    dispatch(() => {
      notice = reportWriteFailure(new Error('boom'), 'this reflection')
    })
    expect(notice?.title).toBe("Couldn't save this reflection.")
  })

  it('never throws when there is no window (server render, tests)', () => {
    expect(() => reportWriteFailure(new Error('boom'), 'your note')).not.toThrow()
  })
})
