/**
 * The three reading directions for scripts/browser-render.mjs, mounted from the real component with
 * fixture data so a step measures the screen a reader gets rather than a second drawing of it.
 */
import './_process-shim'

import React from 'react'
import { createRoot } from 'react-dom/client'
import { en as readingEn } from '@learning-hub/core/src/i18n/catalogs/lanes/l6-reading-sq3r'
import { ar as readingAr } from '@learning-hub/core/src/i18n/catalogs/lanes/l6-reading-sq3r.ar'
import {
  ReadingDirections,
  type DirectionSource,
} from '../../../src/components/reading/ReadingDirections'

const sources: DirectionSource[] = [
  {
    id: 1,
    kind: 'markdown',
    title: 'The Shallows, chapter 3',
    position: 41,
    status: 'reading',
    lastReadAt: '2026-12-01T09:00:00Z',
  },
  {
    id: 2,
    kind: 'epub',
    title: 'Deep Work',
    position: 12,
    status: 'reading',
    lastReadAt: '2026-11-28T18:30:00Z',
  },
  {
    id: 3,
    kind: 'pdf',
    title: 'Attention and Memory (2004)',
    position: 100,
    status: 'done',
    lastReadAt: '2026-11-20T10:00:00Z',
  },
]

/**
 * The shipped lane catalog, not a stub. `t = (key) => key` puts raw keys on screen and makes a
 * missing key look exactly like a wrong translator, so the fixture uses the real words.
 */
const translator = (lang: 'en' | 'ar') => {
  const catalog = lang === 'ar' ? readingAr : readingEn
  return (key: string) => catalog[key] ?? key
}

export interface ReadingFixture {
  variant: 'a' | 'b' | 'c'
  lang: 'en' | 'ar'
  state: 'empty' | 'picked'
}

function screen(fixture: ReadingFixture) {
  const picked = fixture.state === 'picked'
  return (
    <ReadingDirections
      variant={fixture.variant}
      lang={fixture.lang}
      sources={picked ? sources : []}
      activeId={picked ? 1 : null}
      detail={
        picked
          ? {
              source: sources[0],
              fragment: {
                text: 'The mind is not a vessel to be filled but a fire to be kindled, and a screen that keeps interrupting it never lets the fire catch. Reading on paper is slower and the slowness is the point.',
                nextPosition: 58,
                done: false,
                words: 41,
              },
            }
          : undefined
      }
      mode="incremental"
      onSelect={() => {}}
      onMode={() => {}}
      onContinue={() => {}}
      onAddSource={() => {}}
      t={translator(fixture.lang)}
    />
  )
}

// The harness renders this module into #root and drives it from a step.
const el = document.getElementById('root') ?? document.body
const root = createRoot(el)
/**
 * The page's content box, reproduced from `AppShell.tsx:799` (`mx-auto max-w-6xl` plus the safe-area
 * padding). The real route renders inside AppShell; a bundle of the direction alone has no container,
 * so without this every panel runs edge to edge and the measured line is the whole viewport.
 */
const shellBox = (node: React.ReactNode) => (
  <div className="mx-auto max-w-6xl py-4 ps-6 pe-6 sm:py-6">{node}</div>
)

const show = (fixture: ReadingFixture) => {
  try {
    root.render(shellBox(screen(fixture)))
  } catch (error) {
    root.render(<pre id="mount-error">{String(error)}</pre>)
  }
}
// A render that throws leaves #root empty and the harness waiting; surface it instead of hanging.
window.addEventListener('error', (event) => {
  root.render(<pre id="mount-error">{String(event.error ?? event.message)}</pre>)
})
;(window as unknown as Record<string, unknown>).__mountReading = show
show({ variant: 'a', lang: 'en', state: 'picked' })
