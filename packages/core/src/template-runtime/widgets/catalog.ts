import type { ValueType } from '../data-sources'
import type { WidgetEntry, WidgetProp } from './types'

const text = (labelKey: string, def: string, max = 200, multiline = false): WidgetProp => ({
  labelKey,
  def: { type: 'text', max, default: def, ...(multiline ? { multiline } : {}) },
})
const choice = (labelKey: string, options: readonly string[], def: string): WidgetProp => ({
  labelKey,
  def: { type: 'choice', options, default: def },
})
const num = (labelKey: string, min: number, max: number, def: number, step = 1): WidgetProp => ({
  labelKey,
  def: { type: 'number', min, max, step, default: def },
})

/** First-wave widgets that run without learner data: layout and content. Study widgets follow. */
export const WIDGETS: readonly WidgetEntry[] = [
  {
    kind: 'box',
    group: 'layout',
    labelKey: 'template.widget.box',
    acceptsChildren: true,
    props: {
      direction: choice('template.prop.direction', ['column', 'row'], 'column'),
      gap: num('template.prop.gap', 0, 96, 12),
    },
  },
  {
    kind: 'stack',
    group: 'layout',
    labelKey: 'template.widget.stack',
    acceptsChildren: true,
    props: { gap: num('template.prop.gap', 0, 96, 12) },
  },
  {
    kind: 'columns',
    group: 'layout',
    labelKey: 'template.widget.columns',
    acceptsChildren: true,
    props: {
      count: num('template.prop.columns', 1, 4, 2),
      gap: num('template.prop.gap', 0, 96, 12),
    },
  },
  {
    kind: 'part',
    group: 'layout',
    labelKey: 'template.widget.part',
    acceptsChildren: true,
    props: {},
  },
  {
    kind: 'divider',
    group: 'layout',
    labelKey: 'template.widget.divider',
    acceptsChildren: false,
    props: {},
  },
  {
    kind: 'spacer',
    group: 'layout',
    labelKey: 'template.widget.spacer',
    acceptsChildren: false,
    props: { size: num('template.prop.size', 4, 240, 24) },
  },
  {
    kind: 'heading',
    group: 'content',
    labelKey: 'template.widget.heading',
    acceptsChildren: false,
    props: {
      text: text('template.prop.text', 'Heading', 160),
      level: num('template.prop.level', 1, 4, 2),
    },
  },
  {
    kind: 'text',
    group: 'content',
    labelKey: 'template.widget.text',
    acceptsChildren: false,
    props: { text: text('template.prop.text', 'Write something', 4000, true) },
  },
  {
    kind: 'callout',
    group: 'content',
    labelKey: 'template.widget.callout',
    acceptsChildren: false,
    props: {
      text: text('template.prop.text', 'A short note', 600, true),
      tone: choice('template.prop.tone', ['info', 'success', 'warning'], 'info'),
    },
  },
  {
    kind: 'list',
    group: 'content',
    labelKey: 'template.widget.list',
    acceptsChildren: false,
    props: {
      items: text('template.prop.items', 'One\nTwo\nThree', 2000, true),
      ordered: { labelKey: 'template.prop.ordered', def: { type: 'boolean', default: false } },
    },
  },
  {
    kind: 'image',
    group: 'content',
    labelKey: 'template.widget.image',
    descKey: 'template.widget.image.desc',
    acceptsChildren: false,
    props: {
      alt: text('template.prop.alt', 'Describe the image', 300),
      caption: text('template.prop.caption', '', 160),
    },
  },
  {
    kind: 'quote',
    group: 'content',
    labelKey: 'template.widget.quote',
    descKey: 'template.widget.quote.desc',
    acceptsChildren: false,
    props: {
      text: text('template.prop.text', 'The quieter you become, the more you hear.', 600, true),
      source: text('template.prop.source', '', 120),
    },
  },
  {
    kind: 'link',
    group: 'content',
    labelKey: 'template.widget.link',
    descKey: 'template.widget.link.desc',
    acceptsChildren: false,
    props: {
      label: text('template.prop.label', 'Open the reading', 80),
      url: text('template.prop.url', '', 500),
    },
  },
  {
    kind: 'icon',
    group: 'content',
    labelKey: 'template.widget.icon',
    descKey: 'template.widget.icon.desc',
    acceptsChildren: false,
    props: {
      name: choice('template.prop.icon', ['spark', 'book', 'clock', 'check', 'leaf'], 'spark'),
    },
  },
  {
    kind: 'dueCount',
    group: 'study',
    labelKey: 'template.widget.dueCount',
    descKey: 'template.widget.dueCount.desc',
    acceptsChildren: false,
    learnerData: true,
    props: { caption: text('template.prop.caption', 'Cards due today', 80) },
  },
  {
    kind: 'table',
    group: 'content',
    labelKey: 'template.widget.table',
    descKey: 'template.widget.table.desc',
    acceptsChildren: false,
    props: {
      rows: text(
        'template.prop.rows',
        'Term | Meaning\nSpacing | Reviewing just before you forget',
        4000,
        true,
      ),
      header: { labelKey: 'template.prop.header', def: { type: 'boolean', default: true } },
    },
  },
  {
    kind: 'streak',
    group: 'progress',
    labelKey: 'template.widget.streak',
    descKey: 'template.widget.streak.desc',
    acceptsChildren: false,
    learnerData: true,
    props: {
      value: num('template.prop.value', 0, 3650, 0),
      caption: text('template.prop.caption', 'Day streak', 80),
    },
  },
  {
    kind: 'progressRing',
    group: 'progress',
    labelKey: 'template.widget.progressRing',
    descKey: 'template.widget.progressRing.desc',
    acceptsChildren: false,
    learnerData: true,
    props: {
      value: num('template.prop.value', 0, 100, 0),
      caption: text('template.prop.caption', 'Course progress', 80),
    },
  },
  {
    kind: 'accuracyChart',
    group: 'progress',
    labelKey: 'template.widget.accuracyChart',
    descKey: 'template.widget.accuracyChart.desc',
    acceptsChildren: false,
    learnerData: true,
    props: {
      value: num('template.prop.value', 0, 100, 0),
      caption: text('template.prop.caption', 'Accuracy', 80),
    },
  },
  {
    kind: 'heatmap',
    group: 'progress',
    labelKey: 'template.widget.heatmap',
    descKey: 'template.widget.heatmap.desc',
    acceptsChildren: false,
    learnerData: true,
    props: { caption: text('template.prop.caption', 'Study days', 80) },
  },
  {
    kind: 'examCountdown',
    group: 'progress',
    labelKey: 'template.widget.examCountdown',
    descKey: 'template.widget.examCountdown.desc',
    acceptsChildren: false,
    learnerData: true,
    props: {
      days: num('template.prop.days', 0, 3650, 0),
      caption: text('template.prop.caption', 'Days to the exam', 80),
    },
  },
  {
    kind: 'levelBadge',
    group: 'progress',
    labelKey: 'template.widget.levelBadge',
    descKey: 'template.widget.levelBadge.desc',
    acceptsChildren: false,
    learnerData: true,
    props: {
      level: num('template.prop.level', 0, 100, 0),
      caption: text('template.prop.caption', 'Level', 80),
    },
  },
  {
    kind: 'noteField',
    group: 'input',
    labelKey: 'template.widget.noteField',
    descKey: 'template.widget.noteField.desc',
    acceptsChildren: false,
    learnerInput: true,
    props: {
      prompt: text('template.prop.prompt', 'Your notes', 120),
      placeholder: text('template.prop.placeholder', 'Write here', 120),
      maxLength: num('template.prop.maxLength', 50, 5000, 2000, 50),
    },
  },
  {
    kind: 'checklist',
    group: 'input',
    labelKey: 'template.widget.checklist',
    descKey: 'template.widget.checklist.desc',
    acceptsChildren: false,
    learnerInput: true,
    props: {
      caption: text('template.prop.caption', 'Checklist', 80),
      items: text('template.prop.items', 'First step\nSecond step', 2000, true),
    },
  },
  {
    kind: 'choice',
    group: 'input',
    labelKey: 'template.widget.choice',
    descKey: 'template.widget.choice.desc',
    acceptsChildren: false,
    learnerInput: true,
    props: {
      question: text('template.prop.question', 'Pick one', 200),
      options: text('template.prop.options', 'Yes\nNo', 1000, true),
      multiple: { labelKey: 'template.prop.multiple', def: { type: 'boolean', default: false } },
    },
  },
  {
    kind: 'reflectionPrompt',
    group: 'input',
    labelKey: 'template.widget.reflectionPrompt',
    descKey: 'template.widget.reflectionPrompt.desc',
    acceptsChildren: false,
    learnerInput: true,
    props: {
      prompt: text('template.prop.prompt', 'What did you learn today?', 300),
      maxLength: num('template.prop.maxLength', 50, 5000, 2000, 50),
    },
  },
  {
    kind: 'confidenceRating',
    group: 'input',
    labelKey: 'template.widget.confidenceRating',
    descKey: 'template.widget.confidenceRating.desc',
    acceptsChildren: false,
    learnerInput: true,
    props: {
      caption: text('template.prop.caption', 'How confident are you?', 120),
      max: num('template.prop.ratingMax', 3, 10, 5),
    },
  },
  {
    kind: 'reviewButton',
    group: 'study',
    labelKey: 'template.widget.reviewButton',
    descKey: 'template.widget.reviewButton.desc',
    recordsActivity: true,
    acceptsChildren: false,
    learnerData: true,
    props: {
      label: text('template.prop.label', 'Start review', 60),
      caption: text('template.prop.caption', 'Reviews what is due', 120),
    },
  },
  {
    kind: 'deckList',
    group: 'study',
    labelKey: 'template.widget.deckList',
    descKey: 'template.widget.deckList.desc',
    acceptsChildren: false,
    learnerData: true,
    props: { caption: text('template.prop.caption', 'Your decks', 60) },
  },
  {
    kind: 'cardPreview',
    group: 'study',
    labelKey: 'template.widget.cardPreview',
    descKey: 'template.widget.cardPreview.desc',
    acceptsChildren: false,
    props: {
      front: text('template.prop.front', 'What is spaced repetition?', 200),
      back: text('template.prop.back', 'Reviewing just before you forget.', 200),
    },
  },
  {
    kind: 'studyTimer',
    group: 'study',
    labelKey: 'template.widget.studyTimer',
    descKey: 'template.widget.studyTimer.desc',
    recordsActivity: true,
    acceptsChildren: false,
    props: {
      minutes: num('template.prop.minutes', 5, 120, 25),
      caption: text('template.prop.caption', 'A quiet focus session', 120),
    },
  },
  {
    kind: 'blueprintRunner',
    group: 'study',
    labelKey: 'template.widget.blueprintRunner',
    descKey: 'template.widget.blueprintRunner.desc',
    recordsActivity: true,
    acceptsChildren: false,
    learnerData: true,
    props: {
      blueprint: text('template.prop.blueprint', '', 80),
      caption: text('template.prop.caption', 'Runs a study plan', 120),
    },
  },
  {
    kind: 'courseOutline',
    group: 'study',
    labelKey: 'template.widget.courseOutline',
    descKey: 'template.widget.courseOutline.desc',
    acceptsChildren: false,
    props: { items: text('template.prop.items', 'Lesson one\nLesson two', 2000, true) },
  },
]

const BY_KIND = new Map(WIDGETS.map((w) => [w.kind, w]))

export function getWidget(kind: string): WidgetEntry | undefined {
  return BY_KIND.get(kind)
}

/** Value for a prop, falling back to the registry default when it is missing or the wrong type. */
export function propValue(kind: string, props: Record<string, unknown>, name: string): unknown {
  const def = getWidget(kind)?.props[name]?.def
  if (!def) return props[name]
  const v = props[name]
  if (checkValue(def, v) === null && v !== undefined) return v
  return def.default
}

/** True when any node on any page is a widget that records study activity (VTB-260 rule 4). */
export function recordsStudyActivity(doc: {
  pages: readonly { root: string }[]
  nodes: Record<string, { kind: string }>
}): boolean {
  for (const node of Object.values(doc.nodes)) {
    if (getWidget(node.kind)?.recordsActivity) return true
  }
  return false
}

/**
 * Props of a widget a binding may drive, with the declared type (VTB-140).
 * A choice prop is a fixed list, so it is not bindable.
 */
export function bindableProps(kind: string): Record<string, ValueType> {
  const entry = getWidget(kind)
  const out: Record<string, ValueType> = {}
  for (const [name, prop] of Object.entries(entry?.props ?? {})) {
    if (prop.def.type === 'text') out[name] = 'text'
    else if (prop.def.type === 'number') out[name] = 'number'
    else if (prop.def.type === 'boolean') out[name] = 'boolean'
  }
  return out
}

function checkValue(def: WidgetProp['def'], v: unknown): string | null {
  switch (def.type) {
    case 'text':
      if (typeof v !== 'string') return 'must be text'
      return v.length > def.max ? `at most ${def.max} characters` : null
    case 'number':
      if (typeof v !== 'number' || !Number.isFinite(v)) return 'must be a number'
      return v < def.min || v > def.max ? `between ${def.min} and ${def.max}` : null
    case 'choice':
      return typeof v === 'string' && def.options.includes(v) ? null : 'not an allowed choice'
    case 'boolean':
      return typeof v === 'boolean' ? null : 'must be true or false'
  }
}

/** First problem in a props object, with the prop name, or null. Extra props fail (VTB-110). */
export function checkWidgetProps(kind: string, props: Record<string, unknown>): string | null {
  const w = getWidget(kind)
  if (!w) return null
  for (const [name, v] of Object.entries(props)) {
    const p = w.props[name]
    if (!p) return `${name}: not a prop of ${kind}`
    const err = checkValue(p.def, v)
    if (err) return `${name}: ${err}`
  }
  return null
}

/** Lookup for `validateTemplateDocument({ kinds })`. */
export function widgetKinds(kind: string) {
  const w = getWidget(kind)
  if (!w) return undefined
  return {
    acceptsChildren: w.acceptsChildren,
    checkProps: (props: Record<string, unknown>) => checkWidgetProps(kind, props),
  }
}

/** Default props for a freshly added widget. */
export function defaultProps(kind: string): Record<string, unknown> {
  const w = getWidget(kind)
  const out: Record<string, unknown> = {}
  if (w) for (const [k, p] of Object.entries(w.props)) out[k] = p.def.default
  return out
}
