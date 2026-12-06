/**
 * Browser harness for `/course-path`, the page audit of that route.
 *
 * Query: `?lang=en|ar` sets the document language, `?state=loaded|confirm` picks whether the page is
 * photographed as it opens with a course in it, or with the Clear confirm open. Nothing is stubbed:
 * the page reads the same browser key the real one does.
 *
 * What this shot exists to check: that Clear is visibly the destructive control of the pair, and that
 * the confirm panel reads clearly at 390 in both themes.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { CoursePathStudio } from '../src/components/course-path/CoursePathStudio'
import { EXAMPLE_COURSE } from '../src/components/course-path/example-course'
import {
  COURSE_PATH_STORAGE_KEY,
  defaultPrefs,
  writePrefs,
} from '../src/components/course-path/state'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') === 'confirm' ? 'confirm' : 'loaded'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem(
  COURSE_PATH_STORAGE_KEY,
  writePrefs({
    ...defaultPrefs(),
    source: JSON.stringify(EXAMPLE_COURSE, null, 2),
    levels: { select: 'solid' },
  }),
)

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-full max-w-[390px]">
    <CoursePathStudio />
  </div>,
)

if (state === 'confirm') {
  // The confirm is a state of the page, not a route, so the shot opens it the way an author does.
  window.setTimeout(() => {
    document.querySelector<HTMLButtonElement>('[data-testid="course-path-clear"]')?.click()
  }, 120)
}
