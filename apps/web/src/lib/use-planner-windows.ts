'use client'

/**
 * The exam windows this device knows (spec 08.05, AMB-506), read once on mount and written back on
 * every change. Kept here rather than in the page so the editor and the badge read the same list, and
 * so the move to a server row is one file plus a route.
 */
import { useCallback, useEffect, useState } from 'react'
import { type PlanWindow } from '@learning-hub/core/planner/windows'
import { readWindows, writeWindows } from './planner-day'

export function usePlannerWindows(): [PlanWindow[], (next: PlanWindow[]) => void] {
  const [windows, setWindows] = useState<PlanWindow[]>([])

  useEffect(() => {
    setWindows(readWindows())
  }, [])

  const save = useCallback((next: PlanWindow[]) => {
    setWindows(next)
    writeWindows(next)
  }, [])

  return [windows, save]
}
