'use client'

/**
 * Mounts the two on-demand dialogs only after someone asks for one (spec 16.40, SPD-003 rule 2).
 *
 * Before this host, the shell rendered `<CommandPalette />` and the notes command host rendered
 * `<QuickSwitcher />`, which put cmdk and both search UIs into the initial chunk of all 179 routes. A
 * dialog nobody has opened is not part of the first paint, so it should not be part of the first load.
 *
 * Three details make the laziness safe, and each one exists because the obvious version breaks:
 *
 * 1. **The shortcut belongs to the host until the palette is mounted.** If ⌘K lived only inside the
 *    palette, the first press on a cold load would do nothing at all — the listener would not exist
 *    yet. The host owns it, mounts the palette on the first press, and hands the shortcut over (its own
 *    listener is removed) so later presses toggle the palette exactly once.
 * 2. **A request is recorded, not only dispatched.** `requestPalette()` sets a flag the palette
 *    consumes when it mounts, so a button press during the chunk load still opens it.
 * 3. **The dialogs stay mounted once opened.** Closing and reopening must not refetch the chunk or lose
 *    the recents the dialog holds.
 */
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import {
  OPEN_PALETTE_EVENT,
  OPEN_SWITCHER_EVENT,
  requestPalette,
} from '@/lib/on-demand-dialogs'

const CommandPalette = dynamic(() => import('./CommandPalette').then((m) => m.CommandPalette), {
  ssr: false,
})

const QuickSwitcher = dynamic(
  () => import('./notes/QuickSwitcher').then((m) => m.QuickSwitcher),
  { ssr: false },
)

export function OnDemandDialogs() {
  const [paletteMounted, setPaletteMounted] = useState(false)
  const [switcherMounted, setSwitcherMounted] = useState(false)

  useEffect(() => {
    if (paletteMounted) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteMounted(true)
        requestPalette()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteMounted])

  useEffect(() => {
    const onPalette = () => setPaletteMounted(true)
    const onSwitcher = () => setSwitcherMounted(true)
    window.addEventListener(OPEN_PALETTE_EVENT, onPalette)
    window.addEventListener(OPEN_SWITCHER_EVENT, onSwitcher)
    return () => {
      window.removeEventListener(OPEN_PALETTE_EVENT, onPalette)
      window.removeEventListener(OPEN_SWITCHER_EVENT, onSwitcher)
    }
  }, [])

  return (
    <>
      {paletteMounted ? <CommandPalette /> : null}
      {switcherMounted ? <QuickSwitcher /> : null}
    </>
  )
}

export default OnDemandDialogs
