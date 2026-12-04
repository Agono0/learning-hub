/**
 * Browser harness for the focus screen's plan strip (spec 08 file 18, AMB-1800 to AMB-1802).
 *
 * Mounts the real `FocusPlanStrip` with the real translator, so the Arabic shot shows the shipped
 * copy and the RTL layout instead of a mock. State comes from the query string:
 *   ?locale=ar&changed=1   Arabic, with the wrap up note showing
 *   ?locale=en             English
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createAppTranslator } from '@/lib/app-translator'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { FocusPlanStrip } from '@/components/focus/FocusPlanStrip'
import { focusPlan, localDayKey, type PlanBlockRow } from '@/lib/focus-plan'

// The app loads a non-English catalog on demand (LocaleBootstrap); this harness has no bootstrap,
// so it registers the one it is about to read.
registerCatalog('ar', ar)

const params = new URLSearchParams(window.location.search)
const locale = params.get('locale') ?? 'en'
const changed = params.get('changed') === '1'
document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'

const day = localDayKey(new Date())
const now = new Date()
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
      t={createAppTranslator(locale, 'latn').t}
      locale={locale}
      planChanged={changed}
      onStart={() => {}}
    />
  </div>,
)
