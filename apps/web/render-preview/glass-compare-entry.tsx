/**
 * Measurement frame: the capsule and the rim panel, each over hard bars and over the real /access
 * page, at one size and one lighting. No captions beyond a number: the question is what the two
 * materials look like on the same backdrop, not which one this file prefers.
 *
 * The page backdrop is a screenshot of the real page at the same crop for both page cells, so the
 * only difference between them is the material.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LiquidGlass } from '@/components/ui/liquid-glass'
import { GlassRimSurface } from '@/components/ui/glass-rim-surface'

const W = 358, H = 491
const BARS: React.CSSProperties = {
  backgroundImage: 'repeating-linear-gradient(90deg, #0b0b0b 0 8px, #f5f5f5 8px 16px)',
}
const PAGE: React.CSSProperties = {
  backgroundImage: 'url(page-slice.png)',
  backgroundSize: `${W}px ${H}px`,
  backgroundRepeat: 'no-repeat',
}

function Cell({ n, backdrop, material }: { n: number; backdrop: React.CSSProperties; material: 'capsule' | 'rim' }) {
  return (
    <div style={{ position: 'relative', width: W, height: H, ...backdrop }}>
      {material === 'capsule' ? (
        <LiquidGlass
          radius={H / 2}
          bevelDepth={37}
          scale={48}
          aberration={14}
          frost={8}
          tint={0.14}
          style={{ position: 'absolute', inset: 0, width: W, height: H, borderRadius: H / 2,
                   boxShadow: '0 12px 40px rgb(0 0 0 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.5)' }}
        />
      ) : (
        <div style={{ position: 'absolute', inset: 0, borderRadius: 24, overflow: 'hidden',
                      boxShadow: '0 12px 40px rgb(0 0 0 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.5)' }}>
          {/* The rim surface takes the lens's own parameterisation now: `bevel` is a fraction of the
              shorter side, not a px band, and the displacement is `refraction`, a multiplier, not a px
              gain. 14px on this 358px cell is 0.039, and 1.15 is the shipped refraction, so this cell
              measures the material the app actually paints rather than the old band/gain bench. */}
          <GlassRimSurface radius={24} tint={0.14} bevel={14 / Math.min(W, H)} refraction={1.15} frost={8} />
        </div>
      )}
      <span style={{ position: 'absolute', left: 8, bottom: 6, font: '11px ui-monospace, monospace', color: '#111' }}>{n}</span>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <div style={{ padding: 20, display: 'grid', gridTemplateColumns: `${W}px ${W}px`, gap: 20, background: '#d8d8d8' }}>
    <Cell n={1} backdrop={BARS} material="capsule" />
    <Cell n={2} backdrop={PAGE} material="capsule" />
    <Cell n={3} backdrop={BARS} material="rim" />
    <Cell n={4} backdrop={PAGE} material="rim" />
  </div>,
)
