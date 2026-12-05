/**
 * The Coherence Priming studio mounted alone, for scripts/browser-render.mjs.
 * `?duration=8` shortens the session so completion is reachable in a test, and
 * `?silent=1` mutes the chimes. The studio runs a pacer and reports nothing: it has
 * no heart-rate signal, so there is no result to hand back.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BreathingCoherenceStudio } from '@/components/coherence/BreathingCoherenceStudio'
const params = new URLSearchParams(location.search)
const duration = Number(params.get('duration') ?? 8)

createRoot(document.getElementById('root')!).render(
  <div style={{ padding: 16, fontFamily: 'system-ui' }}>
    <BreathingCoherenceStudio targetDurationSeconds={duration} />
  </div>,
)
