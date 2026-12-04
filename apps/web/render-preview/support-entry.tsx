/**
 * Mounts the help and support panel the way /settings/support does, language and theme from the query.
 *
 * The bundle must define the version the way next.config.ts does, or the shot shows the app version
 * as unknown when a real build reads it:
 *   --define:process.env.LH_APP_VERSION='"0.1.0"'
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SupportPanel } from '@/components/SupportPanel'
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
writeStoredSetting('privacy.crash-reports.mode', q.get('crash') ?? 'review')

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
    <SupportPanel locale={locale} />
  </div>,
)
