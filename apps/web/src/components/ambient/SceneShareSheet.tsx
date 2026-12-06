'use client'

/**
 * Share or import a scene (AMB-800, AMB-801): the loader.
 *
 * The sheet is opened by a click and never on first paint, which is the rule
 * `packages/core/src/perf/heavy-modules.json` states for a lazy import, so the
 * body (the sheet markup, the UI kit it draws with and the scene codec) sits
 * behind `next/dynamic` and arrives as its own chunk when someone first asks
 * for it (SPD-003 rule 2). The exported name and props stay as they were, so the
 * page that mounts the sheet does not change.
 *
 * The body stays mounted once it has been opened, as the command palette host
 * does, so closing and reopening does not refetch the chunk or lose the paste
 * box and the review list. Until the first open the loader renders nothing and
 * the route's first load does not carry the sheet.
 */
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { type Scene } from '@learning-hub/core/ambient/scene'

const SceneShareSheetBody = dynamic(
  () => import('./SceneShareSheetBody').then((m) => m.SceneShareSheetBody),
  { ssr: false },
)

export function SceneShareSheet({
  scene,
  open,
  onClose,
}: {
  scene: Scene
  open: boolean
  onClose: () => void
}) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (open) setMounted(true)
  }, [open])
  if (!mounted) return null
  return <SceneShareSheetBody scene={scene} open={open} onClose={onClose} />
}
