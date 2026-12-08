/**
 * The exam-readiness surface assembled at 360 in Arabic: the exam panel with its fields, the
 * days-left badge, the two gauge bars, the gain sentence and the assumptions block, laid out the way
 * ReadinessStudio lays them out, using the app's own UI primitives and the lane's own strings.
 *
 * It is a composed frame, not the live component: the live one fetches through react-query, and a
 * frame that mocks a fetch proves the mock. What it does prove is the layout and the Arabic.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator } from '../../../packages/core/src/i18n/index'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l7e-readiness.ar'
import { formatCalendarDay } from '../src/lib/app-locale'
import { Badge, Button, Callout, Panel, SelectField, TextField } from '../src/ui'

const t = createTranslator('ar', { ar }).t
const examDay = formatCalendarDay('2026-12-20', 'ar')

createRoot(document.getElementById('root')!).render(
  <div dir="rtl" lang="ar" className="mx-auto w-[360px] space-y-3 px-3 pt-4 text-sm">
    <Panel title={t('readiness.title')}>
      <div className="grid gap-3">
        <SelectField label={t('readiness.savedExam')} value="" onChange={() => {}}>
          <option value="">{t('readiness.chooseDate')}</option>
        </SelectField>
        <TextField label={t('readiness.anyDate')} type="date" value="2026-12-20" onChange={() => {}} />
        <SelectField label={t('readiness.scenario')} value="on-schedule" onChange={() => {}}>
          <option>{t('readiness.plan.onSchedule')}</option>
          <option>{t('readiness.plan.capacity')}</option>
          <option>{t('readiness.plan.none')}</option>
        </SelectField>
        <TextField label={t('readiness.targetRecall')} value="85" onChange={() => {}} />
      </div>
      <p className="mt-2 text-xs opacity-70">{t('readiness.dateNote')}</p>
    </Panel>

    <Panel title={examDay} actions={<Badge tone="accent">{t('readiness.daysLeft', { count: 3 })}</Badge>}>
      <div className="space-y-3">
        {[
          { label: t('readiness.gauge.baseline'), value: 62, tone: 'bg-amber-500' },
          { label: t('readiness.gauge.planned'), value: 78, tone: 'bg-emerald-500' },
        ].map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span>{row.label}</span>
              <span className="tabular-nums">{row.value}%</span>
            </div>
            <div className="h-2 w-full rounded bg-white/10">
              <div className={`h-2 rounded ${row.tone}`} style={{ width: `${row.value}%` }} />
            </div>
          </div>
        ))}
      </div>
    </Panel>

    <Panel title={t('readiness.gains.title')}>
      <p className="leading-relaxed" data-line="gain">
        {t('readiness.gains.summary', { budget: 3, date: examDay, before: '62%', after: '78%' })}
      </p>
      <p className="mt-1 text-xs opacity-70">{t('readiness.gains.caveat')}</p>
      <div className="mt-3">
        <Button variant="secondary">{t('readiness.gains.openQueue')}</Button>
      </div>
    </Panel>

    <Callout tone="cyan">
      <span className="font-medium">{t('readiness.assumptions.summary')}</span>
    </Callout>
  </div>,
)
