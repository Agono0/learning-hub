/**
 * Learning HUB, section 6 slice U (SET-3): the four cognitive-load settings and the rules that read
 * them. Each stored value is read by the feature it controls:
 *
 * - `cognitive.calm-screens` is read by the toast host (`ui/Toast.tsx`). On, one toast shows at a
 *   time and the rest wait their turn, through `planSurfaces` (distraction.ts).
 * - `cognitive.forgiving-input` is read by the tag pane. On, the name is cleaned and a near-miss
 *   tag is offered, through `cleanTagInput` and `suggestTagFix` (forgiving.ts).
 * - `cognitive.remember-recent` is read by the tag pane's colour field. On, the last colours are
 *   offered and the newest prefills it, through `recordRecentValue` and `choiceOptions` (defaults.ts).
 * - `cognitive.step-hint` is read by the shared flow frame. On, a flow that names a budgeted task
 *   says how many steps the task is meant to take, through `checkSteps` (budget.ts).
 *
 * Declared here and spread onto the registry at its tail, like `simple.ts` does for its switch.
 */
import type { SettingDef } from '../settings/registry'
import { checkSteps } from './budget'
import { planSurfaces, type SurfaceRequest } from './distraction'

export const CALM_SCREENS_ID = 'cognitive.calm-screens'
export const FORGIVING_INPUT_ID = 'cognitive.forgiving-input'
export const REMEMBER_RECENT_ID = 'cognitive.remember-recent'
export const STEP_HINT_ID = 'cognitive.step-hint'

export const COGNITIVE_PREFERENCE_DEFS: readonly SettingDef[] = [
  {
    id: CALM_SCREENS_ID,
    section: 'appearance',
    labelKey: 'cognitive.prefs.calm.label',
    descriptionKey: 'cognitive.prefs.calm.description',
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['distraction', 'toast', 'banner', 'quiet', 'calm'],
      ar: ['تشتيت', 'إشعار', 'هدوء', 'مقاطعات'],
    },
  },
  {
    id: FORGIVING_INPUT_ID,
    section: 'appearance',
    labelKey: 'cognitive.prefs.forgiving.label',
    descriptionKey: 'cognitive.prefs.forgiving.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['typo', 'spaces', 'tag', 'did you mean', 'forgiving'],
      ar: ['خطأ إملائي', 'مسافات', 'وسم', 'تصحيح'],
    },
  },
  {
    id: REMEMBER_RECENT_ID,
    section: 'appearance',
    labelKey: 'cognitive.prefs.recent.label',
    descriptionKey: 'cognitive.prefs.recent.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['recent', 'prefill', 'defaults', 'remember'],
      ar: ['الأخيرة', 'تعبئة', 'افتراضي', 'تذكر'],
    },
  },
  {
    id: STEP_HINT_ID,
    section: 'appearance',
    labelKey: 'cognitive.prefs.steps.label',
    descriptionKey: 'cognitive.prefs.steps.description',
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['steps', 'taps', 'budget', 'how long'],
      ar: ['خطوات', 'نقرات', 'ميزانية'],
    },
  },
]

/** A toast as the host holds it: an id and its tone, which sets who goes first. */
export interface HeldToast {
  id: number
  tone: 'neutral' | 'success' | 'warning' | 'danger'
}

const TONE_PRIORITY: Record<HeldToast['tone'], number> = {
  danger: 2,
  warning: 1,
  success: 0,
  neutral: 0,
}

/**
 * The ids the host may draw now. Calm screens off: all of them, as before. On: the toast the budget
 * lets through; the queued ones come back as the visible one clears, and a toast past the queue is
 * dropped from view (its reason is `toast-queue-full`). A failure outranks a confirmation, then the
 * oldest goes first.
 */
export function visibleToastIds(held: readonly HeldToast[], calm: boolean): number[] {
  if (!calm) return held.map((toast) => toast.id)
  const requests: SurfaceRequest[] = held.map((toast) => ({
    id: String(toast.id),
    kind: 'toast',
    priority: TONE_PRIORITY[toast.tone],
  }))
  return planSurfaces(requests).toasts.map((request) => Number(request.id))
}

/**
 * The one line a flow shows when the step hint is on: how many steps the named task is meant to
 * take. Null when the hint is off, the task has no budget, or the flow is a listed exception (a
 * permanent action's extra steps are its confirmation, so no promise is made about it).
 */
export function stepHint(
  taskId: string | undefined,
  totalSteps: number,
  enabled: boolean,
): { budget: number; met: boolean } | null {
  if (!enabled || !taskId) return null
  const check = checkSteps(taskId, totalSteps)
  if (!check || check.exception) return null
  return { budget: check.budget, met: check.met }
}
