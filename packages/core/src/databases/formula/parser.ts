/**
 * Parser for the database formula language (DBS-060.1).
 *
 * `parseFormula` is the public entry point and never throws: syntax problems come
 * back as a positioned `FormulaError` so the editor can mark the exact character
 * and a cell can show #PARSE (DBS-060 acceptance, DBS-065).
 */
import { FormulaSyntaxError, tokenize, type Token } from './lexer'
import {
  ERROR_LABELS,
  MAX_FORMULA_BYTES,
  type FormulaError,
  type FormulaNode,
  type FormulaType,
  type ParseResult,
  type Position,
} from './types'

const COMPARISON = new Set(['==', '!=', '<', '<=', '>', '>='])
const ADDITIVE = new Set(['+', '-'])
const MULTIPLICATIVE = new Set(['*', '/', '%'])

function fail(message: string, at: Position): never {
  throw new FormulaSyntaxError(message, at)
}

const MAX_PARSE_DEPTH = 200

class Parser {
  private pos = 0
  private depth = 0
  constructor(private readonly tokens: Token[]) {}

  private enter(at: Position) {
    this.depth += 1
    if (this.depth > MAX_PARSE_DEPTH)
      fail(`Formula nests deeper than ${MAX_PARSE_DEPTH} levels`, at)
  }

  private leave() {
    this.depth -= 1
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)] as Token
  }

  private next(): Token {
    const token = this.peek()
    this.pos += 1
    return token
  }

  private atOperator(text: string): boolean {
    const token = this.peek()
    return token.kind === 'operator' && token.text === text
  }

  private atKeyword(text: string): boolean {
    const token = this.peek()
    return token.kind === 'keyword' && token.text.toLowerCase() === text
  }

  private atPunct(text: string): boolean {
    const token = this.peek()
    return token.kind === 'punct' && token.text === text
  }

  private expectPunct(text: string): Token {
    if (!this.atPunct(text)) fail(`Expected ${text}`, this.peek().at)
    return this.next()
  }

  parse(): FormulaNode {
    const node = this.parseOr()
    const rest = this.peek()
    if (rest.kind !== 'eof') {
      if (rest.kind === 'operator' && rest.text === '=>') {
        fail(
          'A lambda is only valid as a function argument, for example map(list, x => x + 1)',
          rest.at,
        )
      }
      fail('Unexpected input after the expression', rest.at)
    }
    return node
  }

  private parseOr(): FormulaNode {
    let left = this.parseAnd()
    while (this.atKeyword('or')) {
      const token = this.next()
      const right = this.parseAnd()
      left = { kind: 'binary', op: 'or', left, right, at: token.at }
    }
    return left
  }

  private parseAnd(): FormulaNode {
    let left = this.parseNot()
    while (this.atKeyword('and')) {
      const token = this.next()
      const right = this.parseNot()
      left = { kind: 'binary', op: 'and', left, right, at: token.at }
    }
    return left
  }

  private parseNot(): FormulaNode {
    if (this.atKeyword('not')) {
      const token = this.next()
      return { kind: 'unary', op: 'not', operand: this.parseNot(), at: token.at }
    }
    return this.parseComparison()
  }

  private parseComparison(): FormulaNode {
    let left = this.parseAdditive()
    while (this.peek().kind === 'operator' && COMPARISON.has(this.peek().text)) {
      const token = this.next()
      const right = this.parseAdditive()
      left = { kind: 'binary', op: token.text as '==', left, right, at: token.at }
    }
    return left
  }

  private parseAdditive(): FormulaNode {
    let left = this.parseMultiplicative()
    while (this.peek().kind === 'operator' && ADDITIVE.has(this.peek().text)) {
      const token = this.next()
      const right = this.parseMultiplicative()
      left = { kind: 'binary', op: token.text as '+', left, right, at: token.at }
    }
    return left
  }

  private parseMultiplicative(): FormulaNode {
    let left = this.parseUnary()
    while (this.peek().kind === 'operator' && MULTIPLICATIVE.has(this.peek().text)) {
      const token = this.next()
      const right = this.parseUnary()
      left = { kind: 'binary', op: token.text as '*', left, right, at: token.at }
    }
    return left
  }

  private parseUnary(): FormulaNode {
    const token = this.peek()
    if (token.kind === 'operator' && (token.text === '-' || token.text === '+')) {
      this.next()
      return { kind: 'unary', op: token.text, operand: this.parseUnary(), at: token.at }
    }
    return this.parsePower()
  }

  private parsePower(): FormulaNode {
    const base = this.parsePostfix()
    if (this.atOperator('^')) {
      const token = this.next()
      // Right associative: 2^3^2 is 2^(3^2).
      const exponent = this.parseUnary()
      return { kind: 'binary', op: '^', left: base, right: exponent, at: token.at }
    }
    return base
  }

  private parsePostfix(): FormulaNode {
    let node = this.parsePrimary()
    while (this.atPunct('.')) {
      const dot = this.next()
      const nameToken = this.peek()
      if (nameToken.kind !== 'identifier') fail('Expected a method name', nameToken.at)
      this.next()
      if (!this.atPunct('(')) {
        fail('Methods are called with parentheses, for example list.first()', this.peek().at)
      }
      const args = this.parseArguments()
      node = { kind: 'method', receiver: node, name: nameToken.text, args, at: dot.at }
    }
    return node
  }

  private parseArguments(): FormulaNode[] {
    const open = this.expectPunct('(')
    this.enter(open.at)
    try {
      const args: FormulaNode[] = []
      if (this.atPunct(')')) {
        this.next()
        return args
      }
      for (;;) {
        args.push(this.parseArgument())
        if (this.atPunct(',')) {
          this.next()
          continue
        }
        this.expectPunct(')')
        return args
      }
    } finally {
      this.leave()
    }
  }

  private parseArgument(): FormulaNode {
    const lambda = this.parseLambda()
    return lambda ?? this.parseOr()
  }

  /** True when the tokens ahead are a parenthesised parameter list: `(a, b) =>`. */
  private atParameterList(): boolean {
    if (!this.atPunct('(')) return false
    let offset = 1
    for (;;) {
      const token = this.peek(offset)
      if (token.kind !== 'identifier') return false
      offset += 1
      const next = this.peek(offset)
      if (next.kind === 'punct' && next.text === ',') {
        offset += 1
        continue
      }
      if (next.kind === 'punct' && next.text === ')') {
        const after = this.peek(offset + 1)
        return after.kind === 'operator' && after.text === '=>'
      }
      return false
    }
  }

  /**
   * Parses `x => expr` and `(a, b) => expr` (FN-066 to FN-079). A malformed
   * lambda fails here with a message that names it, rather than as a stray
   * token further along the expression.
   */
  private parseLambda(): FormulaNode | null {
    const token = this.peek()
    const next = this.peek(1)
    if (
      token.kind === 'punct' &&
      token.text === '(' &&
      next.kind === 'punct' &&
      next.text === ')' &&
      this.peek(2).kind === 'operator' &&
      this.peek(2).text === '=>'
    ) {
      fail('A lambda needs at least one parameter, for example x => x + 1', token.at)
    }
    if (token.kind === 'operator' && token.text === '=>') {
      fail('A lambda needs a parameter before =>, for example x => x + 1', token.at)
    }
    if (token.kind === 'identifier' && this.peek(1).kind === 'operator' && this.peek(1).text === '=>') {
      this.next()
      this.next()
      return this.finishLambda([token.text], token.at)
    }
    if (this.atParameterList()) {
      const open = this.next()
      const params: string[] = []
      for (;;) {
        const param = this.peek()
        if (param.kind !== 'identifier') {
          fail('A lambda parameter is a name, for example (acc, x) => acc + x', param.at)
        }
        params.push(param.text)
        this.next()
        if (this.atPunct(',')) {
          this.next()
          continue
        }
        this.expectPunct(')')
        break
      }
      if (!(this.peek().kind === 'operator' && this.peek().text === '=>')) {
        fail('A lambda parameter list is followed by => and a body', this.peek().at)
      }
      this.next()
      return this.finishLambda(params, open.at)
    }
    return null
  }

  private finishLambda(params: string[], at: Position): FormulaNode {
    const shown = `${params.join(', ')} => …`
    if (params.length === 0) fail('A lambda needs at least one parameter, for example x => x + 1', at)
    if (params.length > 3) fail(`Lambda ${shown} has more than three parameters`, at)
    const seen = new Set<string>()
    for (const param of params) {
      const key = param.toLowerCase()
      if (seen.has(key)) fail(`Lambda ${shown} uses the parameter ${param} twice`, at)
      seen.add(key)
    }
    const body = this.peek()
    if (body.kind === 'eof' || (body.kind === 'punct' && (body.text === ')' || body.text === ',' || body.text === ']'))) {
      fail(`Lambda ${shown} has no body`, body.at)
    }
    return { kind: 'lambda', params, body: this.parseOr(), at }
  }

  private parsePrimary(): FormulaNode {
    const token = this.peek()

    if (token.kind === 'number') {
      this.next()
      return { kind: 'literal', value: token.value as number, type: 'number', at: token.at }
    }

    if (token.kind === 'string') {
      this.next()
      return { kind: 'literal', value: token.value as string, type: 'text', at: token.at }
    }

    if (token.kind === 'keyword') {
      const word = token.text.toLowerCase()
      if (word === 'true' || word === 'false') {
        this.next()
        return { kind: 'literal', value: word === 'true', type: 'boolean', at: token.at }
      }
      if (word === 'null') {
        this.next()
        return { kind: 'literal', value: null, type: 'empty', at: token.at }
      }
      // `and(...)` and `or(...)` are accepted alongside `a and b` so a formula
      // written in function style still parses.
      if (
        (word === 'and' || word === 'or') &&
        this.peek(1).kind === 'punct' &&
        this.peek(1).text === '('
      ) {
        this.next()
        return { kind: 'call', name: word, args: this.parseArguments(), at: token.at }
      }
      fail(`Unexpected keyword ${token.text}`, token.at)
    }

    if (token.kind === 'identifier') {
      const lower = token.text.toLowerCase()
      this.next()

      if (lower === 'prop') {
        if (!this.atPunct('('))
          fail('prop takes a property name, for example prop("Due")', this.peek().at)
        this.next()
        const nameToken = this.peek()
        if (nameToken.kind !== 'string') fail('prop takes a quoted property name', nameToken.at)
        this.next()
        this.expectPunct(')')
        return { kind: 'prop', name: String(nameToken.value ?? ''), at: token.at }
      }

      if (this.atPunct('(')) {
        return { kind: 'call', name: lower, args: this.parseArguments(), at: token.at }
      }

      // A bare identifier is a lambda parameter or a function used without
      // parentheses. The evaluator decides which; an unknown name is #NAME.
      return { kind: 'name', name: token.text, at: token.at }
    }

    if (this.atPunct('(')) {
      this.enter(token.at)
      try {
        this.next()
        const inner = this.parseOr()
        this.expectPunct(')')
        return inner
      } finally {
        this.leave()
      }
    }

    if (this.atPunct('[')) {
      const open = this.next()
      this.enter(open.at)
      try {
        const items: FormulaNode[] = []
        if (this.atPunct(']')) {
          this.next()
          return { kind: 'list', items, at: open.at }
        }
        for (;;) {
          items.push(this.parseOr())
          if (this.atPunct(',')) {
            this.next()
            continue
          }
          this.expectPunct(']')
          return { kind: 'list', items, at: open.at }
        }
      } finally {
        this.leave()
      }
    }

    fail('Expected a value', token.at)
  }
}

function toError(error: unknown): FormulaError {
  if (error instanceof RangeError) {
    return {
      code: 'parse_error',
      message: 'Formula is too complex to parse',
      line: 1,
      column: 1,
      index: 0,
      label: ERROR_LABELS.parse_error,
    }
  }
  if (error instanceof FormulaSyntaxError) {
    return {
      code: 'parse_error',
      message: error.message,
      line: error.at.line,
      column: error.at.column,
      index: error.at.index,
      label: ERROR_LABELS.parse_error,
    }
  }
  const message = error instanceof Error ? error.message : 'Invalid formula'
  return {
    code: 'parse_error',
    message,
    line: 1,
    column: 1,
    index: 0,
    label: ERROR_LABELS.parse_error,
  }
}

/** Collects the distinct property names a formula reads, in first-use order. */
export function referencesOf(node: FormulaNode): string[] {
  const names: string[] = []
  const seen = new Set<string>()
  const visit = (current: FormulaNode) => {
    switch (current.kind) {
      case 'prop': {
        const key = current.name.trim().toLowerCase()
        if (!seen.has(key)) {
          seen.add(key)
          names.push(current.name)
        }
        return
      }
      case 'unary':
        visit(current.operand)
        return
      case 'binary':
        visit(current.left)
        visit(current.right)
        return
      case 'call':
        current.args.forEach(visit)
        return
      case 'method':
        visit(current.receiver)
        current.args.forEach(visit)
        return
      case 'lambda':
        visit(current.body)
        return
      case 'list':
        current.items.forEach(visit)
        return
      default:
        return
    }
  }
  visit(node)
  return names
}

/** Parses formula text. Never throws; syntax problems return a positioned error. */
export function parseFormula(text: string): ParseResult {
  const source = text ?? ''
  if (source.length > MAX_FORMULA_BYTES) {
    return {
      ok: false,
      error: {
        code: 'parse_error',
        message: `Formula is longer than ${MAX_FORMULA_BYTES} characters`,
        line: 1,
        column: 1,
        index: 0,
        label: ERROR_LABELS.parse_error,
      },
    }
  }
  if (!source.trim()) {
    return {
      ok: false,
      error: {
        code: 'parse_error',
        message: 'Formula is empty',
        line: 1,
        column: 1,
        index: 0,
        label: ERROR_LABELS.parse_error,
      },
    }
  }
  try {
    const ast = new Parser(tokenize(source)).parse()
    return { ok: true, formula: { ast, references: referencesOf(ast) } }
  } catch (error) {
    return { ok: false, error: toError(error) }
  }
}

/**
 * The result type a formula produces when its property references are known
 * (DBS-060.3). Unresolvable parts widen to `any` rather than guessing.
 */
export function inferType(
  node: FormulaNode,
  propertyTypes?: Map<string, FormulaType>,
): FormulaType {
  switch (node.kind) {
    case 'literal':
      return node.type
    case 'prop': {
      if (!propertyTypes) return 'any'
      const key = node.name.trim().toLowerCase()
      return propertyTypes.get(key) ?? 'any'
    }
    case 'list':
      return 'list'
    case 'lambda':
    case 'name':
      return 'any'
    case 'unary':
      return node.op === 'not' ? 'boolean' : 'number'
    case 'binary':
      if (node.op === 'and' || node.op === 'or') return 'boolean'
      if (node.op === '==' || node.op === '!=') return 'boolean'
      if (['<', '<=', '>', '>='].includes(node.op)) return 'boolean'
      if (
        node.op === '+' &&
        (inferType(node.left, propertyTypes) === 'text' ||
          inferType(node.right, propertyTypes) === 'text')
      ) {
        return 'text'
      }
      return 'number'
    case 'call': {
      const name = node.name.toLowerCase()
      if (name === 'if' || name === 'ifs') {
        const branch = node.args[1]
        return branch ? inferType(branch, propertyTypes) : 'any'
      }
      if (['empty', 'not', 'contains', 'test'].includes(name)) return 'boolean'
      if (
        ['today', 'now', 'dateadd', 'datesubtract', 'parsedate', 'startof', 'endof'].includes(name)
      ) {
        return 'date'
      }
      if (['datebetween', 'year', 'month', 'day', 'weekday'].includes(name)) return 'number'
      if (
        [
          'format',
          'formatdate',
          'concat',
          'join',
          'lower',
          'upper',
          'replace',
          'replaceall',
          'slice',
          'trim',
        ].includes(name)
      ) {
        return 'text'
      }
      if (['split', 'sort', 'unique', 'flat', 'map', 'filter'].includes(name)) return 'list'
      return 'number'
    }
    case 'method': {
      const name = node.name.toLowerCase()
      if (['map', 'filter', 'sort', 'unique', 'flat'].includes(name)) return 'list'
      if (['first', 'last', 'at', 'find'].includes(name)) return 'any'
      if (['some', 'every', 'contains'].includes(name)) return 'boolean'
      if (['length', 'findIndex'].includes(name)) return 'number'
      if (['join', 'upper', 'lower', 'trim', 'replace', 'slice', 'split'].includes(name)) {
        return name === 'split' ? 'list' : 'text'
      }
      return 'any'
    }
    default:
      return 'any'
  }
}
