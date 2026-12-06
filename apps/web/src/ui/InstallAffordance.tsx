'use client'

/**
 * InstallAffordance — the one gentle offer to keep the app on the phone
 * (PLAT-080 rule 3: at most once per device, never forced).
 *
 * Nothing renders until the browser fires `beforeinstallprompt`, which is the
 * only honest signal that installing is possible here: iOS Safari never fires
 * it, so on iOS this stays silent instead of pointing at a Share menu we cannot
 * see or promise. Answering the offer, either way, is remembered for the
 * device, so it cannot come back.
 */
import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'

import { useStoredSetting } from '../lib/settings-store'
import {
  decideInstallOffer,
  isInstalledWindow,
  rememberAnswer,
  type InstallDecision,
} from '../lib/install-affordance'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--a18-install-affordance'

/** The event Chromium fires when the app can be installed; not in the DOM lib. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function currentStore() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    // Some privacy modes throw on the property itself.
    return null
  }
}

export function InstallAffordance() {
  const { t } = useAppTranslator(useStoredSetting<string>('language.locale'))
  const [decision, setDecision] = useState<InstallDecision>({ show: false, reason: 'no-prompt' })
  const [offer, setOffer] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const installed = isInstalledWindow({
      displayModeStandalone: window.matchMedia('(display-mode: standalone)').matches,
      navigatorStandalone: (navigator as Navigator & { standalone?: boolean }).standalone,
    })
    const onPrompt = (event: Event) => {
      // Chromium shows its own mini-infobar unless the event is cancelled; this
      // is the app's own offer instead, so the browser's is suppressed.
      event.preventDefault()
      setOffer(event as BeforeInstallPromptEvent)
      setDecision(decideInstallOffer({ canPrompt: true, installed, store: currentStore() }))
    }
    const onInstalled = () => {
      setOffer(null)
      setDecision({ show: false, reason: 'installed' })
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!decision.show || !offer) return null

  const answer = (accepted: boolean) => {
    rememberAnswer(currentStore())
    setDecision({ show: false, reason: 'answered' })
    setOffer(null)
    if (accepted) void offer.prompt().catch(() => undefined)
  }

  return (
    <div
      role="status"
      className="mb-3 flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-2 text-sm dark:bg-(--hub-panel-2)"
    >
      <Download className="h-4 w-4 shrink-0 text-tertiary" aria-hidden />
      <p className="min-w-0 flex-1">
        <span className="font-medium text-strong">{t('install.title')}</span>{' '}
        <span className="text-tertiary">{t('install.body')}</span>
      </p>
      <button
        type="button"
        onClick={() => answer(true)}
        className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white focus-visible:ring-2 focus-visible:ring-(--ac-strong)"
      >
        {t('install.action')}
      </button>
      <button
        type="button"
        onClick={() => answer(false)}
        aria-label={t('install.dismiss')}
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-tertiary transition-colors hover:bg-neutral-100 hover:text-strong focus-visible:ring-2 focus-visible:ring-(--ac-strong) dark:hover:bg-(--hub-panel-2)"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}
