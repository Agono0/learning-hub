/**
 * The composition-root rule: `apps/server/src/routes.ts` must stay a pure
 * re-export (spec PLAT-1775).
 *
 * That file is fifteen lines of `export { ... } from './routes/index'`, and it
 * has to stay that way. The dispatcher resolves `./routes` from `index.ts` to
 * `routes.ts` rather than to `routes/index.ts`, so any handler logic added to
 * `routes.ts` would silently shadow the split modules and the area modules would
 * stop being the place handlers live. The repo guards this with a test; this is
 * the same rule as a function over source text, so any host can check it.
 *
 * The blind spot, stated: this is a text scan. It strips comments, then looks at
 * what each remaining statement starts with. A statement built by string
 * concatenation, a dynamically constructed export, or code inside a template
 * literal is invisible to it. It catches the failure that actually happens,
 * which is somebody pasting a handler into the composition file, and it does not
 * catch a determined attempt to hide one.
 */

export interface CompositionViolation {
  /** The first token of the offending statement. */
  token: string
  /** The statement, truncated, for the failure message. */
  statement: string
}

export interface CompositionReport {
  /** True when every statement is an export. */
  pure: boolean
  /** Names exported from the file, in order, as they appear in the export clause. */
  exports: string[]
  violations: CompositionViolation[]
}

/** Remove block and line comments so a commented-out handler does not count. */
export function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

/**
 * Split a TypeScript module into statements at top level.
 *
 * Braces, brackets and parentheses are tracked so an export clause spanning
 * several lines stays one statement, which is what a re-export of eight names
 * looks like.
 */
export function splitStatements(source: string): string[] {
  const statements: string[] = []
  let current = ''
  let depth = 0
  for (const char of source) {
    if (char === '{' || char === '(' || char === '[') depth++
    if (char === '}' || char === ')' || char === ']') depth = Math.max(0, depth - 1)
    if (char === ';' && depth === 0) {
      if (current.trim()) statements.push(current.trim())
      current = ''
      continue
    }
    // A newline at top level ends a statement too, unless the line clearly
    // continues: a re-export clause split over several lines ends with a comma,
    // a brace or an operator, and must stay one statement.
    if (char === '\n' && depth === 0 && current.trim() && !/[,(=+&|.\-]$/.test(current.trim())) {
      statements.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  if (current.trim()) statements.push(current.trim())
  return statements
}

/** The names an `export { a, b as c } from '...'` clause exposes. */
export function exportedNames(statement: string): string[] {
  const clause = /^export\s+(?:type\s+)?\{([^}]*)\}/.exec(statement)
  if (!clause) return []
  return clause[1]!
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const as = /\bas\s+([A-Za-z_$][\w$]*)$/.exec(part)
      const name = as ? as[1]! : part
      // `export { type Route }` exposes `Route`, not `type Route`.
      return name.replace(/^type\s+/, '')
    })
}

/**
 * Analyse a composition-root file.
 *
 * Every statement must be an export. Anything else is a violation: an import, a
 * declaration, or a bare expression that runs on import.
 */
export function analyseCompositionRoot(source: string): CompositionReport {
  const statements = splitStatements(stripComments(source))
  const violations: CompositionViolation[] = []
  const exports: string[] = []
  for (const statement of statements) {
    const token = /^[A-Za-z_$][\w$]*/.exec(statement)?.[0] ?? statement.slice(0, 12)
    if (token !== 'export') {
      violations.push({ token, statement: statement.slice(0, 120) })
      continue
    }
    exports.push(...exportedNames(statement))
  }
  return { pure: violations.length === 0, exports, violations }
}

/** One line naming the first violation, for a test's failure message. */
export function describeCompositionFailure(report: CompositionReport): string {
  if (report.pure) return 'composition root is a pure re-export'
  const first = report.violations[0]!
  return `composition root must stay a pure re-export; found "${first.token}" in: ${first.statement}`
}
