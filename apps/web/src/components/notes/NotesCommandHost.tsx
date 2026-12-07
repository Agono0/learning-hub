'use client'

/**
 * Mounted once in the AppShell. It (1) starts the global hotkey listener,
 * (2) renders the quick switcher, and (3) registers the notes commands the
 * app shell itself can serve (create, daily note, graph, vault search,
 * back/forward). Editor-bound commands (rename, fold, split...) are
 * registered by the editor lanes through `commandBus.register`.
 */
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { commandBus } from '@/lib/command-bus'
import { readDeviceStorage } from '@/lib/device-storage'
import { useHotkeys } from '@/lib/use-hotkeys'
import { pagesRequest } from '@/lib/pages-api'
import {
  createPageLink,
  openDailyLink,
  openPeriodicLink,
  resolveWorkspaceId,
} from '@/lib/notes-actions'
import { PERIODIC_KINDS } from '@learning-hub/core/note-system/index'
import { openCommandPalette, requestSwitcher } from '@/lib/on-demand-dialogs'
import { ChordIndicator } from './ChordIndicator'

const WORKSPACE_KEY = 'pages-active-workspace'

export function NotesCommandHost() {
  const router = useRouter()
  useHotkeys()

  useEffect(() => {
    const workspace = () =>
      resolveWorkspaceId(pagesRequest, readDeviceStorage(WORKSPACE_KEY))
    const offs = [
      commandBus.register('notes.create', async () => {
        const link = await createPageLink(pagesRequest, await workspace(), '')
        if (link) router.push(link)
        else return false
      }),
      commandBus.register('notes.daily.open', async () => {
        const link = await openDailyLink(
          pagesRequest,
          await workspace(),
          new Date(),
          navigator.language,
        )
        if (link) router.push(link)
        else return false
      }),
      // Weekly, monthly, quarterly and yearly notes: one command per kind.
      ...PERIODIC_KINDS.map((kind) =>
        commandBus.register(`notes.periodic.${kind}.open`, async () => {
          const link = await openPeriodicLink(
            pagesRequest,
            await workspace(),
            kind,
            new Date(),
            navigator.language,
          )
          if (link) router.push(link)
          else return false
        }),
      ),
      commandBus.register('notes.quick-switcher.open', () => requestSwitcher()),
      commandBus.register('notes.graph.open', () => router.push('/notes/graph')),
      commandBus.register('notes.search.vault', () => openCommandPalette()),
      commandBus.register('notes.hotkeys.open', () => router.push('/settings#hotkeys')),
      commandBus.register('notes.back', () => window.history.back()),
      commandBus.register('notes.forward', () => window.history.forward()),
    ]
    return () => offs.forEach((off) => off())
  }, [router])

  return (
    <>
      <ChordIndicator />
    </>
  )
}

export default NotesCommandHost
