import { PageWorkspace } from '@/components/pages/PageWorkspace'

/**
 * The pages list, at the root of the family that holds the page screens.
 *
 * `/pages/aliases`, `/pages/canvas`, `/pages/designer`, `/pages/print` and `/pages/trash` are the
 * internal page screens, and this root is the list they belong to. It is the same screen `/p`
 * renders: `/p/<slug>` is the published address space, so a page titled "canvas" is served there
 * and never shadowed by a screen of ours (see `tests/pages-static-routes.test.ts`).
 */
export default function Pages() {
  return <PageWorkspace />
}
