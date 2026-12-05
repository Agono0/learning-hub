/**
 * Browser harness for `/course-authoring`, the studio the changelog, hand-marks and report routes
 * hang off.
 *
 * Query: `?lang=en|ar` sets the document language, `?state=loaded|confirm` picks whether the studio is
 * photographed as it opens with a pasted course, or with the Clear confirm open. The page reads the
 * same browser key the real one does, so nothing is stubbed.
 *
 * What this shot exists to check: that Clear is the destructive control of the pair, and that the
 * confirm names what is lost at 390 in both themes.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { CourseAuthoringStudio } from '../src/components/course-authoring/CourseAuthoringStudio'
import { courseToText } from '../src/components/course-authoring/analysis'
import { EXAMPLE_COURSE } from '../src/components/course-authoring/example-course'
import {
  AUTHORING_STORAGE_KEY,
  defaultState,
  serializeState,
} from '../src/components/course-authoring/state'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') === 'confirm' ? 'confirm' : 'loaded'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem(
  AUTHORING_STORAGE_KEY,
  serializeState({ ...defaultState(), source: courseToText(EXAMPLE_COURSE) }),
)

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-[390px]">
    <CourseAuthoringStudio />
  </div>,
)

if (state === 'confirm') {
  // The confirm is a state of the page, not a route, so the shot opens it the way an author does.
  window.setTimeout(() => {
    document.querySelector<HTMLButtonElement>('[data-testid="course-authoring-clear"]')?.click()
  }, 120)
}
