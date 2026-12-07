/**
 * FluidGlass (ReactBits) beside our rim material, at the same size, over the same page colour.
 *
 * Why it is built this way: FluidGlass does not sample the DOM. It raymarches a glass solid in WebGL2
 * and refracts a texture it draws itself, so a frame with it "over the palette" would be a lie - the
 * canvas paints its own background. What can be compared honestly is a card-sized box of each, same
 * size, same page colour, same label, and the numbers that decide whether it can be a card at all:
 * WebGL contexts, frame time, bundle size.
 */
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import FluidGlass from './fluid/FluidGlass'
import { GlassRimSurface } from '@/components/ui/glass-rim-surface'

const params = new URLSearchParams(window.location.search)
const dark = params.get('theme') === 'dark'
if (dark) document.documentElement.classList.add('dark')

const page = dark ? '#0b0d10' : '#f7f7f8'
const ink = dark ? '#e9eaec' : '#16181b'
document.body.style.background = page

const rows = ['Research methods', 'Clinical psychology', 'Field notes', 'Archive 2024']

function Card() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 18 }}>
      {rows.map(r => (
        <div key={r} style={{ fontSize: 14, color: ink }}>
          {r}
        </div>
      ))}
    </div>
  )
}

function App() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 2500)
    return () => clearTimeout(t)
  }, [])
  const box: React.CSSProperties = { position: 'relative', width: 360, height: 220, borderRadius: 16, overflow: 'hidden' }
  return (
    <div style={{ display: 'flex', gap: 40, padding: 40, background: page, minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div>
        <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: ink, opacity: 0.6, marginBottom: 12 }}>ours (rim map)</div>
        <div style={box}>
          <GlassRimSurface radius={16} />
          <Card />
        </div>
      </div>
      <div>
        <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: ink, opacity: 0.6, marginBottom: 12 }}>FluidGlass (ReactBits)</div>
        <div style={box}>
          <FluidGlass
            text={rows.join('\n')}
            textColor={ink}
            fontFamily="Inter, system-ui, sans-serif"
            fontSize={14}
            background={page}
            shape="pill"
            size={150}
            interaction="static"
            intro={false}
            idle={false}
          />
        </div>
      </div>
      <div id="stats" style={{ fontSize: 12, color: ink, opacity: 0.7 }}>
        {ready ? 'settled' : 'settling'}
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
