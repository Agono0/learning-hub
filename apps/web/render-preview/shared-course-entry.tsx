/**
 * Browser harness for `/courses/shared/detail`, the page a person sees when a shared course link is
 * stale, incomplete or wrong. The route is the product's word-of-mouth entry point, and every unhappy
 * path was a bare paragraph before this branch.
 *
 * Query: `?lang=en|ar` sets the document language, `?state=` picks the screen:
 * `loading | incomplete | notfound | invite | failed | ready | enrolfailed | enrolled`.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator, registerCatalog } from '@learning-hub/core/i18n/index'
import { ar as arL9Courses } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social.ar'
import { SharedCourseScreen } from '../src/components/community/SharedCourseScreen'
import type { SharedCourseState } from '../src/components/community/shared-course-screen'
import type { SharedCoursePreview } from '../src/components/community/SharedCoursePanel'
import '../app/courses/courses-lane-catalogs'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
// The harness names scenarios. `enrolled` and `enrolfailed` are not screens: they are the ready
// screen with the enrolled or enrol-failed flag set, which is how the page itself shows them.
const scenario = params.get('state') ?? 'ready'
const state: SharedCourseState =
  scenario === 'enrolled' || scenario === 'enrolfailed' ? 'ready' : (scenario as SharedCourseState)

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))
// The page reads its copy from the lane catalog, which the app registers after its chunk lands.
// Without this the Arabic locale reaches the page and every key falls back to English.
if (lang === 'ar') registerCatalog('ar', { ...arL9Courses })

const t = createTranslator(lang)

const preview: SharedCoursePreview = {
  title: lang === 'ar' ? 'أساسيات علم التعلم' : 'Learning Science Essentials',
  subtitle: lang === 'ar' ? 'كيف يرسخ التذكر' : 'How remembering actually works',
  description:
    lang === 'ar'
      ? 'دورة قصيرة عن الاسترجاع والتباعد والاختبار، مبنية على ما تقوله الأبحاث لا على ما يبدو أنه يعمل.'
      : 'A short course on retrieval, spacing and testing, built from what the research says rather than what feels like it works.',
  level: 'beginner',
  language: lang,
  estHours: 2,
  units: [
    { title: lang === 'ar' ? 'الاسترجاع والاختبار' : 'Retrieval and testing', lessonCount: 3 },
    { title: lang === 'ar' ? 'التباعد والتداخل' : 'Spacing and interleaving', lessonCount: 4 },
    {
      title: lang === 'ar' ? 'لماذا يخدعنا الإحساس بالطلاقة' : 'Why fluency misleads',
      lessonCount: 2,
    },
  ],
}

const showsCourse = state === 'ready'

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-[390px]">
    <SharedCourseScreen
      state={state}
      preview={showsCourse ? preview : null}
      access={
        showsCourse
          ? { canReadPreview: true, canEnrol: true, needsInvite: false, needsAccount: false }
          : null
      }
      busy={false}
      enrolled={scenario === 'enrolled'}
      enrolFailed={scenario === 'enrolfailed'}
      onEnrol={() => {}}
      onRetry={() => {}}
      t={t}
    />
  </div>,
)
