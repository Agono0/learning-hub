/**
 * The sitting screen and the profiles list (whose start sheet carries the pre-start self-check),
 * mounted for the render harness so the ARE-120..126 wiring can be photographed in Arabic.
 *
 * `?screen=sitting` mounts /exam-sim/sitting with attempt 9; `?screen=profiles` mounts the profiles
 * list, where the runner opens the start sheet. Nothing here decides anything: the fixtures live in
 * exam-a11y.html's fetch stub.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n'
import { ExamSittingStudio } from '../src/components/exam-profiles/ExamSittingStudio'
import { ExamProfilesStudio } from '../src/components/exam-profiles/ExamProfilesStudio'

const screen = new URLSearchParams(window.location.search).get('screen') ?? 'sitting'
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})

/**
 * The Arabic catalog arrives as its own chunk (`ensureCatalog`), so it has to land before the first
 * render; otherwise every key resolves to English and the shot is a lie. The app's LocaleBootstrap
 * does the same thing on a real page.
 */
void ensureCatalog('ar').then(() =>
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      {screen === 'profiles' ? <ExamProfilesStudio /> : <ExamSittingStudio attemptId={9} />}
    </QueryClientProvider>,
  ),
)
