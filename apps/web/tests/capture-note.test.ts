import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CAPTURE_LIMIT_IDS, PRINT_MASK_ATTRIBUTE, canPrintVaultValue, captureLimitKeys, printMaskApplies } from '@learning-hub/core/private-vault/capture-note'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l5-security-vault'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l5-security-vault.ar'

const here = dirname(fileURLToPath(import.meta.url))

describe('capture protection note (ENC-093)', () => {
  it('lists six limits', () => {
    expect(CAPTURE_LIMIT_IDS).toHaveLength(6)
    expect(captureLimitKeys()).toHaveLength(6)
  })

  it('has the same six keys in both languages, in the same order', () => {
    for (const key of captureLimitKeys()) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
    }
  })

  it('promises nothing impossible', () => {
    const words = ['impossible', 'cannot be captured', 'can never be captured', 'fully protected']
    for (const key of ['privatevault.capture.intro', ...captureLimitKeys()]) {
      for (const word of words) expect(en[key].toLowerCase()).not.toContain(word)
    }
  })
})

describe('printing a vault value (ENC-095)', () => {
  it('is never allowed', () => {
    expect(canPrintVaultValue()).toBe(false)
  })

  it('masks while the vault is open, and only then', () => {
    expect(printMaskApplies('unlocked')).toBe(true)
    expect(printMaskApplies('locked')).toBe(false)
    expect(printMaskApplies('none')).toBe(false)
  })

  it('has a print rule for the mask attribute in the stylesheet', () => {
    const css = readFileSync(resolve(here, '../app/globals.css'), 'utf8')
    const printBlocks = css.match(/@media print \{[^}]*\}/g) ?? []
    expect(printBlocks.some((b) => b.includes(PRINT_MASK_ATTRIBUTE))).toBe(true)
  })
})
