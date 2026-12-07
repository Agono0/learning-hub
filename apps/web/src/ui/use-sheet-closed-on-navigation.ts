'use client'
/**
 * The phone sheet's open state, with a navigation closing it in the render that first sees the new
 * route.
 *
 * The render that first sees a new route already knows the sheet belonged to the old one, so it
 * closes there instead of in an effect that watches `pathname`: an effect would leave the old
 * route's sheet on screen for a frame, and `pathname` is a change signal here, not a value the close
 * reads. It lives in its own module so the behaviour has a render test: the shell is not mountable
 * without the router, the query client and the sync hooks, and a test that mocks all of those would
 * prove less than one that mounts this.
 */
import { useState } from 'react'

export function useSheetClosedOnNavigation(pathname: string | null) {
  const [sheet, setSheet] = useState<{ open: boolean; at: string | null }>({
    open: false,
    at: pathname,
  })
  if (sheet.open && sheet.at !== pathname) setSheet({ open: false, at: pathname })
  return {
    open: sheet.open,
    setOpen: (open: boolean) => setSheet({ open, at: pathname }),
  }
}
