/**
 * Evaluator for the database formula language (DBS-060, DBS-062, DBS-063).
 *
 * Safety is structural rather than a sandbox: formulas are walked by this module
 * alone, every step is counted against a budget, recursion is depth limited, and
 * the only things a formula can reach are the row, its properties, the injected
 * clock and the pure function library (DBS-062 acceptance: no network, storage or
 * DOM access).
 */
import {
  callFunction,
  compareValues,
  equalValues,
  toBoolean,
  toList,
  toNumber,
  toText,
  type RuntimeOptions,
} from './functions'
import {
  DEFAULT_DEPTH_LIMIT,
  DEFAULT_STEP_BUDGET,
  FormulaRuntimeError,
  ERROR_LABELS,
  isFormulaDate,
  type EvalResult,
  type FormulaContext,
  type FormulaDate,
  type FormulaError,
  type FormulaNode,
  type FormulaProperty,
  type FormulaRow,
  type FormulaType,
  type FormulaValue,
  type Position,
} from './types'

const MAX_LIST_ITEMS = 10_000

interface State {
  steps: number
  budget: number
  depth: number
  depthLimit: number
  lastAt: Position
  scope: Map<string, FormulaValue>
}

function optionsOf(ctx: FormulaContext): RuntimeOptions {
  return {
    now: ctx.now,
    timeZone: ctx.timeZone || 'UTC',
    weekStart: ctx.weekStart ?? 'monday',
    locale: ctx.locale ?? 'en',
    rowId: ctx.row.id,
    relations: ctx.relations,
    row: ctx.row,
  }
}

function fail(code: ConstructorParameters<typeof FormulaRuntimeError>[0], message: string): never {
  throw new FormulaRuntimeError(code, message)
}

function activeProperties(ctx: FormulaContext): FormulaProperty[] {
  return ctx.properties.filter(
    (property) => property.deletedAt === null || property.deletedAt === undefined,
  )
}

/** Finds a property by exact name, then trimmed case-insensitive name, then id. */
export function findProperty(ctx: FormulaContext, name: string): FormulaProperty | undefined {
  const properties = activeProperties(ctx)
  const exact = properties.find((property) => property.name === name)
  if (exact) return exact
  const key = name.trim().toLowerCase()
  const byName = properties.find((property) => property.name.trim().toLowerCase() === key)
  if (byName) return byName
  return properties.find((property) => property.id === name.trim())
}

function dateFromCell(value: unknown): FormulaValue {
  if (!value || typeof value !== 'object') return null
  const candidate = value as { start?: unknown; end?: unknown; hasTime?: unknown }
  if (typeof candidate.start !== 'string') return null
  const date: FormulaDate = {
    kind: 'date',
    start: candidate.start,
    hasTime: candidate.hasTime === true || candidate.start.length > 10,
  }
  if (typeof candidate.end === 'string') date.end = candidate.end
  return date
}

/**
 * One stored cell as a formula value. Shared with the bridge's relation resolver
 * so `lookup` reads a related row exactly as the row itself would (FN-085).
 */
export function storedCellValue(row: FormulaRow, property: FormulaProperty): FormulaValue {
  if (property.type === 'title') return row.title
  if (property.type === 'created_time') {
    return { kind: 'date', start: new Date(row.createdAt).toISOString(), hasTime: true }
  }
  if (property.type === 'edited_time') {
    return { kind: 'date', start: new Date(row.updatedAt).toISOString(), hasTime: true }
  }
  if (property.type === 'formula') return null
  return storedValueOf(row.values[property.id] ?? null, property)
}

function storedValueOf(raw: unknown, property: FormulaProperty): FormulaValue {
  if (raw === null || raw === undefined) return null
  switch (property.type) {
    case 'number':
      return typeof raw === 'number' ? raw : Number.isFinite(Number(raw)) ? Number(raw) : null
    case 'checkbox':
      return raw === true
    case 'select': {
      const option = property.config?.options?.find((entry) => entry.id === raw)
      return option ? option.label : String(raw)
    }
    case 'multi_select': {
      const ids = Array.isArray(raw) ? raw : [raw]
      return {
        kind: 'list',
        items: ids.map((id) => {
          const option = property.config?.options?.find((entry) => entry.id === id)
          return option ? option.label : String(id)
        }),
      }
    }
    case 'date':
      return dateFromCell(raw)
    default:
      return typeof raw === 'string'
        ? raw
        : typeof raw === 'number'
          ? raw
          : typeof raw === 'boolean'
            ? raw
            : null
  }
}

function cellOf(ctx: FormulaContext, property: FormulaProperty): FormulaValue {
  if (property.type === 'title') return ctx.row.title
  if (property.type === 'created_time') {
    return { kind: 'date', start: new Date(ctx.row.createdAt).toISOString(), hasTime: true }
  }
  if (property.type === 'edited_time') {
    return { kind: 'date', start: new Date(ctx.row.updatedAt).toISOString(), hasTime: true }
  }
  if (property.type === 'formula') {
    const cached = ctx.formulaValues?.[property.id]
    if (cached === undefined) {
      fail('reference_error', `Formula ${JSON.stringify(property.name)} has not been computed`)
    }
    return cached
  }
  const raw = ctx.row.values[property.id] ?? null
  if (raw === null || raw === undefined) return null
  switch (property.type) {
    case 'number':
      return typeof raw === 'number' ? raw : Number.isFinite(Number(raw)) ? Number(raw) : null
    case 'checkbox':
      return raw === true
    case 'select': {
      const option = property.config?.options?.find((entry) => entry.id === raw)
      return option ? option.label : String(raw)
    }
    case 'multi_select': {
      const ids = Array.isArray(raw) ? raw : [raw]
      const items = ids.map((id) => {
        const option = property.config?.options?.find((entry) => entry.id === id)
        return option ? option.label : String(id)
      })
      return { kind: 'list', items }
    }
    case 'date':
      return dateFromCell(raw)
    default:
      return typeof raw === 'string'
        ? raw
        : typeof raw === 'number'
          ? raw
          : typeof raw === 'boolean'
            ? raw
            : null
  }
}

function listOf(items: FormulaValue[]): FormulaValue {
  if (items.length > MAX_LIST_ITEMS)
    fail('value_error', `A list may hold at most ${MAX_LIST_ITEMS} items`)
  return { kind: 'list', items }
}

class Evaluator {
  constructor(
    private readonly ctx: FormulaContext,
    private readonly options: RuntimeOptions,
    private readonly state: State,
  ) {}

  private tick(node: FormulaNode) {
    this.state.steps += 1
    this.state.lastAt = node.at
    if (this.state.steps > this.state.budget) {
      fail('budget_error', `Formula stopped after ${this.state.budget} steps`)
    }
  }

  evaluate(node: FormulaNode): FormulaValue {
    this.tick(node)
    this.state.depth += 1
    if (this.state.depth > this.state.depthLimit) {
      fail('depth_error', `Formula nests deeper than ${this.state.depthLimit} levels`)
    }
    try {
      return this.evaluateNode(node)
    } finally {
      this.state.depth -= 1
    }
  }

  private evaluateNode(node: FormulaNode): FormulaValue {
    switch (node.kind) {
      case 'literal':
        return node.value
      case 'prop': {
        const property = findProperty(this.ctx, node.name)
        if (!property) fail('reference_error', `No property named ${JSON.stringify(node.name)}`)
        return cellOf(this.ctx, property as FormulaProperty)
      }
      case 'list':
        return listOf(node.items.map((item) => this.evaluate(item)))
      case 'name': {
        if (!this.state.scope.has(node.name)) {
          fail('name_error', `Unknown name ${node.name}`)
        }
        return this.state.scope.get(node.name) as FormulaValue
      }
      case 'lambda':
        fail('type_error', 'A lambda is only valid as a function argument')
        break
      case 'unary':
        return this.evaluateUnary(node.op, this.evaluate(node.operand))
      case 'binary':
        return this.evaluateBinary(node)
      case 'call':
        return this.evaluateCall(node)
      case 'method':
        return this.evaluateMethod(node)
    }
  }

  private evaluateUnary(op: string, value: FormulaValue): FormulaValue {
    if (op === 'not') return !toBoolean(value)
    if (op === '+') return toNumber(value)
    const number = toNumber(value)
    if (!Number.isFinite(number)) fail('value_error', 'Number is not finite')
    return -number
  }

  private evaluateBinary(node: Extract<FormulaNode, { kind: 'binary' }>): FormulaValue {
    const { op } = node
    if (op === 'and') {
      const left = this.evaluate(node.left)
      if (!toBoolean(left)) return false
      return toBoolean(this.evaluate(node.right))
    }
    if (op === 'or') {
      const left = this.evaluate(node.left)
      if (toBoolean(left)) return true
      return toBoolean(this.evaluate(node.right))
    }

    const left = this.evaluate(node.left)
    const right = this.evaluate(node.right)

    if (op === '==') return equalValues(left, right, this.options)
    if (op === '!=') return !equalValues(left, right, this.options)
    if (op === '<' || op === '<=' || op === '>' || op === '>=') {
      if (isFormulaDate(left) && isFormulaDate(right)) {
        const delta = Date.parse(left.start) - Date.parse(right.start)
        return op === '<'
          ? delta < 0
          : op === '<='
            ? delta <= 0
            : op === '>'
              ? delta > 0
              : delta >= 0
      }
      const leftList = Array.isArray((left as { items?: unknown[] } | null)?.items)
      const rightList = Array.isArray((right as { items?: unknown[] } | null)?.items)
      if (leftList || rightList)
        fail('type_error', 'Lists cannot be ordered with comparison operators')
      if (typeof left === 'object' && left !== null)
        fail('type_error', 'Only dates compare with operators')
      if (typeof right === 'object' && right !== null)
        fail('type_error', 'Only dates compare with operators')
      const delta = compareValues(left, right, this.options)
      return op === '<' ? delta < 0 : op === '<=' ? delta <= 0 : op === '>' ? delta > 0 : delta >= 0
    }

    if (op === '+') {
      if (typeof left === 'string' || typeof right === 'string') {
        return toText(left, this.options) + toText(right, this.options)
      }
      if (isFormulaDate(left)) {
        return shiftDate(left, toNumber(right), this.options)
      }
      return toNumber(left) + toNumber(right)
    }
    if (op === '-') {
      if (isFormulaDate(left) && isFormulaDate(right)) {
        return callFunction('dateBetween', [left, right, 'days'], this.options)
      }
      if (isFormulaDate(left)) {
        return shiftDate(left, -toNumber(right), this.options)
      }
      return toNumber(left) - toNumber(right)
    }
    if (op === '*') return toNumber(left) * toNumber(right)
    if (op === '/') {
      const divisor = toNumber(right)
      if (divisor === 0) fail('divide_by_zero', 'Division by zero')
      return toNumber(left) / divisor
    }
    if (op === '%') {
      const divisor = toNumber(right)
      if (divisor === 0) fail('divide_by_zero', 'Division by zero')
      return toNumber(left) % divisor
    }
    return Math.pow(toNumber(left), toNumber(right))
  }

  private evaluateCall(node: Extract<FormulaNode, { kind: 'call' }>): FormulaValue {
    const name = node.name

    // reduce is dispatched here rather than in the function library, because its second argument is
    // a lambda and only the evaluator can run a body with that lambda's names bound.
    if (name === 'reduce') return this.evaluateReduce(node)

    if (name === 'if') {
      if (node.args.length !== 3)
        fail('value_error', 'if takes a condition, a then value and an else value')
      const condition = toBoolean(this.evaluate(node.args[0] as FormulaNode))
      return this.evaluate((condition ? node.args[1] : node.args[2]) as FormulaNode)
    }

    if (name === 'ifs') {
      if (node.args.length < 2) fail('value_error', 'ifs takes condition and value pairs')
      const pairs = node.args.length % 2 === 0 ? node.args.length : node.args.length - 1
      for (let index = 0; index < pairs; index += 2) {
        if (toBoolean(this.evaluate(node.args[index] as FormulaNode))) {
          return this.evaluate(node.args[index + 1] as FormulaNode)
        }
      }
      if (node.args.length % 2 === 1) {
        return this.evaluate(node.args[node.args.length - 1] as FormulaNode)
      }
      return null
    }

    if (name === 'and' || name === 'or') {
      const wants = name === 'and'
      for (const arg of node.args) {
        const value = toBoolean(this.evaluate(arg))
        if (wants && !value) return false
        if (!wants && value) return true
      }
      return wants
    }

    if (name === 'sort' && node.args[1]?.kind === 'lambda')
      return this.evaluateListLambda(name, node.args[0], node.args[1])

    if (
      name === 'map' ||
      name === 'filter' ||
      name === 'find' ||
      name === 'some' ||
      name === 'every' ||
      name === 'countif'
    ) {
      return this.evaluateListLambda(name, node.args[0], node.args[1])
    }

    const args = node.args.map((arg) => this.evaluate(arg))
    return callFunction(name, args, this.options)
  }

  /**
   * `reduce(list, (acc, item) => ..., start?)` folds a list. Each step counts against the same step
   * budget as any other node, so a long list with a cheap body still stops at the limit.
   */
  private evaluateReduce(node: Extract<FormulaNode, { kind: 'call' }>): FormulaValue {
    if (node.args.length < 2 || node.args.length > 3)
      fail('value_error', 'reduce takes a list, a lambda and an optional start value')
    const source = toList(this.evaluate(node.args[0] as FormulaNode))
    const lambda = node.args[1] as FormulaNode
    if (lambda.kind !== 'lambda')
      fail('type_error', 'reduce needs a lambda such as (acc, x) => acc + x')
    if (lambda.params.length !== 2)
      fail('value_error', 'reduce needs a lambda with two names, the accumulator and the item')
    const start = node.args.length === 3 ? this.evaluate(node.args[2] as FormulaNode) : undefined
    let accumulator: FormulaValue = start === undefined ? (source[0] ?? null) : start
    const rest = start === undefined ? source.slice(1) : source
    for (const item of rest) {
      this.tick(node)
      accumulator = this.bindNames(lambda.params, [accumulator, item], () =>
        this.evaluate(lambda.body),
      )
    }
    return accumulator
  }

  /**
   * Binds a lambda's names to values for one body evaluation and restores whatever each name meant
   * before, so a nested lambda cannot leak a name into its caller's scope.
   */
  private bindNames(
    names: readonly string[],
    values: readonly FormulaValue[],
    run: () => FormulaValue,
  ): FormulaValue {
    const previous = names.map((name) => this.state.scope.get(name))
    names.forEach((name, index) => this.state.scope.set(name, values[index] ?? null))
    try {
      return run()
    } finally {
      names.forEach((name, index) => {
        const before = previous[index]
        if (before === undefined) this.state.scope.delete(name)
        else this.state.scope.set(name, before)
      })
    }
  }

  private evaluateMethod(node: Extract<FormulaNode, { kind: 'method' }>): FormulaValue {
    const receiver = this.evaluate(node.receiver)
    const name = node.name
    if (name === 'sort' && node.args[0]?.kind === 'lambda')
      return this.evaluateListLambda(name, node.receiver, node.args[0])

    if (
      name === 'map' ||
      name === 'filter' ||
      name === 'find' ||
      name === 'some' ||
      name === 'every' ||
      name === 'countif'
    ) {
      return this.evaluateListLambda(name, node.receiver, node.args[0])
    }
    const args = node.args.map((arg) => this.evaluate(arg))
    return callFunction(name, [receiver, ...args], this.options)
  }

  private evaluateListLambda(
    name: string,
    sourceNode: FormulaNode | undefined,
    lambdaNode: FormulaNode | undefined,
  ): FormulaValue {
    if (!sourceNode || !lambdaNode) fail('value_error', `${name} takes a list and a lambda`)
    const source = toList(this.evaluate(sourceNode as FormulaNode))
    const lambda = lambdaNode as FormulaNode
    if (lambda.kind !== 'lambda') fail('type_error', `${name} needs a lambda such as x => x + 1`)

    // Every name the lambda declares is bound in order: a one-name lambda binds the item, and a
    // two-name lambda also gets the index, which is what a fold's accumulator slot reuses.
    const run = (values: FormulaValue[]): FormulaValue =>
      this.bindNames(lambda.params, values, () => this.evaluate(lambda.body))

    if (name === 'sort') {
      const keyed = source.map((item, index) => ({ item, index, key: run([item, index]) }))
      keyed.sort((a, b) => compareValues(a.key, b.key, this.options) || a.index - b.index)
      return listOf(keyed.map(({ item }) => item))
    }
    if (name === 'map') return listOf(source.map((item, index) => run([item, index])))
    if (name === 'filter') {
      return listOf(source.filter((item, index) => toBoolean(run([item, index]))))
    }
    if (name === 'find') {
      for (const [index, item] of source.entries()) {
        if (toBoolean(run([item, index]))) return item
      }
      return null
    }
    if (name === 'some') return source.some((item, index) => toBoolean(run([item, index])))
    if (name === 'countif')
      return source.filter((item, index) => toBoolean(run([item, index]))).length
    return source.every((item, index) => toBoolean(run([item, index])))
  }
}

function shiftDate(value: FormulaDate, days: number, options: RuntimeOptions): FormulaDate {
  return callFunction('dateAdd', [value, days, 'days'], options) as FormulaDate
}

function toError(error: unknown, at: Position): FormulaError {
  if (error instanceof FormulaRuntimeError) {
    return {
      code: error.code,
      message: error.message,
      line: at.line,
      column: at.column,
      index: at.index,
      label: ERROR_LABELS[error.code],
    }
  }
  const message = error instanceof Error ? error.message : 'Formula failed'
  return {
    code: 'value_error',
    message,
    line: at.line,
    column: at.column,
    index: at.index,
    label: ERROR_LABELS.value_error,
  }
}

/**
 * Evaluates a parsed formula against a row. Never throws: runtime problems come
 * back as an error carrying the code a cell displays (DBS-062, DBS-063).
 */
export function evaluateFormula(node: FormulaNode, ctx: FormulaContext): EvalResult {
  const state: State = {
    steps: 0,
    budget: ctx.stepBudget && ctx.stepBudget > 0 ? ctx.stepBudget : DEFAULT_STEP_BUDGET,
    depth: 0,
    depthLimit: ctx.depthLimit && ctx.depthLimit > 0 ? ctx.depthLimit : DEFAULT_DEPTH_LIMIT,
    lastAt: node.at,
    scope: new Map(),
  }
  const evaluator = new Evaluator(ctx, optionsOf(ctx), state)
  try {
    const value = evaluator.evaluate(node)
    return { ok: true, value, type: typeOf(value) }
  } catch (error) {
    return { ok: false, error: toError(error, state.lastAt) }
  }
}

function typeOf(value: FormulaValue): FormulaType {
  if (value === null) return 'empty'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'string') return 'text'
  if (typeof value === 'boolean') return 'boolean'
  if (isFormulaDate(value)) return 'date'
  return 'list'
}
