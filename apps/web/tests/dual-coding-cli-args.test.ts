import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dualcodingCommand } from '../../cli/src/commands/dualcoding'

describe('dualcoding CLI flag values', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    process.exitCode = 0
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = 0
  })

  it('refuses a flag as another flag value instead of running with the default', () => {
    dualcodingCommand(['evaluate', '--text', 'photosynthesis', '--verbal', '--json'])

    expect(process.exitCode).toBe(1)
    expect(console.error).toHaveBeenCalledWith(
      'Invalid --verbal: expected a probability between 0 and 1.',
    )
    expect(console.log).not.toHaveBeenCalled()
  })

  it('refuses a trailing flag with no value', () => {
    dualcodingCommand(['evaluate', '--text', 'photosynthesis', '--visual'])

    expect(process.exitCode).toBe(1)
    expect(console.error).toHaveBeenCalledWith(
      'Invalid --visual: expected a probability between 0 and 1.',
    )
  })

  it('refuses a card flag with no value', () => {
    dualcodingCommand(['analyze', '--card', '--json'])

    expect(process.exitCode).toBe(1)
    expect(console.error).toHaveBeenCalledWith(
      'Invalid --card: expected a positive integer card ID.',
    )
  })

  it('still honours a real value next to the flags', () => {
    dualcodingCommand([
      'evaluate',
      '--text',
      'photosynthesis',
      '--verbal',
      '0.5',
      '--visual',
      '0.8',
      '--json',
    ])

    expect(process.exitCode).toBe(0)
    const printed = (console.log as unknown as { mock: { calls: string[][] } }).mock.calls[0]![0]!
    const payload = JSON.parse(printed)
    expect(payload.ok).toBe(true)
    expect(payload.analysis.verbalRetention).toBeCloseTo(0.5, 5)
  })

  it('runs the default scan when the first argument is a flag', () => {
    dualcodingCommand(['--text', 'photosynthesis', '--json'])

    expect(process.exitCode).toBe(0)
    const printed = (console.log as unknown as { mock: { calls: string[][] } }).mock.calls[0]![0]!
    const payload = JSON.parse(printed)
    expect(payload.ok).toBe(true)
    expect(payload.analysis.compositeRetention).toBeGreaterThan(0)
    expect(payload.analysis.isDualCoded).toBe(false)
  })
})
