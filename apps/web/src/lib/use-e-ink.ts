'use client'

import { useEffect, useState } from 'react'

/** The world is a still page on e-ink until the reader turns the scene on (spec 07/MKT-39501). */
export function showStillWorld(isEInk: boolean, sceneOn: boolean): boolean {
  return isEInk && !sceneOn
}

/** True while the e-ink theme class is on the document; follows theme changes. */
export function useEInk(): boolean {
  const [isEInk, setIsEInk] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    const read = () => setIsEInk(root.classList.contains('theme-e-ink'))
    read()
    const observer = new MutationObserver(read)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return isEInk
}
