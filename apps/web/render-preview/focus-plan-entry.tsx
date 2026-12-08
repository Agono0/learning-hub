/**
 * Browser harness for the focus screen's plan strip (spec 08 file 18, AMB-1800 to AMB-1802).
 *
 * Mounts the real `FocusPlanStrip` with the real translator, so the Arabic shot shows the shipped
 * copy and the RTL layout instead of a mock. State comes from the query string:
 *   ?locale=ar&changed=1   Arabic, with the wrap up note showing
 *   ?locale=en             English
 *   ?numerals=arab         the reader's own digit choice (default: Latin, what 'auto' writes)
 *   ?now=04:20             pins the clock, so a shot reads the same range tomorrow
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createAppTranslator } from '@/lib/app-translator'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { FocusPlanStrip } from '@/components/focus/FocusPlanStrip'
import { focusPlan, localDayKey, type PlanBlockRow } from '@/lib/focus-plan'
import { harnessLocale } from './harness-locale'

// The app loads a non-English catalog on demand (LocaleBootstrap); this harness has no bootstrap,
// so it registers the one it is about to read.
registerCatalog('ar', ar)

const params = new URLSearchParams(window.location.search)
const locale = harnessLocale()
const changed = params.get('changed') === '1'
const numerals = params.get('numerals') ?? 'auto'
const digits = numerals === 'arab' ? 'arab' : 'latn'
document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'

const day = localDayKey(new Date())
const now = (() => {
  const pinned = params.get('now')
  if (!pinned) return new Date()
  const [h, m] = pinned.split(':').map(Number)
  const at = new Date()
  at.setHours(h, m, 0, 0)
  return at
})()
const nowMinute = now.getHours() * 60 + now.getMinutes()
const block = (offsetMin: number, minutes: number, label: string): PlanBlockRow => ({
  id: offsetMin,
  date: day,
  startMinute: nowMinute + offsetMin,
  endMinute: nowMinute + offsetMin + minutes,
  minutes,
  label,
})

const rows = [
  block(-20, 60, locale === 'ar' ? 'الإحصاء' : 'Statistics'),
  block(40, 45, locale === 'ar' ? 'الجبر الخطي' : 'Linear algebra'),
  block(120, 45, locale === 'ar' ? 'قراءة' : 'Reading'),
  block(200, 45, locale === 'ar' ? 'مراجعة' : 'Review'),
  block(280, 45, locale === 'ar' ? 'تدريب' : 'Practice'),
]

const plan = focusPlan(rows, now.toISOString())

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto max-w-2xl p-6">
    <FocusPlanStrip
      plan={plan}
      t={createAppTranslator(locale, digits).t}
      locale={locale}
      numerals={numerals}
      planChanged={changed}
      onStart={() => {}}
    />
  </div>,
)
