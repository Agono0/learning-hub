/**
 * The Coherence Priming studio mounted alone, for scripts/browser-render.mjs.
 * `?duration=8` shortens the session so completion is reachable in a test, and
 * `?silent=1` mutes the chimes. The completion callback records what the studio
 * handed back, because a priming result that never leaves the component is the
 * failure this harness exists to catch.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BreathingCoherenceStudio } from '@/components/BreathingCoherenceStudio'
import type { HrvMetrics } from '@learning-hub/core/coherence'

const params = new URLSearchParams(location.search)
const duration = Number(params.get('duration') ?? 8)
const completed: HrvMetrics[] = []
;(window as unknown as { __coherence: unknown }).__coherence = { completed }

createRoot(document.getElementById('root')!).render(
  <div style={{ padding: 16, fontFamily: 'system-ui' }}>
    <BreathingCoherenceStudio
      targetDurationSeconds={duration}
      onCompleteSession={(m) => {
        completed.push(m)
      }}
    />
  </div>,
)
