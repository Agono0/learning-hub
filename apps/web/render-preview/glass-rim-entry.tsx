/**
 * Bench for the rounded-rect rim map (src/components/ui/glass-rim-map.ts): the pane that the library's
 * capsule map cannot bend. Bars over the backdrop make a bend visible and "no bend" equally visible.
 */
import React, { useEffect, useId, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { buildRimMapDataUrl, buildRimFilterSvg } from '@/components/ui/glass-rim-map'

const BARS: React.CSSProperties = {
  backgroundImage: 'repeating-linear-gradient(90deg, #0b0b0b 0 8px, #f5f5f5 8px 16px)',
}

function RimPane({ w, h, radius, band, gain, frost, tint }: {
  w: number; h: number; radius: number; band: number; gain: number; frost: number; tint: number
}) {
  const id = useId().replace(/:/g, '')
  const ref = useRef<HTMLDivElement>(null)
  const [svg, setSvg] = useState('')
  useEffect(() => {
    const mapUrl = buildRimMapDataUrl({ width: w, height: h, radius, band, gain })
    setSvg(buildRimFilterSvg({ id: `rim-${id}`, mapUrl, width: w, height: h, gain, frost }))
  }, [w, h, radius, band, gain, frost, id])
  return (
    <div
      ref={ref}
      data-refract={svg ? 'true' : 'false'}
      style={{
        width: w, height: h, borderRadius: radius,
        backgroundColor: `rgb(255 255 255 / ${tint})`,
        backdropFilter: svg ? `url(#rim-${id})` : undefined,
        WebkitBackdropFilter: svg ? `url(#rim-${id})` : undefined,
        position: 'relative', overflow: 'hidden',
        boxShadow: '0 12px 40px rgb(0 0 0 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.5)',
      }}
    >
      {svg ? <span aria-hidden style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: svg }} /> : null}
    </div>
  )
}

function Bench() {
  return (
    <div style={{ ...BARS, minHeight: '100vh', padding: 20, display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ font: '11px ui-monospace, monospace', color: '#111', width: 210 }}>r16 band14 gain10</span>
        <RimPane w={342} h={124} radius={16} band={14} gain={10} frost={8} tint={0.14} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ font: '11px ui-monospace, monospace', color: '#111', width: 210 }}>r16 band24 gain18</span>
        <RimPane w={342} h={124} radius={16} band={24} gain={18} frost={8} tint={0.14} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ font: '11px ui-monospace, monospace', color: '#111', width: 210 }}>r24 band24 gain18 (card)</span>
        <RimPane w={342} h={220} radius={24} band={24} gain={18} frost={8} tint={0.14} />
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Bench />)
