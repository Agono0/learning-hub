/**
 * Local diagnostics log (spec 22/01 REL-108).
 */
import { describe, expect, it } from 'vitest'
import { LOG_CAP, LogFieldError, createLog } from '../src/lib/log'

const fixed = () => new Date('2026-11-30T04:00:00.000Z')

describe('createLog', () => {
  it('a release build logs at warn and above only', () => {
    const log = createLog({ now: fixed })
    expect(log.debug('a', 'k')).toBeNull()
    expect(log.info('a', 'k')).toBeNull()
    expect(log.warn('w', 'k')?.level).toBe('warn')
    expect(log.error('e', 'k')?.level).toBe('error')
    expect(log.size()).toBe(2)
  })

  it('the hidden diagnostics action can lower the level to debug', () => {
    const log = createLog()
    log.setLevel('debug')
    expect(log.debug('d', 'k')).not.toBeNull()
  })

  it('the 501st entry drops the oldest', () => {
    const log = createLog()
    for (let i = 0; i <= LOG_CAP; i++) log.warn(`c${i}`, 'k')
    expect(log.size()).toBe(LOG_CAP)
    expect(log.entries()[0]?.code).toBe('c1')
    expect(log.entries().at(-1)?.code).toBe(`c${LOG_CAP}`)
  })

  it('a credential in a field is masked', () => {
    const log = createLog()
    const e = log.warn('w', 'k', { host: 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.e30.secret' })
    expect(JSON.stringify(e)).not.toContain('eyJhbGci')
    expect(e?.fields.host).toContain('[REDACTED_TOKEN]')
  })

  it('rejects free text content fields and non scalar values', () => {
    const log = createLog()
    expect(() => log.warn('w', 'k', { text: 'card front' })).toThrow(LogFieldError)
    expect(() => log.warn('w', 'k', { Body: 'x' })).toThrow(LogFieldError)
    expect(() => log.warn('w', 'k', { n: { a: 1 } })).toThrow(LogFieldError)
    expect(() => log.warn('w', 'k', { n: Number.NaN })).toThrow(LogFieldError)
  })

  it('refuses more than three fields, even for a level that would not be stored', () => {
    const log = createLog()
    expect(() => log.debug('d', 'k', { a: 1, b: 2, c: 3, d: 4 })).toThrow(LogFieldError)
  })

  it('a crash entry has the error name and no stack', () => {
    const log = createLog()
    const e = log.crash(new TypeError('boom at secret/path.ts'))
    expect(e?.fields).toEqual({ name: 'TypeError' })
    expect(JSON.stringify(e)).not.toContain('boom')
    expect(log.crash('string thrown')?.fields).toEqual({ name: 'UnknownError' })
  })

  it('clear is immediate and entries come back as copies', () => {
    const log = createLog()
    log.warn('w', 'k', { n: 1 })
    const copy = log.entries()
    copy[0]!.fields.n = 99
    expect(log.entries()[0]?.fields.n).toBe(1)
    log.clear()
    expect(log.size()).toBe(0)
  })

  it('long strings are cut to 120 characters', () => {
    const log = createLog()
    expect(String(log.warn('w', 'k', { s: 'x'.repeat(500) })?.fields.s).length).toBe(120)
  })
})
