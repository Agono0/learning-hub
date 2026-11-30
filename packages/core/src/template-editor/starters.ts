/** Starter templates (VTB-260): built from the same commands a creator uses, so they are valid by construction. */
import { parseTemplateDocument, type TemplateDocument } from '../template-doc'
import { defaultProps } from '../template-runtime/widgets'
import { newNodeId } from '../template-doc/schema'

export type StarterId = 'blank' | 'review-dashboard' | 'subject-hub' | 'exam-plan'
export const STARTERS: readonly {
  id: StarterId
  titleKey: string
  descKey: string
  /** Widget kinds the starter uses, so the chooser can say what it does (VTB-260 rule 3). */
  uses: readonly string[]
}[] = [
  {
    id: 'blank',
    titleKey: 'template.starter.blank',
    descKey: 'template.starter.blank.desc',
    uses: [],
  },
  {
    id: 'review-dashboard',
    titleKey: 'template.starter.review',
    descKey: 'template.starter.review.desc',
    uses: ['dueCount', 'reviewButton'],
  },
  {
    id: 'subject-hub',
    titleKey: 'template.starter.subjectHub',
    descKey: 'template.starter.subjectHub.desc',
    uses: ['deckList', 'cardPreview', 'reviewButton'],
  },
  {
    id: 'exam-plan',
    titleKey: 'template.starter.examPlan',
    descKey: 'template.starter.examPlan.desc',
    uses: ['studyTimer', 'blueprintRunner', 'courseOutline'],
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
    add('reviewButton', { label: 'Start review' })
    add('callout', { text: 'Ten calm minutes beat an hour you dread.', tone: 'info' })
    add('text', { text: 'Add your own notes here.' }, 'open')
  }
  if (id === 'subject-hub') {
    add('heading', { text: title, level: 1 })
    add('text', { text: 'What this subject covers, in your own words.' }, 'open')
    add('deckList', { caption: 'Decks in this subject' })
    add('cardPreview', {})
    add('reviewButton', { label: 'Review this subject' })
  }
  if (id === 'exam-plan') {
    add('heading', { text: title, level: 1 })
    add('studyTimer', { minutes: 25, caption: 'One calm block at a time' })
    add('blueprintRunner', { blueprint: '', caption: 'Runs your exam plan' })
    add('courseOutline', {
      items: 'Week one: the basics\nWeek two: practice\nWeek three: past papers',
    })
    add('callout', { text: 'Plan the work, then trust the plan.', tone: 'info' })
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
      { id: 'desktop', label: 'Desktop', condition: { type: 'minWidth', px: 1080 } },
    ],
  })
  if (!r.ok) throw new Error('starter template failed validation: ' + JSON.stringify(r.issues))
  return r.doc
}
