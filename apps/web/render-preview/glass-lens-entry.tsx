/**
 * The bend test: barely-tinted panes over a black band on white, nothing else.
 *
 * Why: every frame so far either hid the edge behind the card's own fill or put the pane over a
 * smooth wash. A lens is only legible when a straight hard line crosses the rim, so this page is a
 * flat field, one black band, and N panes - the panes tinted almost clear so the only thing visible
 * inside them is what the displacement does to the band.
 *
 * Query string:
 *   ?scale= ?bevel= ?ab= ?frost= ?tint=   the panes' numbers
 *   ?panes=N                              how many panes, stacked (default 1)
 *   ?bg=white|grey|dark                   the field behind them (grey is for reading the rim)
 *   ?band=0                               drop the black band
 *   ?scroll=1                             tall content behind a fixed pane, so the backdrop can move
 *   ?spread=1                             panes far apart instead of packed, for the pane-count test
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ensureAllLanes } from '@learning-hub/core/i18n/catalogs/registry'
import { GlassPanel } from '@/components/ui/glass-panel'

const p = new URLSearchParams(window.location.search)
const n = (k: string, d: number) => Number(p.get(k) ?? d)

const FIELDS: Record<string, string> = {
  white: 'bg-white',
  grey: 'bg-[#7a7a7a]',
  dark: 'bg-[#14161a]',
}

const LINES = Array.from({ length: 90 }, (_, i) => 40 + ((i * 37) % 60))

function App() {
  const panes = Math.max(1, Math.round(n('panes', 1)))
  const band = n('band', 1) !== 0
  if (n('scroll', 0) === 1) {
    const flow = n('layout', 0) === 0 ? false : true
    // A tall column behind a fixed pane: scrolling moves the backdrop under the glass, which is the
    // only thing that can tell a cached filter apart from a recomputed one.
    return (
      <div className="relative bg-white">
        <div className="mx-auto w-[340px] py-24">
          {LINES.map((w, i) => (
            <div key={i} className="mb-3 h-4 bg-neutral-800" style={{ width: `${w}%` }} />
          ))}
        </div>
        {flow ? (
          <div className="mx-auto mt-10 w-[340px]">
            <GlassPanel
              radius={22}
              tint={n('tint', 0.03)}
              bevelDepth={n('bevel', 14)}
              scale={n('scale', 48)}
              aberration={n('ab', 6)}
              frost={n('frost', 0.1)}
              className="h-[200px] w-[340px]"
            />
          </div>
        ) : (
          <div className="fixed inset-0 flex items-center justify-center">
            <GlassPanel
              radius={22}
              tint={n('tint', 0.03)}
              bevelDepth={n('bevel', 14)}
              scale={n('scale', 48)}
              aberration={n('ab', 6)}
              frost={n('frost', 0.1)}
              className="h-[200px] w-[340px]"
            />
          </div>
        )}
      </div>
    )
  }
  return (
    <div className={`relative min-h-screen ${FIELDS[p.get('bg') ?? 'white'] ?? FIELDS.white}`}>
      {/* one hard edge, nothing else */}
      {band ? (
        <div className="absolute top-1/2 right-0 left-0 h-12 -translate-y-1/2 bg-black" />
      ) : null}
      <div
        className={
          n('spread', 0) === 1
            ? 'absolute inset-0 grid grid-cols-2 place-items-center gap-x-[420px] gap-y-[900px] p-10'
            : 'absolute inset-0 flex flex-col items-center justify-center gap-6'
        }
      >
        {Array.from({ length: panes }, (_, i) => (
          <GlassPanel
            key={i}
            radius={22}
            tint={n('tint', 0.03)}
            bevelDepth={n('bevel', 14)}
            scale={n('scale', 48)}
            aberration={n('ab', 6)}
            frost={n('frost', 0.1)}
            className="h-[200px] w-[340px]"
          />
        ))}
      </div>
    </div>
  )
}

void ensureAllLanes().then(() => {
  createRoot(document.getElementById('root')!).render(<App />)
})
