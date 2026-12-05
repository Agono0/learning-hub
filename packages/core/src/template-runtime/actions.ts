/**
 * Actions (VTB-320). A closed registry of things a widget can do when the learner taps it. The
 * template carries references only ({event, action, args}); arguments are typed and checked
 * against the document at publish, and no action deletes learner data because no such action
 * exists here. Actions run on the learner's device; the runner (web) executes the plan this
 * module returns and never sends anything off the device.
 */
import type { TemplateDocument } from '../template-doc/schema'
import {
  checkTemplateLink,
  hasTemplateLinkConfirmation,
  type TemplateLinkCheck,
  type TemplateLinkProblem,
} from './link-rules'

export * from './link-rules'

export const ACTION_EVENTS = ['tap', 'submit', 'open'] as const
export type ActionEvent = (typeof ACTION_EVENTS)[number]

export const ACTIONS = [
  'navigate',
  'openLink',
  'startReview',
  'startFocus',
  'setVariable',
  'toggleVariable',
  'markDone',
  'openBlueprint',
] as const
export type ActionName = (typeof ACTIONS)[number]

export interface NodeAction {
  event: ActionEvent
  action: ActionName
  args: Record<string, unknown>
}

export const isActionName = (value: unknown): value is ActionName =>
  typeof value === 'string' && (ACTIONS as readonly string[]).includes(value)

export function isActionEvent(value: unknown): value is ActionEvent {
  return typeof value === 'string' && (ACTION_EVENTS as readonly string[]).includes(value)
}

export interface ActionIssue {
  code: 'action-unknown' | 'action-arg-invalid' | 'action-target-missing'
  message: string
  path: string
  nodeId?: string
  /** Set when a link was refused, so the host can show the matching translated text. */
  reason?: TemplateLinkProblem
}

/** What the runner should do; produced only after validation passed. */
export type ActionPlan =
  | { kind: 'navigate'; pageId: string }
  | { kind: 'open-link'; url: string; needsConfirmation: boolean; templateId: string }
  | { kind: 'start-review'; scope: string }
  | { kind: 'start-focus'; minutes: number }
  | { kind: 'set-variable'; id: string; value: unknown }
  | { kind: 'toggle-variable'; id: string }
  | { kind: 'mark-done'; itemId: string }
  | { kind: 'open-blueprint'; ref: string }

/** Dependencies a template declares (VTB-420); startReview may only name one of these. */
export interface ActionDependencies {
  decks?: readonly string[]
  tags?: readonly string[]
  blueprints?: readonly string[]
}

const MAX_FOCUS_MINUTES = 240

const LINK_REFUSALS: Record<TemplateLinkProblem, string> = {
  invalid: 'openLink needs a readable https address',
  'not-https': 'openLink only opens https addresses',
  'query-too-long': 'openLink refuses a query string that is too long',
}

/** Check one action against the document. Returns an issue, or the plan to run it. */
export function checkAction(
  doc: TemplateDocument,
  action: NodeAction,
  deps: ActionDependencies = {},
): { issue: ActionIssue } | { plan: ActionPlan } {
  const bad = (message: string): { issue: ActionIssue } => ({
    issue: { code: 'action-arg-invalid', message, path: 'args' },
  })
  switch (action.action) {
    case 'navigate': {
      const pageId = action.args.pageId
      if (typeof pageId !== 'string') return bad('navigate needs a pageId')
      if (!doc.pages.some((p) => p.id === pageId))
        return {
          issue: {
            code: 'action-target-missing',
            message: `navigate points at missing page ${pageId}`,
            path: 'args.pageId',
          },
        }
      return { plan: { kind: 'navigate', pageId } }
    }
    case 'openLink': {
      const raw = action.args.url
      const checked: TemplateLinkCheck =
        typeof raw === 'string' ? checkTemplateLink(raw) : { ok: false, reason: 'invalid' }
      if (!checked.ok)
        return {
          issue: {
            code: 'action-arg-invalid',
            message: LINK_REFUSALS[checked.reason],
            path: 'args',
            reason: checked.reason,
          },
        }
      return {
        plan: {
          kind: 'open-link',
          url: checked.url,
          needsConfirmation: true,
          templateId: doc.templateId,
        },
      }
    }
    case 'startReview': {
      const scope = action.args.scope
      if (typeof scope !== 'string' || scope === '') return bad('startReview needs a scope')
      const known = [...(deps.decks ?? []), ...(deps.tags ?? [])]
      if (!known.includes(scope))
        return {
          issue: {
            code: 'action-target-missing',
            message: `startReview names ${scope}, which the template does not declare`,
            path: 'args.scope',
          },
        }
      return { plan: { kind: 'start-review', scope } }
    }
    case 'startFocus': {
      const minutes = action.args.minutes
      if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1)
        return bad('startFocus needs whole minutes')
      return { plan: { kind: 'start-focus', minutes: Math.min(MAX_FOCUS_MINUTES, minutes) } }
    }
    case 'setVariable': {
      const id = action.args.id
      if (typeof id !== 'string' || !doc.variables[id])
        return {
          issue: {
            code: 'action-target-missing',
            message: `setVariable points at missing variable ${String(id)}`,
            path: 'args.id',
          },
        }
      return { plan: { kind: 'set-variable', id, value: action.args.value ?? null } }
    }
    case 'toggleVariable': {
      const id = action.args.id
      if (typeof id !== 'string' || !doc.variables[id])
        return {
          issue: {
            code: 'action-target-missing',
            message: `toggleVariable points at missing variable ${String(id)}`,
            path: 'args.id',
          },
        }
      return { plan: { kind: 'toggle-variable', id } }
    }
    case 'markDone': {
      const itemId = action.args.itemId
      if (typeof itemId !== 'string' || itemId === '') return bad('markDone needs an itemId')
      return { plan: { kind: 'mark-done', itemId } }
    }
    case 'openBlueprint': {
      const ref = action.args.ref
      if (typeof ref !== 'string' || ref === '') return bad('openBlueprint needs a ref')
      if (!(deps.blueprints ?? []).includes(ref))
        return {
          issue: {
            code: 'action-target-missing',
            message: `openBlueprint names ${ref}, which the template does not declare`,
            path: 'args.ref',
          },
        }
      return { plan: { kind: 'open-blueprint', ref } }
    }
    default:
      return {
        issue: { code: 'action-unknown', message: 'unknown action', path: 'action' },
      }
  }
}

/** Read a node's action list; malformed entries are dropped and reported by validation. */
export function readNodeActions(value: unknown): NodeAction[] {
  if (!Array.isArray(value)) return []
  const out: NodeAction[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue
    const e = entry as { event?: unknown; action?: unknown; args?: unknown }
    if (!isActionEvent(e.event) || !isActionName(e.action)) continue
    out.push({
      event: e.event,
      action: e.action,
      args:
        e.args && typeof e.args === 'object' && !Array.isArray(e.args)
          ? (e.args as Record<string, unknown>)
          : {},
    })
  }
  return out
}

/** Every action in the document checked; one issue per bad entry. */
export function validateActions(
  doc: TemplateDocument,
  deps: ActionDependencies = {},
): ActionIssue[] {
  const issues: ActionIssue[] = []
  for (const [id, node] of Object.entries(doc.nodes)) {
    const raw = (node as { actions?: unknown }).actions
    if (raw === undefined) continue
    if (!Array.isArray(raw)) {
      issues.push({
        code: 'action-arg-invalid',
        path: `nodes.${id}.actions`,
        nodeId: id,
        message: 'actions must be a list',
      })
      continue
    }
    for (const [i, entry] of raw.entries()) {
      const e = entry as { event?: unknown; action?: unknown; args?: unknown }
      if (!isActionEvent(e?.event) || !isActionName(e?.action)) {
        issues.push({
          code: 'action-unknown',
          path: `nodes.${id}.actions.${i}`,
          nodeId: id,
          message: `actions.${i} must name a known event and action`,
        })
        continue
      }
      const checked = checkAction(
        doc,
        {
          event: e.event,
          action: e.action,
          args:
            e.args && typeof e.args === 'object' && !Array.isArray(e.args)
              ? (e.args as Record<string, unknown>)
              : {},
        },
        deps,
      )
      if ('issue' in checked)
        issues.push({
          ...checked.issue,
          path: `nodes.${id}.actions.${i}.${checked.issue.path}`,
          nodeId: id,
        })
    }
  }
  return issues
}

/** External links are confirmed once per template and address, on this device (VTB-320 rule 3). */
export function needsLinkConfirmation(
  templateId: string,
  url: string,
  confirmed: ReadonlySet<string>,
): boolean {
  return !hasTemplateLinkConfirmation(templateId, url, confirmed)
}

/** Every address the template can open from a tap, normalized and deduplicated, in node order. */
export function templateLinkUrls(doc: TemplateDocument): string[] {
  const urls = new Set<string>()
  for (const node of Object.values(doc.nodes)) {
    for (const action of readNodeActions(node.actions)) {
      if (action.action !== 'openLink' || typeof action.args.url !== 'string') continue
      const checked = checkTemplateLink(action.args.url)
      if (checked.ok) urls.add(checked.url)
    }
  }
  return [...urls]
}
