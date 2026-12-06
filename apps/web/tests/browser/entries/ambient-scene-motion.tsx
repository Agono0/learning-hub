/**
 * The ambient scene layers for scripts/browser-render.mjs: SceneBackgroundView and SceneOverlays
 * mounted on one stage, with the scene settable from the page so a step can swap the background
 * and change the overlay list. No server and no transport: both components are pure rendering.
 */
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { SceneBackground, SceneOverlay } from '@learning-hub/core/ambient/scene'
import { SceneBackgroundView } from '../../../src/components/ambient/SceneBackground'
import { SceneOverlays } from '../../../src/components/ambient/SceneOverlays'

declare global {
  interface Window {
    setScene: (next: { background?: SceneBackground; overlays?: SceneOverlay[] }) => void
  }
}

const first: SceneBackground = {
  kind: 'gradient',
  angleDeg: 180,
  stops: [
    { color: '#10202f', at: 0 },
    { color: '#2c4a63', at: 1 },
  ],
}

function Stage() {
  const [background, setBackground] = useState<SceneBackground>(first)
  const [overlays, setOverlays] = useState<SceneOverlay[]>([])
  window.setScene = (next) => {
    if (next.background) setBackground(next.background)
    if (next.overlays) setOverlays(next.overlays)
  }
  return (
    <div id="stage" style={{ position: 'relative', width: '100%', height: '100vh' }}>
      <SceneBackgroundView background={background} />
      <SceneOverlays overlays={overlays} />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Stage />)
