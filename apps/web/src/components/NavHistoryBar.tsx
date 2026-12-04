'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { canGoBack, canGoForward } from '@learning-hub/core/nav/index'
import { IconButton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { readDirection } from '@/lib/use-direction'
import {
  getHistorySnapshot,
  serverHistorySnapshot,
  stepHistory,
  subscribeNav,
} from '@/lib/nav-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

/** Standalone windows (installed app, Tauri) have no browser buttons, so the shell draws them. */
function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const tauri = '__TAURI_INTERNALS__' in window || '__TAURI__' in window
  return tauri || window.matchMedia?.('(display-mode: standalone)').matches === true
}

/**
 * Back and forward buttons over the saved history (PAL-003). The chevrons point the other way in a
 * right-to-left layout: back is on the start side and points to it.
 */
export function NavHistoryBar() {
  const router = useRouter()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const history = useSyncExternalStore(subscribeNav, getHistorySnapshot, serverHistorySnapshot)

  const step = (direction: 'back' | 'forward') => {
    const target = stepHistory(direction, window.scrollY)
    if (!target) return
    router.push(target.path)
    window.setTimeout(() => window.scrollTo({ top: target.scrollY }), 60)
  }

  useEffect(() => {
    if (!isStandalone()) return
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      const rtl = readDirection() === 'rtl'
      const back = (e.key === 'ArrowLeft') !== rtl
      e.preventDefault()
      step(back ? 'back' : 'forward')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // Deps are []: the listener is installed once and keeps the first render's step.
  }, [])

  return (
    <div
      className="mb-2 flex items-center gap-1 print:hidden"
      role="group"
      aria-label={t('nav.history.back') + ' / ' + t('nav.history.forward')}
    >
      <IconButton
        label={t('nav.history.back')}
        size="sm"
        disabled={!canGoBack(history)}
        onClick={() => step('back')}
      >
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      </IconButton>
      <IconButton
        label={t('nav.history.forward')}
        size="sm"
        disabled={!canGoForward(history)}
        onClick={() => step('forward')}
      >
        <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      </IconButton>
    </div>
  )
}
