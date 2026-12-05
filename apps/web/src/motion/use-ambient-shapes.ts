'use client'

/**
 * Whether the page-level shape field should render.
 *
 * The field is mounted once, in the root layout, as a sibling of the page rather than inside it, so
 * a page that has nothing for the shapes to sit behind cannot stop it by rendering differently. It
 * says so here instead, and `ShapeField` stops rendering altogether: no element, not a hidden one.
 *
 * Keyed by owner rather than one boolean, because two components on the same page (the page and the
 * list inside it) can each withdraw for their own reason without clearing the other's.
 */
import { useEffect } from 'react'

const hiddenBy = new Set<string>()
const listeners = new Set<() => void>()

export function setAmbientShapesHidden(owner: string, hidden: boolean): void {
  if (hidden === hiddenBy.has(owner)) return
  if (hidden) hiddenBy.add(owner)
  else hiddenBy.delete(owner)
  for (const listener of listeners) listener()
}

export function subscribeAmbientShapes(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function ambientShapesHidden(): boolean {
  return hiddenBy.size > 0
}

/** Withdraw the shape field while `hidden`, and put it back on unmount or when `hidden` clears. */
export function useHideAmbientShapes(owner: string, hidden: boolean): void {
  useEffect(() => {
    setAmbientShapesHidden(owner, hidden)
    return () => setAmbientShapesHidden(owner, false)
  }, [owner, hidden])
}
