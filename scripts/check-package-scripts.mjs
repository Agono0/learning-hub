/**
 * Script-drift and documentation-count guard (F-02, MASTER-FIX-PLAN §10.4).
 * Run via `npm run check:scripts`.
 *
 * It also fails on a tracked JSON file that hardcodes an absolute path such as
 * `/tmp/...`: a config that only resolves on the machine that wrote it is a
 * note to self that got committed, not a config. Two of those reached main in
 * one week (`apps/web/tsconfig.gate-routes-1796266868.json` and
 * `apps/web/tsconfig.decks-check.json`), each pointing at a `/tmp` stub no
 * checkout has, and nothing referenced either one.
 *
 * Companion tests: `scripts/check-package-scripts.test.mjs`.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export function workspaceTargets(command) {
  const targets = []
  const patterns = [
    {
      regex:
        /npm\s+(?:run|run-script)\s+([\w:.-]+)\s+(--workspace(?:=|\s+)|(?<!-)\-w\s+)([^\s;&|]+)/g,
      reverse: false,
    },
    {
      regex:
        /npm\s+(--workspace(?:=|\s+)|(?<!-)\-w\s+)([^\s;&|]+)\s+(?:run|run-script)\s+([\w:.-]+)/g,
      reverse: true,
    },
  ]
  for (const { regex, reverse } of patterns) {
    for (const match of command.matchAll(regex)) {
      const scriptName = reverse ? match[3] : match[1]
      const workspaceList = reverse ? match[2] : match[3]
      if (
        workspaceList === '--workspaces' ||
        workspaceList === '--workspace' ||
        workspaceList === '-w'
      )
        continue
      for (const workspace of workspaceList.split(',')) targets.push({ scriptName, workspace })
    }
  }
  for (const match of command.matchAll(
    /npm\s+(?:run|run-script)\s+([\w:.-]+)\s+(?:--if-present\s+)?(?:--workspaces|-ws)(?=\s|$)/g,
  )) {
    targets.push({
      scriptName: match[1],
      workspace: '--workspaces',
      optional: /(?:^|\s)--if-present(?:\s|$)/.test(command),
    })
  }
  return targets
}

function scriptReferences(command) {
  return [
    ...command.matchAll(
      /(?:^|[\s;&|])(?:node|tsx|ts-node|bash|sh)\s+(?:\.\/)?(scripts\/[\w./-]+)(?=$|[\s;&|])/g,
    ),
  ].map((match) => match[1].replace(/^\.\//, ''))
}

export function workspaceScriptErrors(root, pkg) {
  const packages = new Map()
  const allPackages = new Map()
  for (const base of ['packages', 'apps']) {
    const baseDir = join(root, base)
    if (!existsSync(baseDir)) continue
    for (const entry of readdirSync(baseDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const packagePath = join(baseDir, entry.name, 'package.json')
      if (!existsSync(packagePath)) continue
      const workspacePkg = JSON.parse(readFileSync(packagePath, 'utf8'))
      const value = { path: packagePath, pkg: workspacePkg }
      allPackages.set(packagePath, value)
      if (workspacePkg.name) packages.set(workspacePkg.name, value)
      packages.set(entry.name, value)
    }
  }

  const errors = []
  for (const [rootName, command] of Object.entries(pkg.scripts ?? {})) {
    const queue = [{ command, source: `root script "${rootName}"` }]
    const visited = new Set()
    while (queue.length) {
      const current = queue.shift()
      for (const { scriptName, workspace, optional } of workspaceTargets(current.command)) {
        const targets =
          workspace === '--workspaces' ? [...allPackages.values()] : [packages.get(workspace)]
        if (targets.length === 1 && !targets[0]) {
          errors.push(
            `${current.source}: workspace "${workspace}" does not exist (no package.json found)`,
          )
          continue
        }
        for (const target of targets) {
          if (
            !target.pkg.scripts?.[scriptName] &&
            (optional || /(?:^|\s)--if-present(?:\s|$)/.test(current.command))
          )
            continue
          const workspaceName = target.pkg.name ?? relative(root, target.path)
          if (!target.pkg.scripts?.[scriptName]) {
            errors.push(
              `${current.source}: workspace "${workspaceName}" defines no script "${scriptName}" (silent no-op — npm --if-present style failures mask this; define it or fix the name)`,
            )
          }
        }
      }
      for (const ref of scriptReferences(current.command)) {
        const path = join(root, ref)
        if (!visited.has(path) && existsSync(path)) {
          if (!statSync(path).isFile()) continue
          visited.add(path)
          queue.push({ command: readFileSync(path, 'utf8'), source: `${current.source} -> ${ref}` })
        }
      }
    }
  }
  return errors
}

function hasExactPathReference(text, path) {
  return text.split('\n').some((line) => {
    const tokens = line.match(/`([^`]+)`/g) ?? []
    return (
      tokens.some((token) => token.slice(1, -1).replace(/^\.\//, '') === path) ||
      line.trim() === path
    )
  })
}

export function orphanScriptWarnings(root, pkg) {
  const scriptsDir = join(root, 'scripts')
  if (!existsSync(scriptsDir)) return []
  const scriptFiles = readdirSync(scriptsDir, { withFileTypes: true })
    .filter(
      (entry) =>
        !entry.name.startsWith('.') &&
        entry.name !== 'archive' &&
        entry.name !== 'node_modules' &&
        entry.isFile(),
    )
    .map((entry) => entry.name)
  const references = new Map(scriptFiles.map((file) => [file, []]))
  const directPaths = new Set(Object.values(pkg.scripts ?? {}).flatMap(scriptReferences))
  directPaths.add('scripts/check-package-scripts.test.mjs') // exercised directly in the test plan

  for (const file of scriptFiles) {
    const content = readFileSync(join(scriptsDir, file), 'utf8')
    for (const candidate of scriptFiles) {
      if (candidate === file) continue
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      if (new RegExp(String.raw`(?:^|[^\w.-])${escaped}(?:$|[^\w.-])`).test(content))
        references.get(candidate).push(file)
    }
  }
  const docs = []
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile() && /\.(?:md|mdx|rst|txt)$/i.test(entry.name)) docs.push(path)
    }
  }
  const docsDir = join(root, 'docs')
  if (existsSync(docsDir)) walk(docsDir)

  return scriptFiles
    .filter((file) => {
      const path = `scripts/${file}`
      if (directPaths.has(path) || references.get(file).length) return false
      return !docs.some((doc) => hasExactPathReference(readFileSync(doc, 'utf8'), path))
    })
    .map(
      (file) =>
        `scripts/${file} is referenced by no npm script and no sibling script (archive it under scripts/archive/ — F-25)`,
    )
}

/**
 * Tracked JSON that hardcodes a path only one machine has. Reads the file list
 * from git, so an untracked scratch file is not a finding: committing it is.
 */
export function absolutePathConfigErrors(root) {
  let listed
  try {
    listed = execFileSync('git', ['ls-files', '-z', '*.json'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
  } catch {
    return [] // not a git checkout: there is no tracked set to check
  }
  return absolutePathConfigErrorsIn(root, listed.split('\0').filter(Boolean))
}

const ABSOLUTE_PATH_RE = /\/(?:tmp|home|Users)\//

/** The same rule over an explicit file list, so a test can drive it. */
export function absolutePathConfigErrorsIn(root, files) {
  const errors = []
  for (const path of files) {
    const full = join(root, path)
    if (!existsSync(full)) continue
    const text = readFileSync(full, 'utf8')
    const hit = text.match(ABSOLUTE_PATH_RE)
    if (hit)
      errors.push(
        `${path} hardcodes an absolute path (${hit[0]}): a tracked config must resolve in any checkout`,
      )
  }
  return errors
}

export async function countDriftErrors(root) {
  const errors = []
  const ts = await import('typescript')
  const parse = (path) =>
    ts.createSourceFile(
      path,
      readFileSync(path, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    )
  const schema = join(root, 'packages/db/src/schema.ts')
  const engineDocs = join(root, 'docs/ENGINE-REFERENCE.md')
  if (existsSync(schema) && existsSync(engineDocs)) {
    const ast = parse(schema)
    let tables = 0
    for (const statement of ast.statements) {
      if (!ts.isVariableStatement(statement)) continue
      for (const declaration of statement.declarationList.declarations) {
        if (
          ts.isCallExpression(declaration.initializer) &&
          ts.isIdentifier(declaration.initializer.expression) &&
          declaration.initializer.expression.text === 'table' &&
          ts.isVariableDeclarationList(statement.declarationList) &&
          statement.declarationList.flags & ts.NodeFlags.Const
        )
          tables++
      }
    }
    const text = readFileSync(engineDocs, 'utf8')
    const claim = text.match(/`packages\/db\/src\/schema\.ts`[^\n]*?\((\d+) tables?\)/i)
    if (claim && Number(claim[1]) !== tables)
      errors.push(
        `docs/ENGINE-REFERENCE.md table count is stale (${claim[1]} claimed; ${tables} found)`,
      )
  }

  const mcpIndex = join(root, 'apps/mcp/src/index.ts')
  if (existsSync(mcpIndex)) {
    const ast = parse(mcpIndex)
    const imports = new Map()
    for (const statement of ast.statements) {
      if (
        !ts.isImportDeclaration(statement) ||
        !statement.importClause ||
        !ts.isStringLiteral(statement.moduleSpecifier)
      )
        continue
      const bindings = statement.importClause.namedBindings
      if (bindings && ts.isNamedImports(bindings))
        for (const item of bindings.elements)
          imports.set(
            item.name.text,
            join(dirname(mcpIndex), `${statement.moduleSpecifier.text}.ts`),
          )
    }
    const registryNames = new Set()
    function visit(node) {
      if (
        ts.isForOfStatement(node) &&
        ts.isAsExpression(node.expression) &&
        ts.isArrayLiteralExpression(node.expression.expression)
      ) {
        for (const item of node.expression.expression.elements)
          if (ts.isSpreadElement(item) && ts.isIdentifier(item.expression))
            registryNames.add(item.expression.text)
      }
      ts.forEachChild(node, visit)
    }
    visit(ast)
    let count = 0
    for (const name of registryNames) {
      const path = imports.get(name)
      if (!path || !existsSync(path)) continue
      const group = parse(path)
      for (const statement of group.statements) {
        if (
          !ts.isVariableStatement(statement) ||
          !statement.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword)
        )
          continue
        for (const declaration of statement.declarationList.declarations)
          if (
            ts.isIdentifier(declaration.name) &&
            declaration.name.text === name &&
            ts.isArrayLiteralExpression(declaration.initializer)
          )
            count += declaration.initializer.elements.length
      }
    }
    for (const path of [join(root, 'README.md'), join(root, 'docs/ARCHITECTURE_NOTES.md')]) {
      if (!existsSync(path)) continue
      const text = readFileSync(path, 'utf8')
      const claims = [...text.matchAll(/(?:^|[^\w])(\d+)\s+MCP\s+tools?\b/gi)].map((match) =>
        Number(match[1]),
      )
      if (claims.some((claim) => claim !== count))
        errors.push(
          `${relative(root, path)} MCP tool count is stale (${claims.join(', ')} claimed; ${count} registered)`,
        )
    }
  }
  return errors
}

async function main() {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const warnings = orphanScriptWarnings(root, pkg)
  const errors = [
    ...workspaceScriptErrors(root, pkg),
    ...absolutePathConfigErrors(root),
    ...(await countDriftErrors(root)),
  ]
  for (const warning of warnings) console.warn(`WARN: ${warning}`)
  for (const error of errors) console.error(`ERROR: ${error}`)
  if (errors.length) {
    console.error(`\ncheck:scripts: ${errors.length} error(s)`)
    process.exitCode = 1
  } else
    console.log(
      `check:scripts: OK (${readdirSync(join(root, 'scripts')).filter((f) => !f.startsWith('.') && f !== 'archive' && f !== 'node_modules').length} script files, ${warnings.length} warning(s))`,
    )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
