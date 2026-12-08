/**
 * Frame for the exam-readiness surface at 360 in Arabic: the two gauge legends, the plan labels, the
 * gain sentence with a count inside it, the days-left badge and the assumptions summary. The gain
 * sentence is the one to watch, because it carries three placeholders and a plural block in one line.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator } from '../../../packages/core/src/i18n/index'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l7e-readiness.ar'

const t = createTranslator('ar', { ar }).t

createRoot(document.getElementById('root')!).render(
  <div dir="rtl" lang="ar" className="mx-auto w-[360px] space-y-4 px-4 pt-6 text-sm">
    <p className="text-xs opacity-60">شارة الأيام</p>
    <p data-line="days-3">{t('readiness.daysLeft', { count: 3 })}</p>
    <p data-line="days-1">{t('readiness.daysLeft', { count: 1 })}</p>
    <p className="pt-2 text-xs opacity-60">سيناريوهات المراجعة</p>
    <p>{t('readiness.plan.onSchedule')}</p>
    <p>{t('readiness.plan.capacity')}</p>
    <p>{t('readiness.plan.none')}</p>
    <p className="pt-2 text-xs opacity-60">ليجند المقياس</p>
    <p>{t('readiness.gauge.baseline')}</p>
    <p>{t('readiness.gauge.planned')}</p>
    <p className="pt-2 text-xs opacity-60">جملة المكسب</p>
    <p className="leading-relaxed" data-line="gain-3">
      {t('readiness.gains.summary', {
        budget: 3,
        date: '2026-12-20',
        before: '62%',
        after: '78%',
      })}
    </p>
    <p className="leading-relaxed" data-line="needed-5">
      {t('readiness.gains.needed', { needed: 5, target: '85%', date: '2026-12-20' })}
    </p>
    <p className="text-xs opacity-70">{t('readiness.gains.caveat')}</p>
    <p className="pt-2 text-xs opacity-60">الافتراضات</p>
    <p>{t('readiness.assumptions.summary')}</p>
  </div>,
)
