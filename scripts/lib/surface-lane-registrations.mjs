import { isAbsolute, normalize as pathNormalize, resolve } from 'node:path'

/** Resolve static local imports and lane registrations reachable from each surface's files. */
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']
const STATIC_IMPORT =
  /^\s*(?:import\s+(?:[^'";]*?\s+from\s*)?|export\s+(?:[^'";]*?\s+from\s*))(['"])([^'"\n]+)\1/gm
const DYNAMIC_IMPORT = /\bimport\s*\(([^)]*)\)/g
const REGISTER = /\bregisterLaneCatalogs\s*\(\s*\{([\s\S]*?)\}\s*\)/g
const NON_SOURCE =
  /\.(?:css|scss|sass|less|json|svg|png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|mp[34]|pdf)$/i

function localSpecifier(specifier) {
  return specifier.startsWith('.') || specifier.startsWith('@/')
}

function candidates(path) {
  const explicit = SOURCE_EXTENSIONS.find((extension) => path.endsWith(extension))
  if (explicit) {
    const stem = path.slice(0, -explicit.length)
    const substitutes = {
      '.js': ['.ts', '.tsx'],
      '.jsx': ['.tsx'],
      '.mjs': ['.mts'],
      '.cjs': ['.cts'],
    }
    return [path, ...(substitutes[explicit] ?? []).map((extension) => `${stem}${extension}`)]
  }
  return [
    ...SOURCE_EXTENSIONS.map((extension) => `${path}${extension}`),
    ...SOURCE_EXTENSIONS.map((extension) => `${path}/index${extension}`),
  ]
}

function registeredLanes(objectBody) {
  const lanes = []
  let depth = 1
  let index = 0
  while (index < objectBody.length) {
    const character = objectBody[index]
    if (character === '"' || character === "'") {
      const quote = character
      let end = index + 1
      while (end < objectBody.length) {
        if (objectBody[end] === '\\') {
          end += 2
          continue
        }
        if (objectBody[end] === quote) break
        end++
      }
      if (depth === 1) {
        let after = end + 1
        while (/\s/.test(objectBody[after] ?? '')) after++
        if (objectBody[after] === ':') lanes.push(objectBody.slice(index + 1, end))
      }
      index = end + 1
      continue
    }
    if (character === '{') depth++
    else if (character === '}') depth--
    index++
  }
  return lanes
}

/** Each root is independent, so registrations from unrelated files are never credited. */
export function resolveSurfaceRegistrations({ surfaces, readFile, isFile, aliases = [] }) {
  const results = new Map()
  const resolveImport = (from, specifier) => {
    let base
    if (specifier.startsWith('@/')) base = aliases[0] ? `${aliases[0]}/${specifier.slice(2)}` : null
    else if (specifier.startsWith('.'))
      base = `${from.slice(0, from.lastIndexOf('/') + 1)}${specifier}`
    else return null
    if (NON_SOURCE.test(specifier)) return { ignored: true }
    if (!base) return { unresolved: specifier }
    const resolvedPath = candidates(normalize(base)).find(isFile)
    return resolvedPath ? { path: resolvedPath } : { unresolved: specifier }
  }

  for (const [surface, roots] of surfaces) {
    const byRoot = new Map()
    const fallbacks = new Set()
    for (const root of roots) {
      const visited = new Set()
      const registrations = new Set()
      const rootFallbacks = new Set()
      let unresolved = false
      const pending = [root]
      while (pending.length) {
        const file = normalize(pending.pop())
        if (visited.has(file) || !isFile(file)) continue
        visited.add(file)
        const text = readFile(file)
        for (const match of text.matchAll(REGISTER)) {
          for (const lane of registeredLanes(match[1])) registrations.add(lane)
        }
        for (const match of text.matchAll(STATIC_IMPORT)) {
          const specifier = match[2]
          if (!localSpecifier(specifier)) continue
          const resolved = resolveImport(file, specifier)
          if (resolved?.path) pending.push(resolved.path)
          else if (specifier.startsWith('@/server/handlers/')) {
            rootFallbacks.add(
              `${file}: excluded server-only alias root, not a lane surface (${specifier})`,
            )
          } else if (!resolved?.ignored) {
            unresolved = true
            rootFallbacks.add(`${file}: unresolved local import ${specifier}`)
          }
        }
        for (const match of text.matchAll(DYNAMIC_IMPORT)) {
          const argument = match[1].trim()
          const literal = /^(['"])([^'"]+)\1$/.exec(argument)
          if (literal && !localSpecifier(literal[2])) continue
          if (!literal) {
            if (/\.\.?\/|@\//.test(argument))
              rootFallbacks.add(`${file}: non-literal dynamic import`)
            continue
          }
          const resolved = resolveImport(file, literal[2])
          if (resolved?.path) pending.push(resolved.path)
          else if (literal[2].startsWith('@/server/handlers/')) {
            rootFallbacks.add(
              `${file}: excluded server-only alias root, not a lane surface (${literal[2]})`,
            )
          } else if (!resolved?.ignored) {
            unresolved = true
            rootFallbacks.add(`${file}: unresolved dynamic local import ${literal[2]}`)
          }
        }
      }
      for (const fallback of rootFallbacks) fallbacks.add(fallback)
      byRoot.set(normalize(root), {
        lanes: unresolved ? new Set() : registrations,
        registrations,
        unresolved,
        fallbacks: [...rootFallbacks].sort(),
        visited: [...visited].sort(),
      })
    }
    results.set(surface, {
      lanes: new Set([...byRoot.values()].flatMap((result) => [...result.lanes])),
      fallbacks: [...fallbacks].sort(),
      unresolved: [...byRoot.values()].some((result) => result.unresolved),
      byRoot,
    })
  }
  return results
}

function normalize(path) {
  const absolute = isAbsolute(path) ? path : resolve(path)
  return pathNormalize(absolute).replaceAll('\\', '/')
}
