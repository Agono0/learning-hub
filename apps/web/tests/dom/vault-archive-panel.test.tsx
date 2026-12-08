/**
 * The sealed vault archive panel (spec 27, ENC-036).
 *
 * The panel is the only screen for the sealed export and import, so these tests are about what a
 * person can actually do there: see how many items will leave, be refused a short or mismatched
 * passphrase before anything is sealed, get one sentence for a wrong passphrase, see the count before
 * an import writes, answer the id collision question once, and read the counts in Arabic with the right
 * plural form. The crypto itself is covered in packages/core/tests/vault-sealed-archive.test.ts.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { formatMessage } from '@learning-hub/core/i18n'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/vault-archive-S27.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/vault-archive-S27'
import { sealVaultArchive } from '@learning-hub/core/vault-items/sealed-archive'

const locale = vi.hoisted(() => ({ current: 'en' }))

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => {
    const map = locale.current === 'ar' ? ar : en
    return {
      locale: locale.current,
      dir: locale.current === 'ar' ? 'rtl' : 'ltr',
      t: (key: string, params?: Record<string, string | number>) => {
        const template = map[key]
        if (template === undefined) return key
        return formatMessage(template, params ?? {}, locale.current)
      },
    }
  },
}))

import { VaultArchivePanel } from '../../src/components/VaultArchivePanel'
import type { PrivateVaultController, VaultItem } from '../../src/lib/private-vault-controller'

const FAST = 10_000
const PASS = 'correct horse battery'

/** The sentence the catalog gives for a count, formatted the way the panel's translator does. */
const counted = (n: number, which: 'en' | 'ar' = 'en') =>
  formatMessage((which === 'ar' ? ar : en)['vaultArchive.export.count'], { count: n }, which)

function items(): VaultItem[] {
  return [
    { id: 'item-1', title: 'School portal', body: 'user: ahmed', updatedAt: 1 },
    { id: 'item-2', title: 'Recovery codes', body: 'aaaa-bbbb', updatedAt: 2 },
    { id: 'item-3', title: 'Bank', body: 'card', updatedAt: 3 },
  ]
}

function controller(over: Partial<Record<string, unknown>> = {}) {
  const save = vi.fn(async (input: { id?: string; title: string; body: string }) => ({
    ok: true as const,
    item: { id: input.id ?? 'made', title: input.title, body: input.body, updatedAt: 9 },
  }))
  const ctl = {
    status: () => 'unlocked',
    list: vi.fn(async () => items()),
    save,
    ...over,
  } as unknown as PrivateVaultController
  return { ctl, save }
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

afterEach(() => {
  cleanup()
  locale.current = 'en'
})

describe('the export states what will leave before it seals anything', () => {
  it('counts the items in the vault, with the plural form for three', async () => {
    const { ctl } = controller()
    render(<VaultArchivePanel ctl={ctl} />)
    expect(await screen.findByText(counted(3))).toBeTruthy()
  })

  it('refuses a short passphrase and says how long it must be', async () => {
    const { ctl } = controller()
    render(<VaultArchivePanel ctl={ctl} />)
    await screen.findByText(counted(3))
    type('Passphrase for the file', 'short')
    type('Type it again', 'short')
    fireEvent.click(screen.getByText('Create the file'))
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Use at least 12 characters.',
    )
  })

  it('refuses two different passphrases', async () => {
    const { ctl } = controller()
    render(<VaultArchivePanel ctl={ctl} />)
    await screen.findByText(counted(3))
    type('Passphrase for the file', PASS)
    type('Type it again', `${PASS} x`)
    fireEvent.click(screen.getByText('Create the file'))
    expect((await screen.findByRole('alert')).textContent).toBe('The two passphrases do not match.')
  })

  it('seals the vault and offers the file with the warning that it cannot be taken back', async () => {
    const { ctl } = controller()
    render(<VaultArchivePanel ctl={ctl} />)
    await screen.findByText(counted(3))
    type('Passphrase for the file', PASS)
    type('Type it again', PASS)
    fireEvent.click(screen.getByText('Create the file'))
    expect(
      await screen.findByText('The file is ready. Save it somewhere you control.'),
    ).toBeTruthy()
    expect(screen.getByText('Download the file')).toBeTruthy()
    expect(
      screen.getByText(
        'Anyone who has this file and its passphrase can read every item in it. There is no way to take it back.',
      ),
    ).toBeTruthy()
  })
})

describe('the import shows counts, asks once, and writes through save', () => {
  async function openWith(file: string, ctl: PrivateVaultController) {
    render(<VaultArchivePanel ctl={ctl} />)
    await screen.findByText('Create the file')
    fireEvent.change(screen.getByLabelText('Or paste the text of the file'), {
      target: { value: file },
    })
    type('Passphrase of the file', PASS)
    fireEvent.click(screen.getByText('Open the file'))
  }

  it('gives one sentence for a wrong passphrase', async () => {
    const { ctl } = controller()
    const file = await sealVaultArchive(items(), PASS, { iterations: FAST })
    render(<VaultArchivePanel ctl={ctl} />)
    await screen.findByText(counted(3))
    fireEvent.change(screen.getByLabelText('Or paste the text of the file'), {
      target: { value: file },
    })
    type('Passphrase of the file', 'wrong horse battery')
    fireEvent.click(screen.getByText('Open the file'))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'That passphrase does not open this file, or the file changed after it was made.',
    )
  })

  it('shows the count of new items before it writes any of them', async () => {
    const { ctl, save } = controller({ list: vi.fn(async () => []) })
    const file = await sealVaultArchive(items(), PASS, { iterations: FAST })
    await openWith(file, ctl)
    expect(await screen.findByText('3 items will be added')).toBeTruthy()
    expect(save).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Import' }))
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3))
    expect(save.mock.calls.map((c) => c[0].title)).toEqual([
      'School portal',
      'Recovery codes',
      'Bank',
    ])
  })

  it('asks the collision question once and will not write before it is answered', async () => {
    const { ctl, save } = controller()
    const file = await sealVaultArchive(items(), PASS, { iterations: FAST })
    await openWith(file, ctl)
    expect(await screen.findByText(en['vaultArchive.import.conflict.question'])).toBeTruthy()
    const button = screen.getByRole('button', { name: 'Import' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    expect(save).not.toHaveBeenCalled()

    fireEvent.click(screen.getByLabelText('Replace the existing items'))
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3))
    // replace keeps the archive id; add takes a fresh one.
    expect(save.mock.calls[0][0].id).toBe('item-1')
  })

  it('keep both writes three rows and reports three imported', async () => {
    const { ctl, save } = controller()
    const file = await sealVaultArchive(items(), PASS, { iterations: FAST })
    await openWith(file, ctl)
    await screen.findByText(en['vaultArchive.import.conflict.question'])
    fireEvent.click(screen.getByLabelText('Keep both'))
    fireEvent.click(screen.getByRole('button', { name: 'Import' }))
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3))
    expect(await screen.findByText('3 items imported')).toBeTruthy()
    expect(save.mock.calls.every((c) => c[0].id === undefined)).toBe(true)
  })

  it('cancel writes nothing and says so', async () => {
    const { ctl, save } = controller()
    const file = await sealVaultArchive(items(), PASS, { iterations: FAST })
    await openWith(file, ctl)
    await screen.findByText(en['vaultArchive.import.conflict.question'])
    fireEvent.click(screen.getByLabelText('Cancel'))
    fireEvent.click(screen.getByRole('button', { name: 'Import' }))
    await waitFor(() => expect(screen.getByText('Nothing was imported')).toBeTruthy())
    expect(save).not.toHaveBeenCalled()
  })
})

describe('the Arabic screen uses the right plural form for the count', () => {
  it('uses the two form for two items and the many form for eleven', async () => {
    locale.current = 'ar'
    const two = controller({
      list: vi.fn(async () => items().slice(0, 2)),
    })
    render(<VaultArchivePanel ctl={two.ctl} />)
    expect(await screen.findByText(counted(2, 'ar'))).toBeTruthy()
    cleanup()

    const eleven = controller({
      list: vi.fn(async () =>
        Array.from({ length: 11 }, (_, i) => ({
          id: `i-${i}`,
          title: `عنصر ${i}`,
          body: '',
          updatedAt: i,
        })),
      ),
    })
    render(<VaultArchivePanel ctl={eleven.ctl} />)
    expect(await screen.findByText(counted(11, 'ar'))).toBeTruthy()
  })

  it('keeps the refusal sentence in Arabic', async () => {
    locale.current = 'ar'
    const { ctl } = controller()
    const file = await sealVaultArchive(items(), PASS, { iterations: FAST })
    render(<VaultArchivePanel ctl={ctl} />)
    await screen.findByText(counted(3, 'ar'))
    fireEvent.change(screen.getByLabelText('أو الصق نص الملف'), { target: { value: file } })
    type('عبارة مرور الملف', 'wrong horse battery')
    fireEvent.click(screen.getByText('افتح الملف'))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'عبارة المرور هذه لا تفتح الملف، أو أن الملف تغيّر بعد إنشائه.',
    )
  })
})
