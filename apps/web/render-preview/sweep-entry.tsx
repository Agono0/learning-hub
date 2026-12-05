/**
 * Sweep harness for `fix/pale-text-tokens`.
 *
 * Why it exists: that branch replaces 21 raw 100/200 status text steps with the design-system
 * tokens, and a class swap is exactly the kind of change that looks right in a diff and wrong on a
 * panel. This mounts the studios the sweep touched, one per page load, plus a class fixture that
 * puts every swept pair on the surface it actually sits on, old class beside new, so one frame
 * shows the delta for all 21 whether or not the studio's own state is reachable by clicking.
 *
 *   ?studio=classes        the fixture: every swept class pair, before and after, on its own surface
 *   ?studio=socratic       SocraticDialecticStudio (7 of the 21 sites)
 *   ?studio=pretesting     PretestingLab
 *   ?studio=constellation  ConstellationStudio
 *   ?studio=mindmap        InteractiveMindmapStudio
 *   ?studio=breathing      BreathingCoherenceStudio
 *
 * Not mounted, with the reason:
 *   DifficultyAuditStudio, PerfBudgetPanel - their props are whole view models (measured verdicts,
 *   a scan model) that would have to be invented here, and an invented model photographs a state
 *   the page cannot reach.
 *   MemoryPalace3DStudio - it mounts three.js; the bundle is a WebGL scene, not a panel.
 *   /feynman, /focus, /world, WorkedExampleStudio - they fetch; the four routes need transport
 *   stubs of their own, and /focus was left out on instruction rather than stubbed thinly.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'
import { BreathingCoherenceStudio } from '../src/components/BreathingCoherenceStudio'
import { ConstellationStudio } from '../src/components/ConstellationStudio'
import { InteractiveMindmapStudio } from '../src/components/InteractiveMindmapStudio'
import { PretestingLab } from '../src/components/PretestingLab'
import { SocraticDialecticStudio } from '../src/components/SocraticDialecticStudio'

const params = new URLSearchParams(window.location.search)
const studio = params.get('studio') ?? 'classes'

const storedLocale = (() => {
  try {
    return String(JSON.parse(localStorage.getItem('language.locale') ?? '"en"'))
  } catch {
    return 'en'
  }
})()
const ar = storedLocale.startsWith('ar')

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const noop = () => {}

/**
 * Every site the sweep changed, as the class pair that was and is. The surface class is the one
 * from the call site, so the "after" row is measured against the background the text really sits
 * on rather than against white.
 */
const CASES: { where: string; surface: string; before: string; after: string }[] = [
  { where: 'feynman/page.tsx:476', surface: 'border-indigo-500/40 bg-indigo-500/10', before: 'text-indigo-200', after: 'text-ac-text' },
  { where: 'focus/page.tsx:1198', surface: 'bg-indigo-500/20', before: 'text-indigo-200', after: 'text-ac-text' },
  { where: 'world/page.tsx:803', surface: 'bg-transparent', before: 'hover:text-emerald-200', after: '(hover dropped)' },
  { where: 'BreathingCoherenceStudio:468', surface: 'bg-transparent', before: 'text-emerald-200/90', after: 'text-status-success-text' },
  { where: 'ConstellationStudio:684', surface: 'border-indigo-500/40 bg-indigo-600/30', before: 'text-indigo-200', after: 'text-ac-text' },
  { where: 'DifficultyAuditStudio:161', surface: 'bg-indigo-500/25', before: 'text-indigo-200', after: 'text-ac-text' },
  { where: 'InteractiveMindmapStudio:171', surface: 'border-indigo-500/40 bg-indigo-600/30', before: 'text-indigo-200', after: 'text-ac-text' },
  { where: 'MemoryPalace3DStudio:650', surface: 'border-indigo-500/40 bg-indigo-600/30', before: 'text-indigo-200', after: 'text-ac-text' },
  { where: 'MemoryPalace3DStudio:672', surface: 'border-emerald-500/40 bg-emerald-600/30', before: 'text-emerald-200', after: 'text-status-success-text' },
  { where: 'PretestingLab:185', surface: 'border-indigo-500/50 bg-indigo-500/20', before: 'text-indigo-200', after: 'text-ac-text' },
  { where: 'PretestingLab:208', surface: 'bg-transparent', before: 'text-amber-100', after: 'text-status-warning-text' },
  { where: 'PretestingLab:212', surface: 'bg-transparent', before: 'text-amber-200/90', after: 'text-status-warning-text' },
  { where: 'SocraticDialecticStudio:539', surface: 'border-emerald-500/30 bg-emerald-500/10', before: 'text-emerald-200', after: 'text-status-success-text' },
  { where: 'SocraticDialecticStudio:540', surface: 'border-rose-500/30 bg-rose-500/10', before: 'text-rose-200', after: 'text-danger-text' },
  { where: 'SocraticDialecticStudio:654', surface: 'border-rose-500/20 bg-rose-500/10', before: 'text-rose-200', after: 'text-danger-text' },
  { where: 'SocraticDialecticStudio:728', surface: 'border-amber-500/30 bg-amber-600/30', before: 'text-amber-200', after: 'text-status-warning-text' },
  { where: 'SocraticDialecticStudio:739', surface: 'border-emerald-500/30 bg-emerald-500/10', before: 'text-emerald-200', after: 'text-status-success-text' },
  { where: 'SocraticDialecticStudio:740', surface: 'border-amber-500/30 bg-amber-500/10', before: 'text-amber-200', after: 'text-status-warning-text' },
  { where: 'SocraticDialecticStudio:799', surface: 'border-sky-500/30 bg-sky-600/30', before: 'text-sky-200', after: 'text-status-info-text' },
  { where: 'WorkedExampleStudio:904', surface: 'border-amber-500/30 bg-amber-500/10', before: 'text-amber-200', after: 'text-status-warning-text' },
  { where: 'PerfBudgetPanel:134', surface: 'border-amber-500/40 bg-amber-500/10', before: 'text-amber-200', after: 'text-status-warning-text' },
]

function ClassesFixture() {
  return (
    <div className="space-y-6" data-probe="classes">
      <header className="space-y-1">
        <h1 className="text-lg font-semibold">pale-text sweep: before and after</h1>
        <p className="text-xs text-tertiary">
          Class fixture, not a route. Each row is the call site&apos;s own surface with the old class
          on the left and the token on the right.
        </p>
      </header>
      <ul className="space-y-3">
        {CASES.map((c) => (
          <li key={c.where} className="space-y-1">
            <div className="text-[11px] text-tertiary">{c.where}</div>
            <div className="grid grid-cols-2 gap-2">
              <div
                className={`rounded-lg border border-neutral-300 p-2 text-xs ${c.surface} ${c.before.replace('hover:', '')}`}
                data-probe="before"
                data-where={c.where}
              >
                before: {c.before}
              </div>
              <div
                className={`rounded-lg border border-neutral-300 p-2 text-xs ${c.surface} ${c.after === '(hover dropped)' ? 'text-strong' : c.after}`}
                data-probe="after"
                data-where={c.where}
              >
                after: {c.after}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

const candidates = [
  {
    cardId: 1,
    question: ar ? 'ما وظيفة الحُصين في الذاكرة؟' : 'What does the hippocampus do for memory?',
    target: ar ? 'يربط السياقات ويثبت التتبع' : 'binds context and consolidates traces',
  },
  {
    cardId: 2,
    question: ar ? 'ما الفرق بين الترميز والاسترجاع؟' : 'What separates encoding from retrieval?',
    target: ar ? 'الترميز يبني الأثر، والاسترجاع يصل إليه' : 'encoding writes the trace, retrieval reaches it',
  },
]

function Studio() {
  switch (studio) {
    case 'socratic':
      return <SocraticDialecticStudio onSaveVerdict={noop} onExportToDeck={noop} />
    case 'pretesting':
      return <PretestingLab candidates={candidates} />
    case 'constellation':
      return <ConstellationStudio onStartPractice={noop} />
    case 'mindmap':
      return <InteractiveMindmapStudio onSaveMindmap={noop} onExportCards={noop} />
    case 'breathing':
      return (
        <BreathingCoherenceStudio onCompleteSession={noop} onNavigateToReview={noop} />
      )
    default:
      return <ClassesFixture />
  }
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <main
      id="main-content"
      className="min-w-0 flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto max-w-6xl py-4 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))]">
        <LocaleBootstrap />
        <Studio />
      </div>
    </main>
  </QueryClientProvider>,
)
