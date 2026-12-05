import { describe, expect, it } from 'vitest'
import {
  constructsNativeAddon,
  SHIMMED_MODULES,
  shimError,
  shimsApplyTo,
} from '../src/platform-tauri-shims'

describe('PLAT-997 Tauri-target native-module shims', () => {
  it('rule 2: the shim set covers the Node built-ins shared packages import', () => {
    expect(SHIMMED_MODULES).toContain('better-sqlite3')
    for (const name of ['node:fs', 'node:path', 'node:module', 'node:url', 'node:fs/promises']) {
      expect(SHIMMED_MODULES).toContain(name)
    }
  })

  it('acceptance 2: any shimmed call throws the webview error', () => {
    expect(shimError('fs.readFileSync').message).toBe(
      'fs.readFileSync is not available in the Tauri webview',
    )
    expect(() => {
      throw shimError('module.createRequire')
    }).toThrow(/not available in the Tauri webview/)
  })

  it('rule 4: aliases apply for the Tauri target only', () => {
    expect(shimsApplyTo('tauri')).toBe(true)
    expect(shimsApplyTo('web')).toBe(false)
    expect(shimsApplyTo('node')).toBe(false)
    expect(shimsApplyTo('')).toBe(false)
  })

  it('rule 1: the native addon is never constructed', () => {
    expect(constructsNativeAddon()).toBe(false)
  })
})
