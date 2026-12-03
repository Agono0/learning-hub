'use client'

/**
 * A small device-local store for a JSON value (unit T7 panels): the ambient face settings, the
 * resume shelf and the excerpt library. The value is parsed through the caller's reader on every
 * load, so a stale or hand-edited value falls back to the reader's empty value instead of
 * crashing the page.
 */

import { useCallback, useEffect, useState } from 'react'

export function useLocalJson<T>(
  key: string,
  read: (raw: unknown) => T,
): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(() => read(null))
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let raw: unknown = null
    try {
      const text = window.localStorage.getItem(key)
      raw = text ? JSON.parse(text) : null
    } catch {
      raw = null
    }
    setValue(read(raw))
    setLoaded(true)
    // `read` is a module-level function in every caller
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved))
        } catch {
          // storage full or blocked: the value still lives in memory for this visit
        }
        return resolved
      })
    },
    [key],
  )

  return [value, update, loaded]
}
