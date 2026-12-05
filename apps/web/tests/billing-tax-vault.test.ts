/**
 * Billing and tax details are vault class (spec 15.16 BCT-002, and the decision that tax and money
 * identity go through the vault before any table): the identifier is sealed with the vault key, the
 * stored bytes carry no plaintext, and a locked vault refuses to write.
 */
import { describe, expect, it } from 'vitest'
import {
  fromVaultPayload,
  toVaultPayload,
  validateTaxDetails,
} from '@learning-hub/core/billing/tax'
import {
  PrivateVaultController,
  VAULT_STORAGE_KEY,
  type StorageLike,
} from '../src/lib/private-vault-controller'

class MemStorage implements StorageLike {
  data = new Map<string, string>()
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

const PASSPHRASE = 'correct horse battery'

function make() {
  const wall = 1_700_000_000_000
  let n = 0
  const storage = new MemStorage()
  const c = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => 0,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
  })
  return { c, storage }
}

const TAX_ID = '123456789'

describe('tax details in the vault', () => {
  it('stores the identifier sealed, so the stored bytes never carry it', async () => {
    const { c, storage } = make()
    await c.create(PASSPHRASE, PASSPHRASE)
    const checked = validateTaxDetails({
      country: 'EG',
      taxId: TAX_ID,
      legalName: 'Nile Studio',
      address: { line1: '12 El Nil St', city: 'Cairo', postalCode: '11511', country: 'EG' },
    })
    if (!checked.ok || !checked.details) throw new Error('expected valid details')

    const saved = await c.save({ title: 'Billing and tax', body: toVaultPayload(checked.details) })
    expect(saved.ok).toBe(true)

    const atRest = storage.getItem(VAULT_STORAGE_KEY) ?? ''
    expect(atRest).toContain('ciphertext')
    expect(atRest).not.toContain(TAX_ID)
    expect(atRest).not.toContain('Cairo')
    expect(atRest).not.toContain('Nile Studio')
  })

  it('reads the details back through the vault, and only for its own item kind', async () => {
    const { c } = make()
    await c.create(PASSPHRASE, PASSPHRASE)
    const checked = validateTaxDetails({
      country: 'EG',
      taxId: TAX_ID,
      legalName: 'Nile Studio',
      address: { line1: '12 El Nil St', city: 'Cairo', postalCode: '11511', country: 'EG' },
    })
    if (!checked.ok || !checked.details) throw new Error('expected valid details')
    await c.save({ title: 'Billing and tax', body: toVaultPayload(checked.details) })
    await c.save({ title: 'A note', body: 'something else' })

    const items = await c.list()
    const tax = items.map((item) => fromVaultPayload(item.body)).filter((d) => d !== null)
    expect(tax).toHaveLength(1)
    expect(tax[0]?.taxId).toBe(TAX_ID)
  })

  it('refuses to write while the vault is locked', async () => {
    const { c } = make()
    await c.create(PASSPHRASE, PASSPHRASE)
    c.lock('manual')
    const saved = await c.save({ title: 'Billing and tax', body: '{"kind":"billing-tax"}' })
    expect(saved).toEqual({ ok: false, error: 'locked' })
  })
})
