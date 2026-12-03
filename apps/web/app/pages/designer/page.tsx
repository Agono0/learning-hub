// Motion: route wrapper only; PageDesigner registers pages.designer through @/motion.
import { PageDesigner } from '@/components/pages/designer/PageDesigner'

/**
 * The page designer: one page drawn from its block tree, with the block kinds, the page chrome and
 * the selection, find and outline controls around it.
 */
export default function Designer() {
  return <PageDesigner />
}
