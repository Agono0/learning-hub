/**
 * The closed action list (AUA-001..003, spec 14.5).
 *
 * An action is a key plus typed params. The list is closed on purpose: there is no
 * "run code" and no "call any URL" action, and every action writes through the same
 * service a person's click would, as the rule owner. This module declares the catalog and
 * checks params; the host supplies an executor per action (`runner.ts`).
 */
import { AutomationError, type RuleAction } from './model'

export type ParamKind = 'string' | 'number' | 'boolean' | 'id' | 'text-template'

export interface ParamSpec {
  kind: ParamKind
  required: boolean
}

export interface ActionSpec {
  type: string
  /** Params the action accepts. Unknown params are refused, not ignored. */
  params: Record<string, ParamSpec>
  /** True when the action can raise events that trigger other rules (loop depth counts). */
  writes: boolean
}

const req = (kind: ParamKind): ParamSpec => ({ kind, required: true })
const opt = (kind: ParamKind): ParamSpec => ({ kind, required: false })

export const ACTION_CATALOG: readonly ActionSpec[] = [
  {
    type: 'create_row',
    writes: true,
    params: { databaseId: req('id'), values: opt('text-template') },
  },
  {
    type: 'update_row',
    writes: true,
    params: { rowId: req('id'), property: req('string'), value: opt('text-template') },
  },
  {
    type: 'create_page',
    writes: true,
    params: { parentId: opt('id'), title: req('text-template') },
  },
  {
    type: 'add_card',
    writes: true,
    params: { deckId: req('number'), front: req('text-template'), back: req('text-template') },
  },
  {
    type: 'send_notification',
    writes: false,
    params: { title: req('text-template'), body: opt('text-template') },
  },
  {
    type: 'send_webhook',
    writes: false,
    params: { endpointId: req('id'), body: opt('text-template') },
  },
  { type: 'add_tag', writes: true, params: { objectId: req('id'), tag: req('string') } },
  { type: 'wait', writes: false, params: { seconds: req('number') } },
]

/** Longest `wait` an action may ask for, so a rule cannot park a run for days. */
export const MAX_WAIT_SECONDS = 3600

export function findAction(type: string): ActionSpec | undefined {
  return ACTION_CATALOG.find((a) => a.type === type)
}

function kindOk(kind: ParamKind, v: unknown): boolean {
  switch (kind) {
    case 'number':
      return typeof v === 'number' && Number.isFinite(v)
    case 'boolean':
      return typeof v === 'boolean'
    case 'id':
    case 'string':
    case 'text-template':
      return typeof v === 'string' && v !== ''
  }
}

/** Check one action against the catalog. Throws `action_unknown` or `action_params`. */
export function assertValidAction(action: RuleAction): void {
  const spec = findAction(action.type)
  if (!spec) throw new AutomationError('action_unknown', `Unknown action: ${action.type}`)
  for (const key of Object.keys(action.params)) {
    if (!Object.hasOwn(spec.params, key))
      throw new AutomationError('action_params', `${action.type} has no parameter ${key}`)
  }
  for (const [key, p] of Object.entries(spec.params)) {
    const v = action.params[key]
    if (v === undefined) {
      if (p.required) throw new AutomationError('action_params', `${action.type} needs ${key}`)
      continue
    }
    if (!kindOk(p.kind, v))
      throw new AutomationError('action_params', `${action.type}.${key} is the wrong type`)
  }
  if (action.type === 'wait') {
    const s = action.params['seconds'] as number
    if (s < 0 || s > MAX_WAIT_SECONDS)
      throw new AutomationError('action_params', `wait is 0 to ${MAX_WAIT_SECONDS} seconds`)
  }
}

/**
 * Fill `{{path}}` placeholders from the trigger subject. Missing paths give an empty string
 * and are reported so the dry run can show them. Values are inserted as text, never parsed
 * as markup or placeholders again (no second pass, so no template injection).
 */
export function renderTemplate(
  template: string,
  read: (path: string) => unknown,
): { text: string; missing: string[] } {
  const missing: string[] = []
  const text = template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, path: string) => {
    const v = read(path)
    if (v === undefined || v === null) {
      missing.push(path)
      return ''
    }
    return typeof v === 'object' ? JSON.stringify(v) : String(v)
  })
  return { text, missing }
}
