/**
 * The secrets health check makes no network call (ENC-1228 rule 3). The check runs where the secrets
 * are, so its own source must not name a way out: this reads the module and looks for one.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SOURCE = readFileSync(join(__dirname, '../../../packages/core/src/vault/health.ts'), 'utf8')

describe('no way out', () => {
  it('names no request function', () => {
    for (const word of [
      'fetch(',
      'XMLHttpRequest',
      'axios',
      'sendBeacon',
      'WebSocket',
      'EventSource',
    ]) {
      expect(SOURCE.includes(word)).toBe(false)
    }
  })

  it('names no address', () => {
    expect(SOURCE.includes('http://')).toBe(false)
    expect(SOURCE.includes('https://')).toBe(false)
  })

  it('imports nothing', () => {
    expect(SOURCE.includes('import ')).toBe(false)
  })
})
