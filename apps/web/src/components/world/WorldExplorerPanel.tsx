'use client'

import React from 'react'
import { Button, Callout, Panel } from '@/ui'
import { WORLD_LANDMARKS, findLandmark, type LandmarkId } from '@/lib/three/WorldLandmarkModel'
import { useAppTranslator } from '@/lib/use-app-translator'
import './world-lane-catalogs'

export interface WorldExplorerPanelProps {
  selected: LandmarkId | null
  status: 'loading' | 'ready' | 'unavailable'
  onSelect: (id: LandmarkId) => void
  onFocus: (id: LandmarkId) => void
  onReset: () => void
}

/** Navigation stays usable without WebGL. Selecting and visiting are separate actions. */
export function WorldExplorerPanel({
  selected,
  status,
  onSelect,
  onFocus,
  onReset,
}: WorldExplorerPanelProps) {
  const { t } = useAppTranslator()
  const landmark = findLandmark(selected)
  return (
    <Panel title="Discover the island" data-testid="world-explorer">
      <p className="text-sm text-secondary">
        Visit a study landmark in 3D, or open its destination below. Looking around never starts a
        study session or awards coins.
      </p>
      {status === 'loading' && (
        <p role="status" className="text-sm text-faint">
          Preparing the island. Destination links work while it loads.
        </p>
      )}
      {status === 'unavailable' && (
        <Callout tone="neutral">
          3D is unavailable here. You can still choose a landmark and open its study destination.
        </Callout>
      )}
      <div className="grid gap-2" role="group" aria-label={t('c4.scene.landmarks')}>
        {WORLD_LANDMARKS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => onSelect(item.id)}
            className="min-h-11 rounded-xl border border-(--glass-border) p-3 text-start text-sm hover:bg-(--hub-surface-hover) focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span className="block font-semibold">{item.name}</span>
            <span className="text-secondary">{item.activity}</span>
          </button>
        ))}
      </div>
      {landmark ? (
        <div
          className="space-y-3 rounded-xl border border-(--glass-border) p-3"
          aria-label={t('c4.scene.selectedLandmark')}
        >
          <h3 className="font-semibold">{landmark.name}</h3>
          <p className="text-sm text-secondary">{landmark.description}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={status !== 'ready'}
              onClick={() => onFocus(landmark.id)}
            >
              Focus in world
            </Button>
            <a className="btn inline-flex min-h-11 items-center" href={landmark.href}>
              {landmark.linkLabel}
            </a>
          </div>
          <p className="text-xs text-faint">
            The destination opens only when you choose the link. No progress, deadline, timer or
            balance changes here.
          </p>
        </div>
      ) : (
        <p className="text-sm text-faint">
          Choose a landmark to see its destination. You can also click its visible structure on the
          island.
        </p>
      )}
      <Button variant="ghost" onClick={onReset} disabled={!landmark}>
        Reset island view
      </Button>
      <details className="text-sm text-secondary">
        <summary className="min-h-11 cursor-pointer py-3">Island controls</summary>
        <ul className="list-disc space-y-1 ps-5">
          <li>Orbit mode: drag to look around; a drag does not select a landmark.</li>
          <li>Choose Focus in world to frame a landmark without moving your scholar.</li>
          <li>
            Third-person: W/S moves, A/D turns. Movement returns from a landmark view to your
            scholar.
          </li>
          <li>
            Typing in a form does not move the scholar. Reset returns the camera to the current view
            mode.
          </li>
        </ul>
      </details>
    </Panel>
  )
}
