import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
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
