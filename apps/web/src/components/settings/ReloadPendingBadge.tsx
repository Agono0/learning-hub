'use client'

/**
 * Shown when a stored direction override differs from the direction applied at
 * load (R2: ask first, apply on reload). The button reloads the page.
 */

import { createTranslator } from '@learning-hub/core'
import { useStoredSetting } from '@/lib/settings-store'
import { bootDirection, resolveDocumentLocale } from '@/lib/locale-init'

export function ReloadPendingBadge() {
  const locale = useStoredSetting<string>('language.locale')
  const override = useStoredSetting<string>('language.direction-override')
  const { t } = createTranslator(locale)
  const booted = bootDirection()
  const wanted = resolveDocumentLocale(locale, override).dir
  if (booted === null || booted === wanted) return null
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200/70 px-3 py-2 text-sm dark:border-(--hub-border)"
    >
      <span>{t('settings.language.reload.pending')}</span>
      <button type="button" className="btn" onClick={() => window.location.reload()}>
        {t('settings.language.reload.action')}
      </button>
    </div>
  )
}
