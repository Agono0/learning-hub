/**
 * The three reading directions for scripts/browser-render.mjs, mounted from the real component with
 * fixture data so a step measures the screen a reader gets rather than a second drawing of it.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  ReadingDirections,
  type DirectionSource,
} from '../../../src/components/reading/ReadingDirections'

const sources: DirectionSource[] = [
  { id: 1, kind: 'markdown', title: 'The Shallows, chapter 3', position: 41, status: 'reading', lastReadAt: '2026-12-01T09:00:00Z' },
  { id: 2, kind: 'epub', title: 'Deep Work', position: 12, status: 'reading', lastReadAt: '2026-11-28T18:30:00Z' },
  { id: 3, kind: 'pdf', title: 'Attention and Memory (2004)', position: 100, status: 'done', lastReadAt: null },
]

const t = (key: string) => key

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
      sources={sources}
      activeId={picked ? 1 : null}
      detail={
        picked
          ? {
              source: sources[0],
              fragment: {
                text:
                  'The mind is not a vessel to be filled but a fire to be kindled, and a screen that keeps interrupting it never lets the fire catch. Reading on paper is slower and the slowness is the point.',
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
      t={t}
    />
  )
}

// The harness renders this module into #root and drives it from a step.
const el = document.getElementById('root') ?? document.body
const root = createRoot(el)
const show = (fixture: ReadingFixture) => root.render(screen(fixture))
;(window as unknown as Record<string, unknown>).__mountReading = show
show({ variant: 'a', lang: 'en', state: 'picked' })
