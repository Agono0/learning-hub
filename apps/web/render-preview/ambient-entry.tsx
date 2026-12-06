/**
 * The ambient layers on their own: SceneBackgroundView and SceneOverlays, the two components that
 * draw the scene glow and the particle shapes. They are mounted here the way
 * `ImmersiveFocusScene` mounts them (a full-bleed box), with no page around them, so a frame shows
 * the layer and nothing else.
 *
 *   ?theme=light|dark   page theme (default dark)
 *   ?bg=aurora|mesh     which background to draw
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '@/components/Providers'
import { SceneBackgroundView } from '@/components/ambient/SceneBackground'
import { SceneOverlays } from '@/components/ambient/SceneOverlays'
import { AmbientAura } from '@/components/ui/card-aura'

const params = new URLSearchParams(location.search)
const theme = params.get('theme') === 'light' ? 'light' : 'dark'
const bg = params.get('bg') === 'mesh' ? 'mesh' : 'aurora'
const layer = params.get('layer') === 'aura' ? 'aura' : 'scene'

document.documentElement.classList.toggle('dark', theme === 'dark')
document.documentElement.setAttribute('data-theme', theme === 'light' ? 'light' : 'atelier')
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
document.body.style.margin = '0'
document.documentElement.style.background = theme === 'dark' ? '#08080c' : '#f6f5f2'

const background =
  bg === 'mesh'
    ? {
        kind: 'mesh' as const,
        blobs: [
          { color: 'rgba(120,90,255,0.85)', x: 0.2, y: 0.25, radius: 0.5, at: 0 },
          { color: 'rgba(255,120,180,0.7)', x: 0.8, y: 0.3, radius: 0.45, at: 0.5 },
          { color: 'rgba(90,200,255,0.6)', x: 0.5, y: 0.85, radius: 0.55, at: 1 },
        ],
      }
    : {
        kind: 'generated' as const,
        preset: 'aurora' as const,
        seed: 7,
        params: { speed: 0.6, intensity: 0.8 },
      }

const overlays = [
  { kind: 'stars' as const, intensity: 0.7 },
  { kind: 'fireflies' as const, intensity: 0.5, wind: 0.2 },
  { kind: 'dust' as const, intensity: 0.4, wind: -0.3 },
]

createRoot(document.getElementById('root') as HTMLElement).render(
  <Providers>
    <div
      id="scene"
      style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: layer === 'aura' ? 'transparent' : '#000' }}
    >
      {layer === 'aura' ? (
        <AmbientAura />
      ) : (
        <>
          <SceneBackgroundView background={background} onlineScenesEnabled={false} />
          <SceneOverlays overlays={overlays} />
        </>
      )}
    </div>
  </Providers>,
)
