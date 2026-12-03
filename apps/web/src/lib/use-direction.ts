'use client'

/**
 * The reading direction of the document, for widgets that have to move the way
 * the reader reads (spec 13 LAN-003).
 *
 * `<html dir>` is the single source of truth: `locale-init.ts` sets it before
 * first paint and `LocaleBootstrap` keeps it current, so a component never has
 * to guess from its own text or read `getComputedStyle` at event time. Reading
 * it here means one observer for the whole tree instead of one per widget, and
 * a live language switch re-renders every consumer.
 */

import { useEffect, useState } from 'react'
import type { TextDirection } from '@learning-hub/core/i18n/direction-rules'

/** The direction carried by a document's root element. Anything unknown means ltr. */
export function directionOf(
  doc: { documentElement?: { dir?: string | null } | null } | null | undefined,
): TextDirection {
  return doc?.documentElement?.dir === 'rtl' ? 'rtl' : 'ltr'
}

/** Reads the current direction. Safe on the server, where there is no document. */
export function readDirection(): TextDirection {
  return typeof document === 'undefined' ? 'ltr' : directionOf(document)
}

/**
 * Subscribes to the document's direction. Starts at ltr so the server render and
 * the first client render agree, then settles on the real value in an effect.
 */
export function useDocumentDirection(): TextDirection {
  const [direction, setDirection] = useState<TextDirection>('ltr')

  useEffect(() => {
    const sync = () => setDirection(readDirection())
    sync()
    const root = document.documentElement
    const observer = new MutationObserver(sync)
    observer.observe(root, { attributes: true, attributeFilter: ['dir'] })
    return () => observer.disconnect()
  }, [])

  return direction
}

/** True while the interface reads right to left. */
export function useIsRtl(): boolean {
  return useDocumentDirection() === 'rtl'
}
