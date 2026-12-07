// Motion: route wrapper only; PageCanvas registers pages.canvas through @/motion.
import { CanvasWorkspace } from '@/components/pages/CanvasWorkspace'
import { PageCanvas } from '@/components/pages/PageCanvas'

/**
 * The canvas route carries both canvases: the page canvas (a page's blocks at the width and
 * direction it keeps, with its outline) and, below it, the freeform JSON canvas editor.
 */
export default function Canvases() {
  return (
    <>
      <PageCanvas />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <hr className="my-6 border-neutral-200 dark:border-neutral-700" />
      </div>
      <CanvasWorkspace showBack={false} />
    </>
  )
}
