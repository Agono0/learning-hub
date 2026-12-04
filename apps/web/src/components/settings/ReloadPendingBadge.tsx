'use client'
import { useStoredSetting } from '@/lib/settings-store'
import { bootDirection, resolveDocumentLocale } from '@/lib/locale-init'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

export function ReloadPendingBadge() {
  const locale = useStoredSetting<string>('language.locale')
  const override = useStoredSetting<string>('language.direction-override')
  const { t } = useAppTranslator(locale)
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
