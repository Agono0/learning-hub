/** Mounts the app lock panel the way /settings/security does, state and language from the query string. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { PageHeader } from '@/ui'
import { AppLockPanel } from '@/components/AppLockPanel'
import { writeStoredSetting } from '@/lib/settings-store'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en } from '@learning-hub/core/i18n/catalogs/en'
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'

// The browser loads the Arabic catalog on demand; the harness has no loader, so register it.
registerCatalog('ar', ar)
registerWholeEnglish(en)

const q = new URLSearchParams(window.location.search)
const locale = q.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
document.documentElement.classList.toggle('dark', q.get('theme') === 'dark')
writeStoredSetting('privacy.lock.delay', q.get('delay') ?? 'off')

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
    <PageHeader title={locale === 'ar' ? 'الأمان' : 'Security'} />
    <AppLockPanel locale={locale} />
  </div>,
)
