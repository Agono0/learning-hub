/** Bevel sweep at fixed radius, and radius sweep at fixed bevel, over hard-edged bars. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LiquidGlass } from '@/components/ui/liquid-glass'

const BARS: React.CSSProperties = {
  backgroundImage: 'repeating-linear-gradient(90deg, #0b0b0b 0 8px, #f5f5f5 8px 16px)',
}
const W = 342, H = 124

function Pane({ radius, bevel }: { radius: number; bevel: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ font: '11px ui-monospace, monospace', color: '#111', width: 104 }}>
        r {radius} / bevel {bevel}
      </span>
      <LiquidGlass radius={radius} bevelDepth={bevel} scale={48} aberration={14} frost={0.4} tint={0.12}
        className="shadow-[0_12px_40px_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.5)]"
        style={{ width: W, height: H }} />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <div style={{ ...BARS, minHeight: '100vh', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
    <Pane radius={62} bevel={14} />
    <Pane radius={62} bevel={37} />
    <Pane radius={62} bevel={62} />
    <Pane radius={16} bevel={8} />
    <Pane radius={16} bevel={16} />
    <Pane radius={16} bevel={37} />
  </div>,
)
