/**
 * Browser harness for the changelog studio, the page audit of `/course-authoring/changelog`.
 *
 * Query: `?lang=en|ar` sets the document language, `?state=gate|loaded` picks whether the author has
 * arrived on an empty form or on an edition they read before. The API is stubbed at `window.fetch`,
 * so the shot is the real component answering a real response shape rather than a mock of the panel.
 *
 * The two things this shot exists to check: the gate line that tells the author what the two fields
 * are for, and the edition banner that says which course and edition are on screen.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ChangelogFeedbackStudio } from '../src/components/course-authoring/ChangelogFeedbackStudio'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') === 'gate' ? 'gate' : 'loaded'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

const ar = lang === 'ar'

const author = {
  courseId: 'course-1',
  edition: '2026-autumn',
  changes: [
    { kind: 'added', entity: 'lesson', key: 'lesson-3', label: 'Reading a balance sheet' },
    { kind: 'changed', entity: 'exercise', key: 'exercise-9', label: 'Ratios, second pass' },
    { kind: 'moved', entity: 'module', key: 'module-2', label: 'Solvency' },
  ],
  lines: ar
    ? ['أُضيف درس «قراءة الميزانية»', 'عُدّل تمرين «النسب، الجولة الثانية»', 'نُقل وحدة «الملاءة»']
    : [
        'Added lesson "Reading a balance sheet"',
        'Changed exercise "Ratios, second pass"',
        'Moved module "Solvency"',
      ],
  counts: ar
    ? '١ مضاف، ٠ محذوف، ١ معدّل، ١ منقول، ٠ معاد ترتيبه'
    : '1 added, 0 removed, 1 changed, 1 moved, 0 reordered',
  document: ar
    ? '# ما تغيّر\n\n- أُضيف درس «قراءة الميزانية»\n- عُدّل تمرين «النسب، الجولة الثانية»\n- نُقل وحدة «الملاءة»\n'
    : '# What changed\n\n- Added lesson "Reading a balance sheet"\n- Changed exercise "Ratios, second pass"\n- Moved module "Solvency"\n',
  releaseNote: ar
    ? { body: 'ثلاثة دروس جديدة عن النسب', history: [{ body: 'درسان جديدان عن النسب' }] }
    : { body: 'Three new lessons on ratios', history: [{ body: 'Two new lessons on ratios' }] },
  inbox: [
    {
      unitId: 'unit-7',
      notes: [
        {
          id: 'note-1',
          unitId: 'unit-7',
          kind: 'unclear',
          body: ar ? 'المثال المحلول يتوقف مبكرًا' : 'The worked example stops early',
          state: 'pending',
        },
        {
          id: 'note-2',
          unitId: 'unit-7',
          kind: 'wrong',
          body: ar ? 'الإجابة الصحيحة مكتوبة خطأ' : 'The marked answer is wrong',
          state: 'read',
        },
      ],
    },
  ],
  issues: [],
  replies: [],
  noteCounts: { pending: 1 },
}

window.localStorage.setItem('pages-active-workspace', '01JKMNPQRSTVWXYZ0123456789')
window.localStorage.setItem('language.locale', JSON.stringify(lang))

if (state === 'loaded') {
  window.localStorage.setItem('course-authoring-course', author.courseId)
  window.localStorage.setItem('course-authoring-edition', author.edition)
  window.fetch = async () =>
    new Response(JSON.stringify(author), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
} else {
  window.localStorage.removeItem('course-authoring-course')
  window.localStorage.removeItem('course-authoring-edition')
}

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-[390px] px-3 py-4">
    <ChangelogFeedbackStudio />
  </div>,
)
