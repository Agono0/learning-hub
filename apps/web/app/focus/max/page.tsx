'use client'

/**
 * Max Focus, on its own surface.
 *
 * It was a tab beside "Start 25 minutes", which asked a person to choose between two products
 * before they had used either. It is not a mode of the focus page: it is a precommit form with
 * acknowledgements, a device lock and a different history, so it gets the URL and the Focus page
 * keeps one job. `FocusScreen` is the same component, told which surface it is on.
 */
import { FocusScreen } from '../page'

export default function MaxFocusPage() {
  return <FocusScreen mode="max" />
}
