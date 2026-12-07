/** Check the source registration before the registry is evaluated, without opening a database. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { loadTypeScript } from '../lib/typescript-tool.mjs'

const ts = await loadTypeScript()
export function migrationFileIds(directory) {
  const findings = []
  let checked = 0
  for (const file of readdirSync(directory).sort()) {
    const match = /^(\d+)-[^/]+\.ts$/.exec(file)
    if (!match) continue
    checked++
    const expected = Number(match[1])
    const source = ts.createSourceFile(
      file,
      readFileSync(join(directory, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    )
    const ids = []
    for (const statement of source.statements) {
      if (!ts.isVariableStatement(statement)) continue
      for (const declaration of statement.declarationList.declarations) {
        let value = declaration.initializer
        while (
          value &&
          (ts.isSatisfiesExpression(value) ||
            ts.isAsExpression(value) ||
            ts.isParenthesizedExpression(value))
        )
          value = value.expression
        if (!value || !ts.isObjectLiteralExpression(value)) continue
        for (const property of value.properties) {
          if (!ts.isPropertyAssignment(property)) continue
          const name = property.name
          if (!(ts.isIdentifier(name) || ts.isStringLiteral(name)) || name.text !== 'id') continue
          ids.push(
            ts.isNumericLiteral(property.initializer) ? Number(property.initializer.text) : null,
          )
        }
      }
    }
    if (ids.length !== 1 || ids[0] !== expected) findings.push({ file, expected, ids })
  }
  return { checked, findings }
}
