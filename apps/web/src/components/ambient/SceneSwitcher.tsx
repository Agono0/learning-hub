'use client'

/**
 * Scene switcher (AMB-001.3, AMB-046): the loader.
 *
 * The switcher is opened by a click and never on the scene screen's first paint,
 * which is the rule `packages/core/src/perf/heavy-modules.json` states for a lazy
 * import, so the list and its live thumbnails sit behind `next/dynamic` and
 * arrive as their own chunk (SPD-003 rule 2). The exported name and props stay as
 * they were, so the page that mounts the switcher does not change.
 */
import dynamic from 'next/dynamic'
import { type Scene } from '@learning-hub/core/ambient/scene'

const SceneSwitcherBody = dynamic(
  () => import('./SceneSwitcherBody').then((m) => m.SceneSwitcherBody),
  { ssr: false },
)

export function SceneSwitcher({
  currentId,
  onSelect,
  className = '',
}: {
  currentId?: string
  onSelect: (scene: Scene) => void
  className?: string
}) {
  return <SceneSwitcherBody currentId={currentId} onSelect={onSelect} className={className} />
}
