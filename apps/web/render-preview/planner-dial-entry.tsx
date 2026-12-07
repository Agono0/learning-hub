/**
 * The Planner's one-clock dial, mounted on its own for the interaction clips.
 *
 * This is the component, not a mock of it: the same file the Planner page imports, with a day of
 * sample blocks around it and a readout of the value and its tick, so a clip shows the number
 * moving with the pointer rather than a picture of a lens.
 *
 * Query: ?theme=<palette>, ?still=1 (reduced motion), ?start=<minutes since midnight>
 */
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { OneClockDial, snapToTick, type DayBlock } from '@/components/planner/OneClockDial'

const params = new URLSearchParams(window.location.search)
const theme = params.get('theme') ?? 'atelier'
document.documentElement.dataset.theme = theme
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const BLOCKS: DayBlock[] = [
  { id: 'b1', title: 'Cell structure', startMin: 9 * 60, endMin: 10 * 60 + 30 },
  { id: 'b2', title: 'Osmosis lab notes', startMin: 10 * 60 + 45, endMin: 12 * 60 },
  { id: 'b3', title: 'Mitosis diagrams', startMin: 13 * 60, endMin: 14 * 60 + 30 },
  { id: 'b4', title: 'Reading list', startMin: 16 * 60, endMin: 17 * 60 + 30 },
]

const pad2 = (n: number) => String(n).padStart(2, '0')
const clock = (min: number) => `${pad2(Math.floor(min / 60))}:${pad2(Math.round(min % 60))}`

function Harness() {
  const [valueMin, setValueMin] = useState(Number(params.get('start') ?? 9 * 60))
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-10">
      <OneClockDial
        blocks={BLOCKS}
        valueMin={valueMin}
        onChangeMin={setValueMin}
        label="Day"
      />
      <div className="flex items-baseline gap-3 font-mono text-sm" data-readout="">
        <span data-readout-value={valueMin}>value {clock(valueMin)}</span>
        <span className="text-faint" data-readout-tick={snapToTick(valueMin, 15)}>
          tick {snapToTick(valueMin, 15) / 15}
        </span>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Harness />)
