import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { installHint } from '@learning-hub/core/shell/install-shell'

/**
 * The rule for whether an unanswered hint is shown lives in the core shell
 * module. These tests stand in front of it so they can prove the offer follows
 * the module's decision instead of restating it: with the real rule in place,
 * and with the rule answering the opposite way to what a copy would.
 */
const shell = vi.hoisted(() => ({
  override: null as null | { show: boolean; permanentDismiss: true },
  calls: [] as { dismissed: boolean; alreadyInstalled: boolean }[],
}))

vi.mock('@learning-hub/core/shell/install-shell', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/core/shell/install-shell')>()
  return {
    ...actual,
    installHint: (req: { dismissed: boolean; alreadyInstalled: boolean }) => {
      shell.calls.push(req)
      return shell.override ?? actual.installHint(req)
    },
  }
})
import {
  INSTALL_OFFER_KEY,
  decideInstallOffer,
  hasAnswered,
  isInstalledWindow,
  rememberAnswer,
  usableStore,
  type InstallStore,
} from '../src/lib/install-affordance'

/** A stand-in for localStorage that can be told to behave like private mode. */
function memoryStore(
  initial: Record<string, string> = {},
  behaviour: { throwsOnWrite?: boolean; throwsOnRead?: boolean } = {},
): InstallStore {
  const data = { ...initial }
  return {
    getItem: (key) => {
      if (behaviour.throwsOnRead) throw new Error('SecurityError')
      return key in data ? data[key] : null
    },
    setItem: (key, value) => {
      if (behaviour.throwsOnWrite) throw new Error('QuotaExceededError')
      data[key] = value
    },
    removeItem: (key) => {
      delete data[key]
    },
  }
}

describe('install affordance', () => {
  beforeEach(() => {
    shell.override = null
    shell.calls = []
  })

  it('offers once: a fresh device sees it, an answered one does not', () => {
    const store = memoryStore()
    expect(decideInstallOffer({ canPrompt: true, installed: false, store })).toEqual({ show: true })
    rememberAnswer(store)
    expect(hasAnswered(store)).toBe(true)
    expect(decideInstallOffer({ canPrompt: true, installed: false, store })).toEqual({
      show: false,
      reason: 'answered',
    })
  })

  it('asks the core rule, with the store answer and the installed signal', () => {
    const store = memoryStore()
    decideInstallOffer({ canPrompt: true, installed: false, store })
    rememberAnswer(store)
    decideInstallOffer({ canPrompt: true, installed: false, store })
    decideInstallOffer({ canPrompt: true, installed: true, store })
    expect(shell.calls).toEqual([
      { dismissed: false, alreadyInstalled: false },
      { dismissed: true, alreadyInstalled: false },
      { dismissed: true, alreadyInstalled: true },
    ])
  })

  it('follows the core rule rather than restating it, both ways', () => {
    const answered = memoryStore()
    rememberAnswer(answered)
    // The real rule says no here; a copy of the rule would also say no.
    expect(installHint({ dismissed: true, alreadyInstalled: false }).show).toBe(false)
    expect(decideInstallOffer({ canPrompt: true, installed: false, store: answered })).toEqual({
      show: false,
      reason: 'answered',
    })

    // Now the module says yes to a device that has already answered. The offer
    // follows the module, which is only true if there is one rule and not two.
    shell.override = { show: true, permanentDismiss: true }
    expect(decideInstallOffer({ canPrompt: true, installed: false, store: answered })).toEqual({
      show: true,
    })

    // And the other way: a fresh device the module declines is not offered.
    shell.override = { show: false, permanentDismiss: true }
    expect(decideInstallOffer({ canPrompt: true, installed: false, store: memoryStore() })).toEqual(
      {
        show: false,
        reason: 'answered',
      },
    )
  })

  it('says nothing when the browser has not offered an install', () => {
    expect(
      decideInstallOffer({ canPrompt: false, installed: false, store: memoryStore() }),
    ).toEqual({
      show: false,
      reason: 'no-prompt',
    })
  })

  it('never offers install inside an installed window', () => {
    expect(decideInstallOffer({ canPrompt: true, installed: true, store: memoryStore() })).toEqual({
      show: false,
      reason: 'installed',
    })
  })

  it('does not nag where storage cannot remember the answer', () => {
    const privateMode = memoryStore({}, { throwsOnWrite: true })
    expect(usableStore(privateMode)).toBeNull()
    expect(decideInstallOffer({ canPrompt: true, installed: false, store: privateMode })).toEqual({
      show: false,
      reason: 'storage-unavailable',
    })
    expect(decideInstallOffer({ canPrompt: true, installed: false, store: null })).toEqual({
      show: false,
      reason: 'storage-unavailable',
    })
  })

  it('writes nothing and throws nothing when storage is missing', () => {
    expect(() => rememberAnswer(null)).not.toThrow()
  })

  it('treats an unreadable store as already answered rather than showing twice', () => {
    expect(hasAnswered(memoryStore({}, { throwsOnRead: true }))).toBe(true)
  })

  it('leaves no probe behind in the store', () => {
    const store = memoryStore()
    usableStore(store)
    expect(store.getItem(`${INSTALL_OFFER_KEY}.probe`)).toBeNull()
    expect(store.getItem(INSTALL_OFFER_KEY)).toBeNull()
  })

  it('reads both installed signals, the display mode and the iOS flag', () => {
    expect(isInstalledWindow({ displayModeStandalone: true })).toBe(true)
    expect(isInstalledWindow({ displayModeStandalone: false, navigatorStandalone: true })).toBe(
      true,
    )
    expect(isInstalledWindow({ displayModeStandalone: false })).toBe(false)
    expect(
      isInstalledWindow({ displayModeStandalone: false, navigatorStandalone: undefined }),
    ).toBe(false)
  })

  it('resolves its copy through the real translator, in both locales', () => {
    const en = createTranslator('en')
    const ar = createTranslator('ar')
    expect(en.t('install.action')).toBe('Add to home screen')
    expect(ar.t('install.action')).toBe('أضف إلى الشاشة الرئيسية')
    expect(ar.t('install.title')).toBe('احتفظ بـ Learning HUB على هذا الهاتف')
    expect(ar.t('install.dismiss')).toBe('ليس الآن')
    // An unknown key falls through as itself; these four must not.
    for (const key of ['install.title', 'install.body', 'install.action', 'install.dismiss']) {
      expect(ar.t(key)).not.toBe(key)
      expect(en.t(key)).not.toBe(key)
    }
  })
})
