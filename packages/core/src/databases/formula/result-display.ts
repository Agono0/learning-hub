/**
 * Display configuration for formula results and the mixed-type warning
 * (DBS-063.1 and DBS-063.2).
 *
 * Spec: 03-databases/04-formulas-and-calculations.md, recorded in docs/spec-inventory.md (DBS-063).
 *
 * A formula's result type decides how its cell is shown: a number can take a
 * number format, a boolean shows as a checkbox, a date as a date. The display
 * setting never changes the underlying value, so a number formatted as
 * currency still sorts and sums as a number.
 *
 * This module is pure: no storage, network or DOM. The UI that renders these
 * configs and the editor that offers them are not part of this slice.
 */

import { type FormulaNode, type FormulaType } from './types'
import { inferType } from './parser'

/** How a result is drawn in a cell. */
export type DisplayKind = 'number' | 'text' | 'checkbox' | 'date' | 'list' | 'empty'

/** Number formats a formula result may use. Plain is the default. */
export const NUMBER_FORMATS = ['plain', 'percent', 'currency'] as const
export type NumberFormat = (typeof NUMBER_FORMATS)[number]

export interface DisplayConfig {
  kind: DisplayKind
  /** Formats the editor may offer for this result type. Empty when none apply. */
  formats: readonly string[]
  /** The format used when none is chosen. */
  defaultFormat: string | null
}

const DISPLAY_CONFIGS: Record<FormulaType, DisplayConfig> = {
  number: { kind: 'number', formats: NUMBER_FORMATS, defaultFormat: 'plain' },
  text: { kind: 'text', formats: [], defaultFormat: null },
  boolean: { kind: 'checkbox', formats: [], defaultFormat: null },
  date: { kind: 'date', formats: [], defaultFormat: null },
  list: { kind: 'list', formats: [], defaultFormat: null },
  empty: { kind: 'empty', formats: [], defaultFormat: null },
  // A result whose type is not known yet shows as text, the safest reading.
  any: { kind: 'text', formats: [], defaultFormat: null },
}

/** The display config a result type maps to (DBS-063.1). */
export function displayConfigFor(type: FormulaType): DisplayConfig {
  return DISPLAY_CONFIGS[type]
}

/**
 * Whether a number format may be chosen for a result of this type. Only
 * number results take a format; a currency format on a text result is refused.
 */
export function isFormatAllowed(type: FormulaType, format: string): boolean {
  return displayConfigFor(type).formats.includes(format)
}

/** Result types that do not decide a mixed-type question on their own. */
const NEUTRAL_TYPES: ReadonlySet<FormulaType> = new Set<FormulaType>(['empty', 'any'])

/**
 * The value nodes an if or ifs call can return, walked through nested
 * conditionals. Conditions are skipped.
 *
 * if(c, a, b)            -> a, b
 * ifs(c1, a, c2, b, e)   -> a, b, e   (an odd trailing argument is the else)
 */
export function branchValueNodes(node: FormulaNode): FormulaNode[] {
  if (node.kind !== 'call') return [node]
  const name = node.name.toLowerCase()
  const args = node.args
  let values: FormulaNode[]
  if (name === 'if' && args.length === 3) {
    values = [args[1], args[2]].filter((arg): arg is FormulaNode => arg !== undefined)
  } else if (name === 'ifs' && args.length >= 2) {
    values = []
    for (let index = 1; index < args.length; index += 2) {
      const arg = args[index]
      if (arg) values.push(arg)
    }
    if (args.length % 2 === 1) {
      const elseArg = args[args.length - 1]
      if (elseArg) values.push(elseArg)
    }
  } else {
    return [node]
  }
  return values.flatMap((value) => branchValueNodes(value))
}

/** The concrete result types across all branches, without empty or unknown ones. */
export function concreteBranchTypes(
  node: FormulaNode,
  propertyTypes?: Map<string, FormulaType>,
): FormulaType[] {
  const found = new Set<FormulaType>()
  for (const branch of branchValueNodes(node)) {
    const type = inferType(branch, propertyTypes)
    if (!NEUTRAL_TYPES.has(type)) found.add(type)
  }
  return [...found]
}

export interface MixedTypeWarning {
  code: 'mixed_result_types'
  types: FormulaType[]
}

/**
 * A warning when the branches of a formula return more than one concrete type
 * (DBS-063.2). Empty branches do not count, so `if(c, 1, null)` is not mixed.
 * The formula still runs; the warning tells the author that a cell may show
 * a number in one row and text in another.
 */
export function mixedTypeWarning(
  node: FormulaNode,
  propertyTypes?: Map<string, FormulaType>,
): MixedTypeWarning | null {
  const types = concreteBranchTypes(node, propertyTypes)
  if (types.length <= 1) return null
  return { code: 'mixed_result_types', types: types.sort() }
}

export interface ResultDisplay {
  /** The type the cell is shown as. Mixed results fall back to text. */
  type: FormulaType
  config: DisplayConfig
  warning: MixedTypeWarning | null
}

/**
 * The display for a whole formula: its type, its config and any mixed-type
 * warning. A single concrete branch type wins; with no concrete branch the
 * inferred type is used; with mixed branches the cell shows as text.
 */
export function resultDisplayOf(
  node: FormulaNode,
  propertyTypes?: Map<string, FormulaType>,
): ResultDisplay {
  const warning = mixedTypeWarning(node, propertyTypes)
  let type: FormulaType
  if (warning) {
    type = 'text'
  } else {
    const [only] = concreteBranchTypes(node, propertyTypes)
    type = only ?? inferType(node, propertyTypes)
  }
  return { type, config: displayConfigFor(type), warning }
}
