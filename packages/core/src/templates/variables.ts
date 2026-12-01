/**
 * Template variables (spec 04 PGS-123, PGS-006 rules 4 and 5).
 *
 * A template body names variables as `{{name}}`. A declared variable carries a type, a default, a
 * prompt and whether it is required; a name used in the body but never declared becomes a text
 * variable whose prompt is its own name, so a template is never broken by an undeclared use. Nothing
 * here evaluates an expression: a token that looks like a formula is text, because a template must
 * not become a scripting surface.
 */
export type TemplateVariableType = 'text' | 'date' | 'number' | 'person' | 'page'

export interface TemplateVariable {
  name: string
  type: TemplateVariableType
  default?: string
  prompt?: string
  required?: boolean
}

/** `{{name}}`, where a name is a plain identifier. Anything else stays literal text. */
const TOKEN = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g

/** Every variable name the body uses, in the order it first appears, without duplicates. */
export function templateVariableNames(body: string): string[] {
  const seen: string[] = []
  for (const match of body.matchAll(TOKEN)) {
    if (!seen.includes(match[1])) seen.push(match[1])
  }
  return seen
}

/**
 * The variables a form shows: the declared ones in their declared order, then any name the body uses
 * that was never declared, as a text variable prompted by its own name.
 */
export function templateFormVariables(
  body: string,
  declared: readonly TemplateVariable[] = [],
): TemplateVariable[] {
  const used = templateVariableNames(body)
  const form = declared.filter((variable) => used.includes(variable.name))
  for (const name of used) {
    if (!form.some((variable) => variable.name === name)) {
      form.push({ name, type: 'text', prompt: name, required: false })
    }
  }
  return form
}

export interface TemplateValueProblem {
  name: string
  problem: 'required'
}

export interface TemplateRender {
  body: string
  /** Variables a required value was missing for. The caller shows these as field messages. */
  problems: TemplateValueProblem[]
  /** Names that had no value and were rendered as their bracketed name. */
  unfilled: string[]
}

/**
 * Fill the body. A value wins over a default, a default wins over nothing, and a name with neither
 * renders as `[name]` so a reader sees what is missing instead of an empty space.
 */
export function renderTemplate(
  body: string,
  variables: readonly TemplateVariable[],
  values: Readonly<Record<string, string>> = {},
): TemplateRender {
  const problems: TemplateValueProblem[] = []
  const unfilled: string[] = []
  const filled = body.replace(TOKEN, (_token, name: string) => {
    const variable = variables.find((v) => v.name === name)
    const value = values[name] ?? variable?.default ?? ''
    if (value !== '') return value
    if (variable?.required) {
      if (!problems.some((p) => p.name === name)) problems.push({ name, problem: 'required' })
      return `[${name}]`
    }
    if (!unfilled.includes(name)) unfilled.push(name)
    return `[${name}]`
  })
  return { body: filled, problems, unfilled }
}

/** True when a body can be created from: no required variable is missing. */
export function templateReady(render: TemplateRender): boolean {
  return render.problems.length === 0
}

/** Today in the workspace calendar, as the date a date variable defaults to. */
export function todayForTemplate(now: number, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  }).formatToParts(new Date(now))
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}
