/**
 * A vault that cannot reach the server says which of the three things happened (ENC-433).
 *
 * `errorCopy` and its three sentences shipped in core and no screen called them: the history client
 * answered null for every failure and the controller answered a boolean, so a person who was offline
 * and a person the server refused saw the same screen. The wiring landed in #8450; this renders the
 * screen itself - the studio unlocked through its own form, the note opened through its own list -
 * with the history route failing, and asserts the sentence that belongs to each case.
 *
 * Without the wiring these two tests fail on the missing notice, which is the point: a test that
 * passes with the classification removed proves nothing.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { en as studioLane } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { en as vaultLane } from '@learning-hub/core/i18n/catalogs/lanes/vault-items'
import { en as offlineLane } from '@learning-hub/core/i18n/catalogs/lanes/a16-private-vault-offline'
import { PrivateVaultController, type StorageLike } from '../../src/lib/private-vault-controller'
import { PrivateVaultStudio } from '../../src/components/PrivateVaultStudio'

const PW = 'a long passphrase'

class MemStorage implements StorageLike {
  data = new Map<string, string>()
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
  removeItem(key: string) {
    this.data.delete(key)
  }
}

/** One note in a vault on this device, written by the controller the app itself uses. */
async function seedVault(): Promise<MemStorage> {
  const storage = new MemStorage()
  let wall = 1_700_000_000_000
  let n = 0
  const ctl = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => 0,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
  })
  expect(await ctl.create(PW, PW)).toMatchObject({ ok: true })
  wall += 60_000
  expect((await ctl.save({ title: 'weekly groceries', body: 'body 0' })).ok).toBe(true)
  return storage
}

function seedBrowser(storage: MemStorage) {
  for (const [key, value] of storage.data) window.localStorage.setItem(key, value)
}

async function openTheNote() {
  render(<PrivateVaultStudio />)
  const field = await screen.findByLabelText(studioLane['secrets.field.passphrase'])
  fireEvent.change(field, { target: { value: PW } })
  fireEvent.submit(field.closest('form') as HTMLFormElement)
  fireEvent.click(await screen.findByTestId('pv-item'))
  await screen.findByTestId('pv-title')
}

beforeEach(async () => {
  cleanup()
  window.localStorage.clear()
  await ensureCatalog('en')
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  vi.unstubAllGlobals()
})

describe('a vault that cannot reach the server', () => {
  it('says there is no connection, and that the changes are safe on this device', async () => {
    seedBrowser(await seedVault())
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )
    await openTheNote()
    const notice = await screen.findByTestId('pv-history-outage')
    expect(notice.textContent).toBe(offlineLane['secrets.error.network'])
    // The device copy is still what is on screen, and it still says so.
    expect(screen.getByText(vaultLane['vaultitems.history.localOnly'])).toBeTruthy()
  })

  it('says the service is not responding when the server answers with a 5xx', async () => {
    seedBrowser(await seedVault())
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{}', { status: 503 }))),
    )
    await openTheNote()
    const notice = await screen.findByTestId('pv-history-outage')
    expect(notice.textContent).toBe(offlineLane['secrets.error.service'])
  })
})
