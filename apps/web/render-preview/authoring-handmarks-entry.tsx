/**
 * Browser harness for the hand-marks page, the page audit of `/course-authoring/hand-marks`.
 *
 * Query: `?lang=en|ar` sets the document language, `?state=empty|marked` picks whether the author has
 * a saved course in this browser or has not authored one yet. Nothing is stubbed: the page reads the
 * same two browser keys the real one does, so the shot is the component on its real inputs.
 *
 * What this shot exists to check: that the page says its marks are stored in this browser only, and
 * that the toggle grid holds up at 390 without squeezing.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arHandMarks } from '@learning-hub/core/i18n/catalogs/lanes/a14-hand-marks.ar'
import { HandMarksStudio } from '../src/components/course-authoring/HandMarksStudio'
import { courseToText } from '../src/components/course-authoring/analysis'
import { EXAMPLE_COURSE } from '../src/components/course-authoring/example-course'
import {
  AUTHORING_STORAGE_KEY,
  defaultState,
  serializeState,
} from '../src/components/course-authoring/state'
import { emptyHandOverrides } from '@learning-hub/core/curriculum/authoring'
import {
  HAND_MARKS_STORAGE_KEY,
  serializeHandMarks,
  setLevel,
} from '../src/components/course-authoring/hand-marks-state'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') === 'empty' ? 'empty' : 'marked'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

window.localStorage.setItem('language.locale', JSON.stringify(lang))
// The page reads its copy from the lane catalog, which the app registers after its chunk lands.
// Without this the Arabic locale reaches the page and every key falls back to English.
if (lang === 'ar') registerCatalog('ar', { ...arHandMarks })

if (state === 'marked') {
  window.localStorage.setItem(
    AUTHORING_STORAGE_KEY,
    serializeState({ ...defaultState(), source: courseToText(EXAMPLE_COURSE) }),
  )
  const marks = setLevel(
    emptyHandOverrides(),
    'select-where',
    'apply',
    'The exercise asks for a worked case.',
  )
  window.localStorage.setItem(
    HAND_MARKS_STORAGE_KEY,
    serializeHandMarks({ courses: { [EXAMPLE_COURSE.slug]: marks } }),
  )
} else {
  window.localStorage.removeItem(AUTHORING_STORAGE_KEY)
  window.localStorage.removeItem(HAND_MARKS_STORAGE_KEY)
}

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-[390px]">
    <HandMarksStudio />
  </div>,
)
