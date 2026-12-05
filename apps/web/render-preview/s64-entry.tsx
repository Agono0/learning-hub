/**
 * S4-S64 host: ?view=<skills-hud|skills-studio|toulmin>&lang=en|ar.
 *
 * Wraps every view in a QueryClientProvider built from the app's own `QUERY_DEFAULTS` (the client
 * `components/Providers.tsx` creates), so `SkillsStudio`'s `useQuery`/`useMutation` mount. The
 * harness has no server: `/api/*` answers 404 JSON, which `QUERY_DEFAULTS` does not retry, so the
 * studio falls back to the local skill catalog exactly as it does offline in the app.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '../../../packages/core/src/i18n/catalogs/registry'
import { QUERY_DEFAULTS } from '@/lib/query-policy'
import { SkillsHUD } from '@/ui/SkillsHUD'
import { ToulminArgumentHUD } from '@/ui/ToulminArgumentHUD'
import { SkillsStudio } from '@/components/SkillsStudio'
import { CANONICAL_SKILLS, executeSkillSimulation } from '@learning-hub/core/skills'
import { completeToulminGraph } from './fixtures-s64'

const q = new URLSearchParams(window.location.search)
const lang = q.get('lang') === 'ar' ? 'ar' : 'en'
const view = q.get('view') ?? 'skills-hud'
const noop = () => {}

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
try {
  localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {}

const skill = CANONICAL_SKILLS['grill-me'] ?? Object.values(CANONICAL_SKILLS)[0]!
const lastResult = executeSkillSimulation('grill-me', {
  topic: 'Distributed Spaced Repetition Workload Balancer',
  context: 'Smooth review spikes across a 90-day forecast.',
  parameters: {},
})

const VIEWS: Record<string, () => React.ReactNode> = {
  'skills-hud': () => (
    <SkillsHUD
      skill={skill}
      currentPhaseIndex={1}
      lastResult={lastResult}
      onSelectNextSkill={noop}
    />
  ),
  'skills-studio': () => <SkillsStudio />,
  toulmin: () => (
    <ToulminArgumentHUD
      graph={completeToulminGraph(lang)}
      onAddNode={noop}
      onChallengeNode={noop}
      onExportCards={noop}
    />
  ),
}

const qc = new QueryClient({ defaultOptions: { queries: { ...QUERY_DEFAULTS } } })
void (async () => {
  if (lang === 'ar') await ensureCatalog('ar')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={qc}>
      <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
          {(VIEWS[view] ?? VIEWS['skills-hud']!)()}
        </div>
      </main>
    </QueryClientProvider>,
  )
})()
