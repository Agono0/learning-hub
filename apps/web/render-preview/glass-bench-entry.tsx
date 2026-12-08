/**
 * The refraction bench: does the material bend what is behind it?
 *
 * The card frames shot so far sat on a smooth wash, and a smooth wash refracts to a smooth wash -
 * so they could not answer the owner's question ("this is frosted card, not liquid glass"). This page
 * puts a fine straight-line grid, a column of text and a few hard edges behind three panes: the
 * current `GlassPanel` defaults, a tuned pane, and a plain `.panel` control. A lens shows up as grid
 * lines that change spacing and direction where they cross the rim; a tint does not.
 *
 * `?variant=` picks the tuned numbers so they can be compared in one session.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ensureAllLanes } from '@learning-hub/core/i18n/catalogs/registry'
import { GlassPanel } from '@/components/ui/glass-panel'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') ?? 'en'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const TUNED = {
  scale: Number(params.get('scale') ?? 110),
  bevelDepth: Number(params.get('bevel') ?? 34),
  aberration: Number(params.get('ab') ?? 9),
  frost: Number(params.get('frost') ?? 0.15),
  tint: Number(params.get('tint') ?? 0.1),
}

function Grid() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        backgroundImage:
          'repeating-linear-gradient(90deg, rgb(20 20 40 / 0.55) 0 1px, transparent 1px 24px), repeating-linear-gradient(0deg, rgb(20 20 40 / 0.55) 0 1px, transparent 1px 24px)',
      }}
    />
  )
}

const LINE = 'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.'

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <p className="pointer-events-none absolute inset-x-3 top-2 text-[11px] font-medium tracking-wide uppercase">
        {label}
      </p>
    </div>
  )
}

function App() {
  return (
    <div className="relative min-h-screen bg-neutral-50 p-4 dark:bg-(--hub-bg)">
      <div className="ambient-mesh" aria-hidden />
      <Grid />
      <div className="relative mx-auto flex w-full max-w-4xl flex-col gap-5">
        <div className="text-sm">
          <p className="mb-2 font-semibold">Straight lines behind the panes</p>
          {[0, 1, 2].map((i) => (
            <p key={i} className="text-[13px] leading-5">
              {LINE}
            </p>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Card label="default">
            <GlassPanel radius={18} className="h-44 p-4 pt-7">
              <p className="text-xs leading-5">{LINE}</p>
            </GlassPanel>
          </Card>
          <Card label={`tuned s${TUNED.scale} b${TUNED.bevelDepth} a${TUNED.aberration}`}>
            <GlassPanel radius={18} className="h-44 p-4 pt-7" {...TUNED}>
              <p className="text-xs leading-5">{LINE}</p>
            </GlassPanel>
          </Card>
          <Card label="panel control">
            <div className="panel h-44 p-4 pt-7">
              <p className="text-xs leading-5">{LINE}</p>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Card label="tuned, over a hard edge">
            <div className="relative h-44">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-400 to-emerald-400" />
              <div className="absolute top-1/2 right-0 left-0 h-1 bg-neutral-900" />
              <GlassPanel radius={18} className="absolute inset-4" {...TUNED} />
            </div>
          </Card>
          <Card label="default, over a hard edge">
            <div className="relative h-44">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-400 to-emerald-400" />
              <div className="absolute top-1/2 right-0 left-0 h-1 bg-neutral-900" />
              <GlassPanel radius={18} className="absolute inset-4" />
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

void ensureAllLanes().then(() => {
  createRoot(document.getElementById('root')!).render(<App />)
})
