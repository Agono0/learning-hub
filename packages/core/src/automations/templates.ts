/**
 * Rule templates (spec 14.14, AUA-003).
 *
 * A template is a known rule shape with placeholders the owner fills, a preview through the
 * ordinary dry run (AUE-007), and no stored secret of any kind. A rule created from one is an
 * ordinary rule afterwards: it edits, pauses and deletes like an authored one, and the only
 * trace it keeps is the template's id and version, for explanation (rule 8) - a newer
 * template never rewrites an existing rule.
 *
 * The starter list is short and stated (rule 6). Two of the spec's four starters are NOT
 * offered yet, on purpose: a form-submission trigger has no dispatcher on this host, and no
 * page-stale event exists in the trigger catalog, so those templates would produce rules
 * that never fire. They join the list when their triggers are real. The list here is
 * everything that validates and runs today.
 *
 * Names and descriptions are i18n KEYS, translated in the lane catalog; placeholder keys
 * stay Latin identifiers (the spec's Arabic-and-RTL note).
 */
import { AutomationError, type RuleDraft } from './model'

export type PlaceholderKind = 'id' | 'string' | 'number' | 'timezone'

export interface TemplatePlaceholder {
  /** Latin identifier the fill form names, e.g. `databaseId`. */
  key: string
  kind: PlaceholderKind
  required: boolean
  /** i18n keys for the one-line label and explanation (rule 1). */
  labelKey: string
  hintKey: string
  /** Values the hint names (a range, a first and last day), so no catalog value carries a digit. */
  hintParams?: Record<string, string | number>
  /** For `number` placeholders. */
  min?: number
  max?: number
  default?: string
}

export interface RuleTemplate {
  id: string
  version: number
  nameKey: string
  descriptionKey: string
  /**
   * True when the rule writes on every matching event (rule 5): the UI says so and the
   * preview shows the volume, so nobody enables a row-creating rule by surprise.
   */
  writesPerEvent: boolean
  placeholders: readonly TemplatePlaceholder[]
  /** Sample trigger data the preview's dry run replays (rule 4). */
  sample: Record<string, unknown>
  /** Build the draft from validated fills. */
  build: (fills: Record<string, string>) => RuleDraft
}

/**
 * Field names and shapes a template must never carry (rule 2): no token, no password, no
 * webhook URL with a secret in it, no email address. The scan runs over the whole
 * serialized template, so a future starter that adds one fails its test before it ships.
 */
const SECRET_KEY = /secret|token|password|endpoint|api[-_]?key/i
const EMAIL_SHAPE = /[\w.+-]+@[\w-]+\.[\w.]+/

/** Throw when a template carries a secret-shaped field or address. Exported for tests. */
export function assertTemplateClean(template: RuleTemplate): void {
  const walk = (value: unknown, path: string): void => {
    if (typeof value === 'string') {
      if (SECRET_KEY.test(path) && value !== '')
        throw new AutomationError('template_secret', `Template ${template.id} carries ${path}`)
      if (EMAIL_SHAPE.test(value))
        throw new AutomationError('template_secret', `Template ${template.id} carries an address`)
      return
    }
    if (Array.isArray(value)) return value.forEach((v, i) => walk(v, `${path}.${i}`))
    if (value !== null && typeof value === 'object')
      for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k)
  }
  walk(template.build(Object.fromEntries(template.placeholders.map((p) => [p.key, 'x']))), '')
}

/** The starter list (rule 6). Order is the order the picker shows. */
export const RULE_TEMPLATES: readonly RuleTemplate[] = [
  {
    id: 'completion-notify',
    version: 1,
    nameKey: 'l7.templates.completion.name',
    descriptionKey: 'l7.templates.completion.body',
    writesPerEvent: false,
    placeholders: [],
    sample: { payload: { questId: 'daily-quest' } },
    build: () => ({
      name: 'Quest done',
      description: '',
      trigger: { type: 'event', event: 'quest.completed' },
      conditions: [],
      actions: [
        {
          type: 'send_notification',
          params: {
            title: 'Quest {{payload.questId}} done',
            body: 'Finished a quest. Well done.',
          },
        },
      ],
    }),
  },
  {
    id: 'track-in-database',
    version: 1,
    nameKey: 'l7.templates.track.name',
    descriptionKey: 'l7.templates.track.body',
    writesPerEvent: true,
    placeholders: [
      {
        key: 'databaseId',
        kind: 'id',
        required: true,
        labelKey: 'l7.templates.track.databaseId',
        hintKey: 'l7.templates.track.databaseId.hint',
      },
    ],
    sample: { payload: { questId: 'daily-quest' } },
    build: (fills) => ({
      name: 'Track completions',
      description: '',
      trigger: { type: 'event', event: 'quest.completed' },
      conditions: [],
      actions: [
        {
          type: 'create_row',
          params: {
            databaseId: fills['databaseId'] ?? '',
            values: '{"Title":"{{payload.questId}}"}',
          },
        },
      ],
    }),
  },
  {
    id: 'weekly-review',
    version: 1,
    nameKey: 'l7.templates.weekly.name',
    descriptionKey: 'l7.templates.weekly.body',
    writesPerEvent: false,
    placeholders: [
      {
        key: 'weekday',
        kind: 'number',
        required: true,
        min: 0,
        max: 6,
        default: '5',
        labelKey: 'l7.templates.weekly.weekday',
        hintKey: 'l7.templates.weekly.weekday.hint',
        hintParams: { first: 0, last: 6 },
      },
      {
        key: 'hour',
        kind: 'number',
        required: true,
        min: 0,
        max: 23,
        default: '18',
        labelKey: 'l7.templates.weekly.hour',
        hintKey: 'l7.templates.weekly.hour.hint',
        hintParams: { min: 0, max: 23 },
      },
      {
        key: 'timeZone',
        kind: 'timezone',
        required: true,
        labelKey: 'l7.templates.weekly.zone',
        hintKey: 'l7.templates.weekly.zone.hint',
      },
    ],
    sample: {},
    build: (fills) => ({
      name: 'Weekly review',
      description: '',
      trigger: {
        type: 'schedule',
        schedule: {
          every: 'week',
          weekday: Number(fills['weekday']),
          at: `${String(Number(fills['hour'])).padStart(2, '0')}:00`,
          timeZone: fills['timeZone'] ?? '',
        },
      },
      conditions: [],
      actions: [
        {
          type: 'send_notification',
          params: {
            title: 'Your week in review',
            body: 'Time to look at the week and plan the next one.',
          },
        },
      ],
    }),
  },
]

export function findTemplate(id: string): RuleTemplate | undefined {
  return RULE_TEMPLATES.find((t) => t.id === id)
}

/** A timezone string is valid when Intl accepts it. */
function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

/**
 * Check one fill against its placeholder. Throws `template_fill` naming the placeholder,
 * so the form can point at the field instead of failing the whole save.
 */
function checkFill(p: TemplatePlaceholder, fills: Record<string, string>): string {
  const raw = (fills[p.key] ?? p.default ?? '').trim()
  if (!raw) {
    if (p.required)
      throw new AutomationError('template_fill', `${p.key} is required for this template`)
    return raw
  }
  if (raw.length > 200) throw new AutomationError('template_fill', `${p.key} is too long`)
  if (p.kind === 'number') {
    const n = Number(raw)
    if (
      !Number.isInteger(n) ||
      (p.min !== undefined && n < p.min) ||
      (p.max !== undefined && n > p.max)
    )
      throw new AutomationError(
        'template_fill',
        `${p.key} must be a number from ${p.min} to ${p.max}`,
      )
  }
  if (p.kind === 'timezone' && !isTimeZone(raw))
    throw new AutomationError('template_fill', `${p.key} must be a timezone such as Africa/Cairo`)
  return raw
}

/**
 * Build a rule draft from a template and its fills (rule 3: the route then runs it through
 * the same `createRule` validation as an authored rule). Unknown fills are refused, not
 * ignored, matching the action catalog's discipline.
 */
export function instantiateTemplate(
  id: string,
  fills: Record<string, string>,
): { template: RuleTemplate; draft: RuleDraft } {
  const template = findTemplate(id)
  if (!template) throw new AutomationError('template_unknown', `Unknown template: ${id}`)
  for (const key of Object.keys(fills))
    if (!template.placeholders.some((p) => p.key === key))
      throw new AutomationError('template_fill', `${id} has no placeholder ${key}`)
  const checked: Record<string, string> = {}
  for (const p of template.placeholders) checked[p.key] = checkFill(p, fills)
  return { template, draft: template.build(checked) }
}
