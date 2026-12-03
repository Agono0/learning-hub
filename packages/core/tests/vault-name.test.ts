/**
 * One rule for what a vault is called (spec 27): the workspace's name, or nothing.
 */
import { describe, expect, it } from 'vitest'
import { resolveVaultName, vaultNameOrNull } from '../src/private-vault/vault-name'

const list = [
  { id: 'ws-1', name: 'Household' },
  { id: 'ws-2', name: '   ' },
]

describe('resolveVaultName', () => {
  it('names a vault by its workspace', () => {
    expect(resolveVaultName(list, 'ws-1')).toBe('Household')
  })

  it('returns null rather than inventing a name', () => {
    expect(resolveVaultName(list, 'ws-missing')).toBeNull()
    expect(resolveVaultName(list, null)).toBeNull()
    expect(resolveVaultName(list, undefined)).toBeNull()
    expect(resolveVaultName([], 'ws-1')).toBeNull()
  })

  it('treats a blank workspace name as no name', () => {
    expect(resolveVaultName(list, 'ws-2')).toBeNull()
  })
})

describe('vaultNameOrNull', () => {
  it('keeps a recorded name and drops a blank one', () => {
    expect(vaultNameOrNull('Household')).toBe('Household')
    expect(vaultNameOrNull('  ')).toBeNull()
    expect(vaultNameOrNull(null)).toBeNull()
  })
})
