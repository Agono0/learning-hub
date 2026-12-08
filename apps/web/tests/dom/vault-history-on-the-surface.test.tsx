/**
 * The vault history is reachable from the vault screen, and both of its limits are explained there.
 *
 * The panel, the rules and the sentences all shipped, and nothing rendered the panel: it was
 * imported only by a render-preview entry and by its own unit test, so a person could not open the
 * history of a note they were looking at. This renders the screen itself - `PrivateVaultStudio`,
 * unlocked through its own form, with the note opened through its own list - and asserts the two
 * refusals a person can actually hit:
 *
 * 1. Pinning an eleventh version when ten are pinned (`vaultitems.history.pinLimit`).
 * 2. A stored `vault.history.limit` outside the range the rules allow, which keeps the count in
 *    force and says what the range is (`vaultitems.history.limitRange`).
 *
 * The vault is seeded the way the app stores it - the controller writes its own JSON into storage,
 * and the test copies that storage into the browser's - so nothing here reaches into the component.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { en as vaultLane } from '@learning-hub/core/i18n/catalogs/lanes/vault-items'
import { en as studioLane } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import {
  MAX_VERSIONS_PER_ITEM,
  MIN_VERSIONS_PER_ITEM,
  PINNED_VERSIONS_LIMIT,
} from '@learning-hub/core/private-vault/versions'
import { PrivateVaultController, type StorageLike } from '../../src/lib/private-vault-controller'
import { PrivateVaultStudio } from '../../src/components/PrivateVaultStudio'

const PW = 'a long passphrase'

/** The controller's own storage contract, in memory. */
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

/**
 * A vault on this device with one note saved often enough to have history, and ten of its kept
 * revisions pinned, so the next pin is the one the rules refuse.
 */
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
  let id: string | undefined
  for (let i = 0; i <= PINNED_VERSIONS_LIMIT + 1; i += 1) {
    wall += 60_000
    const saved = await ctl.save({ id, title: 'weekly groceries', body: `body ${i}` })
    expect(saved.ok).toBe(true)
    if (saved.ok) id = saved.item.id
  }
  const itemId = id as string
  // `versions()` is newest first and the version in force leads it; that one is not a revision and
  // cannot be pinned, so the pins go on the kept revisions below it.
  for (const record of ctl.versions(itemId).slice(1, PINNED_VERSIONS_LIMIT + 1))
    expect(ctl.pinVersion(itemId, record.version, true)).toBe(true)
  return storage
}

/** The vault the app would find on a device that had one. */
function seedBrowser(storage: MemStorage) {
  for (const [key, value] of storage.data) window.localStorage.setItem(key, value)
}

/** Unlock through the screen's own form, then open the one note it holds. */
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
})

describe('the history on the vault screen', () => {
  it('shows the versions of the note a person opened', async () => {
    seedBrowser(await seedVault())
    await openTheNote()
    // The list is the panel's, in the shell: one row per version, numbered from the newest.
    // One row per version: the ten revisions kept plus the one in force.
    expect((await screen.findAllByText(/^v\d+$/)).length).toBe(PINNED_VERSIONS_LIMIT + 2)
    expect(screen.getByText(`Keeping the last ${MAX_VERSIONS_PER_ITEM} versions`)).toBeTruthy()
  })

  it('explains a pin the pin limit refused, at the list it refused', async () => {
    seedBrowser(await seedVault())
    await openTheNote()
    // Ten of the kept revisions are pinned, so the only control left is the one revision still
    // unpinned. The version in force is not a revision and is offered no control at all.
    const pins = await screen.findAllByTestId('vault-history-pin')
    expect(screen.queryByText(/You can pin up to/)).toBeNull()
    // The list is newest first, so the last control is the oldest revision.
    fireEvent.click(pins[pins.length - 1])
    expect(
      screen.getByText(`You can pin up to ${PINNED_VERSIONS_LIMIT} versions`),
    ).toBeTruthy()
  })

  it('states the range when the stored count is outside it, and keeps the count in force', async () => {
    window.localStorage.setItem('vault.history.limit', JSON.stringify(500))
    seedBrowser(await seedVault())
    await openTheNote()
    expect(screen.getByText(`Keeping the last ${MAX_VERSIONS_PER_ITEM} versions`)).toBeTruthy()
    expect(
      screen.getByText(
        `Choose between ${MIN_VERSIONS_PER_ITEM} and ${MAX_VERSIONS_PER_ITEM} versions`,
      ),
    ).toBeTruthy()
  })

  it('offers restore, because the device holds the key the revision was sealed with', async () => {
    seedBrowser(await seedVault())
    await openTheNote()
    // The rows arrive after the panel's first frame; the controls come with them.
    await screen.findAllByText(/^v\d+$/)
    expect(screen.getAllByText(vaultLane['vaultitems.history.restoreAction']).length).toBeGreaterThan(
      0,
    )
  })
})
