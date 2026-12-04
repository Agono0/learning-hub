'use client'

/** The viewport size the scene lays itself out for, read from the window and kept current. */
import { useEffect, useState } from 'react'
import { sceneLayout, type SceneLayout } from '@learning-hub/core/ambient/scene-states'

export function useSceneLayout(): SceneLayout {
  const [layout, setLayout] = useState<SceneLayout>('full')
  useEffect(() => {
    const read = () => setLayout(sceneLayout(window.innerWidth, window.innerHeight))
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return layout
}
