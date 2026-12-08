import type { Page } from '@learning-hub/core/pages/index'
import { writeClipboardText } from '@/lib/clipboard'
import { pageLink } from '@/lib/page-navigation'
import { pagesRequest } from '@/lib/pages-api'

/** What the workspace hands over: its own guards and state setters, never a second copy of them. */
export interface PageTreeActionHost {
  pages: readonly Page[]
  workspaceId: string
  openId: string | undefined
  action: (fn: () => Promise<void>) => Promise<void>
  refresh: (scope: string) => Promise<void>
  mayLeave: () => Promise<boolean>
  openPage: (id: string) => void
  navigatePage: (id: string | null) => void
  ask: (options: { title: string; confirmLabel: string; destructive?: boolean }) => Promise<boolean>
  closeOpenPage: () => void
  setNotice: (text: string) => void
  /** Shows a failure the way `action` shows its own: the page's error line. */
  setError: (text: string) => void
  tr: (key: string, params?: Record<string, string | number>) => string
}

/**
 * The page tree's drag and drop move, rename, copy link and trash handlers (spec 04 PGS-002).
 * They call the existing move and DELETE routes; the tree has already applied the drop rules.
 * Kept out of PageWorkspace so that file only spreads the result onto <PageTree>.
 */
export function pageTreeActions(host: PageTreeActionHost) {
  const { workspaceId, tr } = host
  return {
    onMove: (id: string, parentId: string | null, index: number) =>
      void host.action(async () => {
        await pagesRequest(`pages/${id}/move`, workspaceId, 'POST', { parentId, index })
        await host.refresh(workspaceId)
        if (host.openId === id) host.openPage(id)
        host.setNotice(tr('pagesWs.moved'))
      }),
    onRename: async (id: string) => {
      if (!(await host.mayLeave())) return
      if (host.openId !== id) host.openPage(id)
      setTimeout(() => document.querySelector<HTMLInputElement>('#page-title')?.focus(), 150)
    },
    onCopyLink: (id: string) =>
      void host.action(async () => {
        const ok = await writeClipboardText(new URL(pageLink(id), window.location.origin).href)
        if (ok) host.setNotice(tr('pagesWs.copied'))
        else host.setError(tr('clipboard.copyFailed'))
      }),
    onTrash: async (id: string) => {
      const target = host.pages.find((p) => p.id === id)
      if (!target || target.locked || !(await host.mayLeave())) return
      const ok = await host.ask({
        title: tr('pagesWs.trashTitle'),
        confirmLabel: tr('pagesWs.trash'),
        destructive: true,
      })
      if (!ok) return
      void host.action(async () => {
        await pagesRequest(`pages/${id}`, workspaceId, 'DELETE')
        if (host.openId === id) {
          host.closeOpenPage()
          host.navigatePage(null)
        }
        await host.refresh(workspaceId)
        // The tree loses the page, which is also what a refresh that dropped it would look like. A
        // page moved to trash is said out loud, the way a move and a copied link already are.
        host.setNotice(tr('pagesWs.trashed'))
      })
    },
  }
}
