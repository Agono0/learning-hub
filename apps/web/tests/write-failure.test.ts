import { describe, expect, it } from 'vitest'
import { writeFailureNotice } from '../src/lib/write-failure'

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
