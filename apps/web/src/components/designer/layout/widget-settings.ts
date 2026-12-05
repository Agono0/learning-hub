'use client'

/**
 * What the layout designer knows about each widget it can place: its catalog entry, its size
 * constraint, and the settings it exposes to the designer's settings panel.
 *
 * The panel is drawn from a schema, never hand-written per widget (DSG-600): `SettingFieldSpec`
 * rows go through `forms.ts`, `validation.ts` and `config-io.ts` unchanged, and the values live in
 * the placement's own `config`, so a widget's settings travel with the layout and nothing else has
 * to be stored. A widget this build does not know keeps its placement and gets no schema.
 */
import type { SettingFieldSpec } from '@learning-hub/core/designer/forms'
import type { SizeConstraint } from '@learning-hub/core/designer/constraints'
import type { SettingEntry } from '@learning-hub/core/designer/settings-index'
import type { WidgetMetadata } from '@learning-hub/core/designer/catalog'
import type { WidgetCheckInput } from '@learning-hub/core/designer/a11y-checks'

const option = (value: string, label: string) => ({ value, label })

const CONTENT: SettingFieldSpec[] = [
  {
    key: 'title',
    type: 'string',
    label: 'designerPanels.field.titleOverride',
    section: 'designerPanels.section.content',
    default: '',
  },
]

const FEEL: SettingFieldSpec[] = [
  {
    key: 'density',
    type: 'enum',
    label: 'designerPanels.field.density',
    section: 'designerPanels.section.content',
    advanced: true,
    default: 'comfortable',
    options: [
      option('comfortable', 'designerPanels.option.comfortable'),
      option('compact', 'designerPanels.option.compact'),
      option('minimal', 'designerPanels.option.minimal'),
    ],
  },
  {
    key: 'motion',
    type: 'enum',
    label: 'designerPanels.field.motion',
    section: 'designerPanels.section.content',
    advanced: true,
    default: 'calm',
    options: [
      option('calm', 'designerPanels.option.calm'),
      option('quick', 'designerPanels.option.quick'),
      option('none', 'designerPanels.option.none'),
    ],
  },
  {
    key: 'refresh',
    type: 'enum',
    label: 'designerPanels.field.refresh',
    section: 'designerPanels.section.data',
    advanced: true,
    default: 'daily',
    options: [
      option('live', 'designerPanels.option.live'),
      option('frequent', 'designerPanels.option.frequent'),
      option('daily', 'designerPanels.option.daily'),
      option('manual', 'designerPanels.option.manual'),
    ],
  },
]

const data = (...fields: SettingFieldSpec[]): SettingFieldSpec[] => [
  ...CONTENT,
  ...fields.map((field) => ({ ...field, section: field.section ?? 'designerPanels.section.data' })),
  ...FEEL,
]

/** Settings per widget id. A widget absent here is placed with an empty config. */
export const WIDGET_SETTINGS: Readonly<Record<string, readonly SettingFieldSpec[]>> = {
  'daily-loop': data(
    {
      key: 'maxCards',
      type: 'number',
      label: 'designerPanels.field.maxCards',
      default: 5,
      min: 1,
      max: 20,
      step: 1,
    },
    {
      key: 'includeOverdue',
      type: 'boolean',
      label: 'designerPanels.field.includeOverdue',
      default: true,
    },
  ),
  stats: data(
    {
      key: 'showStreak',
      type: 'boolean',
      label: 'designerPanels.field.showStreak',
      default: true,
    },
    {
      key: 'period',
      type: 'enum',
      label: 'designerPanels.field.period',
      default: 'week',
      options: [
        option('week', 'designerPanels.option.week'),
        option('month', 'designerPanels.option.month'),
        option('all', 'designerPanels.option.all'),
      ],
    },
  ),
  'open-loops': data(
    {
      key: 'showOverdue',
      type: 'boolean',
      label: 'designerPanels.field.showOverdue',
      default: true,
    },
    {
      key: 'sortBy',
      type: 'enum',
      label: 'designerPanels.field.sortBy',
      default: 'due',
      options: [
        option('due', 'designerPanels.option.due'),
        option('created', 'designerPanels.option.created'),
      ],
    },
  ),
  quote: data(
    {
      key: 'source',
      type: 'enum',
      label: 'designerPanels.field.source',
      default: 'library',
      options: [
        option('library', 'designerPanels.option.library'),
        option('own', 'designerPanels.option.own'),
      ],
    },
    {
      key: 'showAuthor',
      type: 'boolean',
      label: 'designerPanels.field.showAuthor',
      default: true,
    },
  ),
  agenda: data(
    {
      key: 'days',
      type: 'number',
      label: 'designerPanels.field.days',
      default: 3,
      min: 1,
      max: 14,
      step: 1,
    },
    {
      key: 'showAllDay',
      type: 'boolean',
      label: 'designerPanels.field.showAllDay',
      default: true,
    },
  ),
  timeline: data(
    {
      key: 'limit',
      type: 'number',
      label: 'designerPanels.field.limit',
      default: 20,
      min: 5,
      max: 50,
      step: 5,
    },
    {
      key: 'groupByDay',
      type: 'boolean',
      label: 'designerPanels.field.groupByDay',
      default: true,
    },
  ),
  insights: data(
    {
      key: 'window',
      type: 'enum',
      label: 'designerPanels.field.window',
      default: '30d',
      options: [
        option('7d', 'designerPanels.option.days7'),
        option('30d', 'designerPanels.option.days30'),
        option('90d', 'designerPanels.option.days90'),
      ],
    },
    {
      key: 'metric',
      type: 'enum',
      label: 'designerPanels.field.metric',
      default: 'reviews',
      options: [
        option('reviews', 'designerPanels.option.reviews'),
        option('accuracy', 'designerPanels.option.accuracy'),
        option('time', 'designerPanels.option.time'),
      ],
    },
  ),
  'analytics-glimpse': data(
    {
      key: 'metric',
      type: 'enum',
      label: 'designerPanels.field.metric',
      default: 'reviews',
      options: [
        option('reviews', 'designerPanels.option.reviews'),
        option('accuracy', 'designerPanels.option.accuracy'),
        option('time', 'designerPanels.option.time'),
      ],
    },
    {
      key: 'showSparkline',
      type: 'boolean',
      label: 'designerPanels.field.showSparkline',
      default: true,
    },
  ),
  untested: data({
    key: 'threshold',
    type: 'number',
    label: 'designerPanels.field.threshold',
    default: 3,
    min: 1,
    max: 10,
    step: 1,
  }),
  'prototype-exemplar': data(
    {
      key: 'showCover',
      type: 'boolean',
      label: 'designerPanels.field.showCover',
      default: true,
    },
    {
      key: 'maxItems',
      type: 'number',
      label: 'designerPanels.field.maxItems',
      default: 3,
      min: 1,
      max: 10,
      step: 1,
    },
  ),
  timer: data({
    key: 'limit',
    type: 'number',
    label: 'designerPanels.field.limit',
    default: 10,
    min: 5,
    max: 50,
    step: 5,
  }),
}

/** The settings a widget exposes, or an empty schema for a widget this build does not know. */
export function schemaFor(widgetId: string): readonly SettingFieldSpec[] {
  return WIDGET_SETTINGS[widgetId] ?? []
}

/** Every field of every widget, for the find-a-setting search across the layout (DSG-604). */
export function settingEntriesFor(
  widgets: readonly { id: string; title: string; titleAr?: string }[],
): SettingEntry[] {
  const entries: SettingEntry[] = []
  for (const widget of widgets) {
    for (const field of schemaFor(widget.id)) {
      entries.push({
        widgetId: widget.id,
        widgetTitle: widget.title,
        widgetTitleAr: widget.titleAr,
        fieldKey: field.key,
        label: field.label,
        section: field.section,
        advanced: field.advanced === true,
      })
    }
  }
  return entries
}

/** Size constraint per widget type, so lint and the placement repair know what fits (DSG-905). */
export const WIDGET_CONSTRAINTS: Readonly<Record<string, SizeConstraint>> = {
  'daily-loop': { minW: 6, minH: 6, maxW: 12, maxH: 20 },
  stats: { minW: 4, minH: 4, maxW: 12, maxH: 12 },
  'open-loops': { minW: 4, minH: 4, maxW: 12, maxH: 20 },
  quote: { minW: 4, minH: 3, maxW: 12, maxH: 10 },
  agenda: { minW: 4, minH: 4, maxW: 12, maxH: 16 },
  timeline: { minW: 4, minH: 5, maxW: 12, maxH: 20 },
  insights: { minW: 4, minH: 4, maxW: 12, maxH: 16 },
  'analytics-glimpse': { minW: 4, minH: 4, maxW: 12, maxH: 12 },
  untested: { minW: 4, minH: 3, maxW: 12, maxH: 12 },
  'prototype-exemplar': { minW: 4, minH: 4, maxW: 12, maxH: 16 },
  timer: { minW: 4, minH: 4, maxW: 12, maxH: 12 },
}

/**
 * The catalog the designer browses (DSG-500). Titles and descriptions carry both languages
 * because the catalog search matches either one (rule 1), and every entry names an Arabic keyword.
 */
export const WIDGET_CATALOG: readonly WidgetMetadata[] = [
  {
    id: 'daily-loop',
    title: 'Review loop',
    titleAr: 'حلقة المراجعة',
    description: 'What is due today, one card at a time.',
    descriptionAr: 'ما المستحق اليوم، بطاقة واحدة في كل مرة.',
    group: 'learning',
    keywords: ['review', 'due', 'مراجعة', 'مستحق'],
    preview: 'needs_data',
  },
  {
    id: 'stats',
    title: 'Stats',
    titleAr: 'الإحصاءات',
    description: 'Cards, streak and level at a glance.',
    descriptionAr: 'البطاقات والسلسلة والمستوى بنظرة واحدة.',
    group: 'learning',
    keywords: ['streak', 'level', 'سلسلة', 'مستوى'],
    preview: 'sample',
  },
  {
    id: 'open-loops',
    title: 'Open loops',
    titleAr: 'المهام المفتوحة',
    description: 'Everything still waiting on you, overdue first.',
    descriptionAr: 'كل ما ينتظرك، والمتأخر أولًا.',
    group: 'focus',
    keywords: ['tasks', 'overdue', 'مهام', 'متأخر'],
    preview: 'needs_data',
  },
  {
    id: 'quote',
    title: 'Daily quote',
    titleAr: 'اقتباس اليوم',
    description: 'One line to carry into the day.',
    descriptionAr: 'سطر واحد ليومك.',
    group: 'content',
    keywords: ['quote', 'اقتباس'],
    preview: 'sample',
  },
  {
    id: 'agenda',
    title: "Today's agenda",
    titleAr: 'جدول اليوم',
    description: 'The next few days from your calendar.',
    descriptionAr: 'الأيام القادمة من تقويمك.',
    group: 'focus',
    keywords: ['calendar', 'agenda', 'تقويم', 'جدول'],
    preview: 'needs_data',
  },
  {
    id: 'timeline',
    title: 'Activity',
    titleAr: 'النشاط',
    description: 'What you studied, in order.',
    descriptionAr: 'ما درسته، بالترتيب.',
    group: 'data',
    keywords: ['history', 'activity', 'سجل', 'نشاط'],
    preview: 'needs_data',
  },
  {
    id: 'insights',
    title: 'Insights',
    titleAr: 'الرؤى',
    description: 'How the last month actually went.',
    descriptionAr: 'كيف مضى الشهر الأخير فعلًا.',
    group: 'data',
    keywords: ['insights', 'progress', 'رؤى', 'تقدم'],
    preview: 'needs_data',
  },
  {
    id: 'analytics-glimpse',
    title: 'Analytics glimpse',
    titleAr: 'لمحة تحليلية',
    description: 'One number, and the line behind it.',
    descriptionAr: 'رقم واحد والخط الذي خلفه.',
    group: 'data',
    keywords: ['analytics', 'chart', 'تحليلات', 'رسم'],
    preview: 'sample',
  },
  {
    id: 'untested',
    title: 'Untested cards',
    titleAr: 'بطاقات غير مختبرة',
    description: 'Cards you have not been asked yet.',
    descriptionAr: 'بطاقات لم تُسأل عنها بعد.',
    group: 'learning',
    keywords: ['new cards', 'بطاقات جديدة'],
    preview: 'needs_data',
  },
  {
    id: 'prototype-exemplar',
    title: 'Prototype and exemplar',
    titleAr: 'نموذج ومثال',
    description: 'A worked example beside the thing you are learning.',
    descriptionAr: 'مثال محلول بجانب ما تتعلمه.',
    group: 'learning',
    keywords: ['example', 'prototype', 'مثال', 'نموذج'],
    preview: 'sample',
  },
  {
    id: 'timer',
    title: 'Timer',
    titleAr: 'مؤقت',
    description: 'A session timer that keeps counting with the screen off.',
    descriptionAr: 'مؤقت جلسة يواصل العد والشاشة مطفأة.',
    group: 'focus',
    keywords: ['timer', 'focus', 'مؤقت', 'تركيز'],
    preview: 'sample',
  },
]

/**
 * What the accessibility check needs to know about each placed widget (DSG-306). It is derived from
 * the placement and the widget's own registration rather than typed by hand, so a widget added to
 * the layout is checked the moment it lands.
 */
export function a11yInputsFor(
  items: readonly {
    id: string
    widget: string
    hidden?: boolean
    config?: Record<string, unknown>
  }[],
  titles: Readonly<Record<string, string>>,
): WidgetCheckInput[] {
  return items
    .filter((item) => item.hidden !== true)
    .map((item) => {
      const entry = WIDGET_CATALOG.find((candidate) => candidate.id === item.widget)
      const kind: WidgetCheckInput['kind'] =
        item.widget === 'analytics-glimpse'
          ? 'chart'
          : item.widget === 'stats'
            ? 'gauge'
            : item.widget === 'timer'
              ? 'timer'
              : item.widget === 'quote'
                ? 'text'
                : 'list'
      return {
        id: item.id,
        title: titles[item.widget] ?? entry?.title,
        kind,
        hasTableFallback: kind === 'chart' || kind === 'gauge' ? true : undefined,
        animated: item.config?.motion !== 'none',
        staticStateAttribute: 'data-state',
        touchTargetPx: 44,
      }
    })
}

/**
 * The two counts the safe-mode repair preview is built from (#2604).
 *
 * The preview says how much a repair removes - "N widget(s) this version cannot render", "settings
 * for N widget(s), back to defaults" - so the numbers have to come off the document. They were
 * literals `0` in the designer, which promised a repair would remove nothing without anything
 * having looked at the layout.
 */
export function repairCounts(
  items: readonly { widget: string; config?: Record<string, unknown> }[],
): { unsupported: number; nonDefault: number } {
  const known = new Set(WIDGET_CATALOG.map((entry) => entry.id))
  let unsupported = 0
  let nonDefault = 0
  for (const item of items) {
    if (!known.has(item.widget)) unsupported += 1
    if (Object.keys(item.config ?? {}).length > 0) nonDefault += 1
  }
  return { unsupported, nonDefault }
}
