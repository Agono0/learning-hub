/** Mounts the operator areas and break-glass panel the way /settings/operator does (S6-AK). */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { OperatorAreas } from '@/components/OperatorAreas'
import { writeStoredSetting } from '@/lib/settings-store'
import { CATALOGS, registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s6ak-operator-areas'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s6ak-operator-areas.ar'

// The lane ships unregistered until the section integrator applies the generated lines, so the
// harness merges it into the live catalogs itself: English into the bundled catalog in place,
// Arabic on top of the full ar chunk (the browser would lazy-load it; there is no loader here).
Object.assign(CATALOGS.en, laneEn)
registerCatalog('ar', { ...ar, ...laneAr })

const q = new URLSearchParams(window.location.search)
const locale = q.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
const dark = q.get('theme') !== 'light'
document.documentElement.classList.toggle('dark', dark)
if (dark) document.documentElement.dataset.theme = 'atelier'
writeStoredSetting('language.locale', locale)

createRoot(document.getElementById('root') as HTMLElement).render(<OperatorAreas />)
