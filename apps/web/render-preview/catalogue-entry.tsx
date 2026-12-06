import React from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '@/components/Providers'
import { AppShell } from '@/components/AppShell'
import CataloguePage from '../app/courses/catalogue/page'
import {
  COURSE_LEVELS,
  HOURS_BANDS,
  filterCatalogue,
  languagesIn,
  type CatalogueCourse,
} from '@learning-hub/core/course-path'

const json = (x: unknown) =>
  new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } })

const courses: CatalogueCourse[] = [
  {
    id: 11,
    slug: 'spacing-recall',
    title: 'Learning Science: Spacing & Recall',
    level: 'intermediate',
    language: 'English',
    estHours: 8,
    trackOrder: 1,
    order: 1,
  },
  {
    id: 12,
    slug: 'arabic-reading',
    title: 'Arabic Reading Skills',
    level: 'beginner',
    language: 'Arabic',
    estHours: 5,
    trackOrder: 2,
    order: 1,
  },
  {
    id: 13,
    slug: 'study-strategies',
    title: 'Study Strategies',
    level: 'beginner',
    language: null,
    estHours: null,
    trackOrder: 3,
    order: 1,
  },
]
const result = filterCatalogue(courses)
const response = {
  ...result,
  levels: COURSE_LEVELS,
  bands: HOURS_BANDS,
  languages: languagesIn(courses),
}

window.fetch = async (input: RequestInfo | URL) =>
  String(input).includes('/api/curriculum/courses/catalogue') ? json(response) : json({})

createRoot(document.getElementById('root')!).render(
  <Providers>
    <AppShell>
      <CataloguePage />
    </AppShell>
  </Providers>,
)
