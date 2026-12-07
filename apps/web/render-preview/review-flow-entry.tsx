/**
 * Frame for the Arabic review flow after the dialect pilot: the four grade buttons, the graded
 * announcement, and the session-end plural block, all at 360 in Arabic. The buttons are the most
 * used control in the product and the plural block is where this file was broken before the pass,
 * so they are photographed together.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator } from '../../../packages/core/src/i18n/index'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l7-review-flow.ar'

const t = createTranslator('ar', { ar }).t

const grades = ['again', 'hard', 'good', 'easy'].map((g) => ({
  key: g,
  label: t(`l7.review.grade.${g}`),
}))

createRoot(document.getElementById('root')!).render(
  <div dir="rtl" lang="ar" className="mx-auto w-[360px] px-4 pt-6 text-sm">
    <p className="mb-2 text-xs opacity-60">أزرار التقييم</p>
    <div className="mb-6 grid grid-cols-4 gap-2">
      {grades.map((g) => (
        <button
          key={g.key}
          type="button"
          className="rounded-lg border border-white/15 bg-white/5 px-2 py-2 text-center"
        >
          {g.label}
        </button>
      ))}
    </div>
    <p className="mb-2 text-xs opacity-60">إعلان التقييم</p>
    <p className="mb-6 leading-relaxed" data-line="graded">
      {t('l7.review.announce.graded', { grade: t('l7.review.grade.good'), count: 3 })}
    </p>
    <p className="mb-2 text-xs opacity-60">نهاية الجلسة</p>
    <p className="mb-2 leading-relaxed" data-line="done-few">
      {t('l7.review.announce.done', { count: 3 })}
    </p>
    <p className="leading-relaxed" data-line="done-two">
      {t('l7.review.announce.done', { count: 2 })}
    </p>
  </div>,
)
