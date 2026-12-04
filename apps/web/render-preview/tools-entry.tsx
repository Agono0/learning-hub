/**
 * Browser harness for /reading/tools (slice S5-RV5y's Arabic frame, RTK/FTR/QTA/FRG surfaces).
 *
 * Mounts the real page with the real translator so a shot shows the shipped copy in both locales and
 * both directions: ?locale=ar|en, ?theme=light|dark, ?state=empty for the first-run state.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as arReadingLiterals } from '@learning-hub/core/i18n/catalogs/lanes/l6-reading-literals.ar'
import { ar as arLearningCapture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'
import { ar as arRv5y } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5y-reading.ar'
import ToolsPage from '../app/reading/tools/page'

const params = new URLSearchParams(window.location.search)
const locale = params.get('locale') ?? 'ar'
registerCatalog('ar', { ...ar, ...arReadingLiterals, ...arLearningCapture, ...arRv5y })
// The surface reads the stored `language.locale` setting, so the harness stores it before mount.
window.localStorage.setItem('language.locale', JSON.stringify(locale))
document.documentElement.classList.toggle('dark', params.get('theme') === 'dark')
document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'

createRoot(document.getElementById('root')!).render(<ToolsPage />)
