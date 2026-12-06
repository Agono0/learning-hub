'use client'

/**
 * `?direction=a|b|c` — the switch that shows a redesign direction instead of the shipped page.
 *
 * The three directions for /reading and /resurface are proposals a reader can look at; without the
 * parameter both pages render exactly as they ship. It is read from the URL rather than through
 * `useSearchParams` so the pages keep their static-render contract (a `useSearchParams` call in a
 * client page forces the whole route behind a Suspense boundary), and it resolves on mount, so the
 * server render and the first client render are the shipped page.
 */
import { useEffect, useState } from 'react'

export type DirectionKey = 'a' | 'b' | 'c'

export function useDirectionParam(): DirectionKey | null {
  const [value, setValue] = useState<DirectionKey | null>(null)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('direction')
    if (param === 'a' || param === 'b' || param === 'c') setValue(param)
  }, [])
  return value
}

/**
 * `?source=<id>` — open the shelf on one source. The reading page could not be linked to a source
 * before this: the id lived only in component state, so a link to what you were reading was
 * impossible to share or bookmark. Read the same way as the direction, after mount.
 */
export function useSourceParam(): number | null {
  const [value, setValue] = useState<number | null>(null)
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('source')
    const id = raw === null ? NaN : Number(raw)
    if (Number.isFinite(id) && id > 0) setValue(id)
  }, [])
  return value
}
