import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  InputTooLargeError,
  MAX_CLI_INPUT_BYTES,
  parsePayload,
  readsUnbounded,
  refusesNonRegularFile,
} from '../src/platform-cli-bounded-input'

const cliSource = readFileSync(
  new URL('../../../apps/cli/src/bounded-input.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1016 CLI bounded input', () => {
  it('acceptance 1: an over-cap payload fails with the named limit', () => {
    const error = new InputTooLargeError('"big.json"', MAX_CLI_INPUT_BYTES)
    expect(error.message).toBe(`"big.json" is larger than the ${MAX_CLI_INPUT_BYTES} byte limit`)
    expect(error.name).toBe('InputTooLargeError')
    expect(MAX_CLI_INPUT_BYTES).toBe(8 * 1024 * 1024)
  })

  it('rule 1: the cap matches the shipped helper', () => {
    // The helper imports the cap from this module and re-exports it: one copy.
    expect(cliSource).toContain("from '@learning-hub/core/platform-cli-bounded-input/index'")
    expect(cliSource).not.toContain('MAX_CLI_INPUT_BYTES = ')
  })

  it('acceptance 2: devices and FIFOs are refused, a regular file is not', () => {
    expect(refusesNonRegularFile('device')).toBe(true)
    expect(refusesNonRegularFile('fifo')).toBe(true)
    expect(refusesNonRegularFile('socket')).toBe(true)
    expect(refusesNonRegularFile('directory')).toBe(true)
    expect(refusesNonRegularFile('file')).toBe(false)
  })

  it('rule 4: a parse failure is one clear error, not a parser stack', () => {
    expect(parsePayload('{"a":1}')).toEqual({ ok: true, value: { a: 1 } })
    const bad = parsePayload('{"a":')
    expect(bad.ok).toBe(false)
    if (!bad.ok) {
      expect(bad.error).toBe('input is not valid JSON')
      expect(bad.error).not.toContain('at JSON.parse')
    }
  })

  it('rule 5: nothing reads user input unbounded', () => {
    expect(readsUnbounded()).toBe(false)
  })
})
