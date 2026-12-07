/**
 * Harness for the PR-2 surfaces that no other fixture reaches: `HighlightList` (reading),
 * `EvaluationSheet`, `PlanTomorrow` and `TaskViewCustomizer` (tasks).
 *
 * They are mounted together on a page, not through their routes, because the routes need a hub
 * worker this box cannot run. The transport alias answers every request with a failure, so the
 * reading list draws its error/empty state - which is itself inside the glass panel, which is what
 * this page exists to photograph.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GlassField } from '@/components/ambient/glass-field'
import { HighlightList } from '@/components/reading/HighlightList'
import { EvaluationSheet } from '@/components/tasks/EvaluationSheet'
import { PlanTomorrow } from '@/components/tasks/PlanTomorrow'
import { TaskViewCustomizer } from '@/components/tasks/TaskViewCustomizer'
import type { TaskViewSettings } from '@/lib/task-view-settings'

const params = new URLSearchParams(window.location.search)
window.localStorage.setItem('language.locale', JSON.stringify(params.get('lang') ?? 'en'))

const settings: TaskViewSettings = {
  showEstimate: true,
  showPriority: true,
  showDeadline: false,
  showTags: true,
  showProject: false,
  sortBy: 'manual',
  groupBy: 'none',
}

function App() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={qc}>
      <GlassField />
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
        <TaskViewCustomizer
          viewName="Today"
          settings={settings}
          onSettingsChange={() => undefined}
        />
        <PlanTomorrow today="2026-12-07" tasks={[]} tagNames={new Map()} onAdded={() => undefined} />
        <EvaluationSheet day="2026-12-07" onSaved={() => undefined} />
        <HighlightList />
      </div>
    </QueryClientProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
