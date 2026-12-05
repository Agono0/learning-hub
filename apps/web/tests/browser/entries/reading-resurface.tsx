/**
 * The three resurface directions for scripts/browser-render.mjs, mounted from the real component so a
 * step reads the screen a reader gets: the queue direction, the strip direction and the page direction,
 * each empty and each holding one excerpt.
 */
import './_process-shim'

import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  ResurfaceDirections,
  type DirectionExcerpt,
} from '../../../src/components/reading/ResurfaceDirections'

const excerpts: DirectionExcerpt[] = [
  {
    id: 1,
    text:
      'Reading on paper is slower, and the slowness is the point: a screen that keeps interrupting never lets the fire catch.',
    lastReviewedAt: null,
  },
]

export interface ResurfaceFixture {
  variant: 'a' | 'b' | 'c'
  lang: 'en' | 'ar'
  state: 'empty' | 'picked'
}

function screen(fixture: ResurfaceFixture) {
  const picked = fixture.state === 'picked'
  return (
    <ResurfaceDirections
      variant={fixture.variant}
      lang={fixture.lang}
      items={picked ? excerpts : []}
      decided={0}
      onDecide={() => {}}
      onAdd={() => {}}
      libraryCount={picked ? 12 : 0}
      suggestions={['Attention and Memory, p. 41', 'Deep Work, chapter 2']}
    />
  )
}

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

const show = (fixture: ResurfaceFixture) => {
  try {
    root.render(shellBox(screen(fixture)))
  } catch (error) {
    root.render(<pre id="mount-error">{String(error)}</pre>)
  }
}
window.addEventListener('error', (event) => {
  root.render(<pre id="mount-error">{String(event.error ?? event.message)}</pre>)
})
;(window as unknown as Record<string, unknown>).__mountResurface = show
show({ variant: 'a', lang: 'en', state: 'picked' })
