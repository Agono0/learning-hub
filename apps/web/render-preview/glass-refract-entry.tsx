/**
 * Bevel sweep at radius 16 (what our cards and the palette use), plus the demo's own pairing as a
 * reference row. One input changed per row over hard-edged bars: the body either bends or it does
 * not, and the difference is visible without measuring.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LiquidGlass } from '@/components/ui/liquid-glass'

const BARS: React.CSSProperties = {
  backgroundImage: 'repeating-linear-gradient(90deg, #0b0b0b 0 8px, #f5f5f5 8px 16px)',
}
const W = 342, H = 124

function Pane({ label, radius, bevel, reference }: { label: string; radius: number; bevel: number; reference?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ font: '11px ui-monospace, monospace', color: '#111', width: 150 }}>{label}</span>
      <LiquidGlass radius={radius} bevelDepth={bevel} scale={48} aberration={14} frost={0.4} tint={0.12}
        className={reference ? 'shadow-[0_12px_40px_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.5)]' : undefined}
        style={{ width: W, height: H, outline: reference ? '2px solid #1d4ed8' : undefined }} />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <div style={{ ...BARS, minHeight: '100vh', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
    <Pane label="reference  r62 / bevel 37" radius={62} bevel={37} reference />
    <Pane label="r16 / bevel 6" radius={16} bevel={6} />
    <Pane label="r16 / bevel 10" radius={16} bevel={10} />
    <Pane label="r16 / bevel 14" radius={16} bevel={14} />
    <Pane label="r16 / bevel 20" radius={16} bevel={20} />
    <Pane label="r16 / bevel 28" radius={16} bevel={28} />
  </div>,
)
