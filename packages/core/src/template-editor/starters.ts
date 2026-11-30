/** Starter templates (VTB-260): built from the same commands a creator uses, so they are valid by construction. */
import { parseTemplateDocument, type TemplateDocument } from '../template-doc'
import { defaultProps } from '../template-runtime/widgets'
import { newNodeId } from '../template-doc/schema'

export type StarterId = 'blank' | 'review-dashboard'
export const STARTERS: readonly { id: StarterId; titleKey: string; descKey: string }[] = [
  { id: 'blank', titleKey: 'template.starter.blank', descKey: 'template.starter.blank.desc' },
  {
    id: 'review-dashboard',
    titleKey: 'template.starter.review',
    descKey: 'template.starter.review.desc',
  },
]

export function createStarter(
  id: StarterId,
  title: string,
  random: () => number = Math.random,
): TemplateDocument {
  const rootId = newNodeId(random)
  const nodes: Record<string, unknown> = {
    [rootId]: { id: rootId, kind: 'stack', props: defaultProps('stack'), lock: 'locked' },
  }
  const children: string[] = []
  const add = (kind: string, props: Record<string, unknown>, lock = 'locked') => {
    const nid = newNodeId(random)
    nodes[nid] = { id: nid, kind, props: { ...defaultProps(kind), ...props }, lock }
    children.push(nid)
  }
  if (id === 'review-dashboard') {
    add('heading', { text: title, level: 1 })
    add('dueCount', { caption: 'Cards due today' })
    add('callout', { text: 'Ten calm minutes beat an hour you dread.', tone: 'info' })
    add('text', { text: 'Add your own notes here.' }, 'open')
  }
  ;(nodes[rootId] as { children?: string[] }).children = children
  const r = parseTemplateDocument({
    schema: 1,
    templateId: newNodeId(random),
    title,
    pages: [{ id: 'main', title, root: rootId }],
    nodes,
    breakpoints: [
      { id: 'base', label: 'Phone', condition: { type: 'none' } },
      { id: 'tablet', label: 'Tablet', condition: { type: 'minWidth', px: 720 } },
    ],
  })
  if (!r.ok) throw new Error('starter template failed validation: ' + JSON.stringify(r.issues))
  return r.doc
}
