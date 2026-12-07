/**
 * Every HTTP handler module under apps/web/src/server/handlers must be registered in the hub's
 * static registry (apps/web/src/hub/handlers-registry.ts), which is what the Tauri/webview runtime
 * serves. A handler with a green unit test and an app/api route answers in the browser and 404s in
 * the hub, and no handler-level test can see that: the web route is a reader, so the module looks
 * wired from every direction the fast checks look.
 *
 * This is the companion of check-handler-reachability.mjs and covers the direction that had no
 * cheap check. That one asserts handler -> app/api route and runs in about 0.2s; this one asserts
 * handler -> registry and had no equivalent, so a lane could add a handler, run the fast check,
 * see green, and ship a route the hub cannot serve. Measured on main at babb99d8: 32 handler
 * modules were added in one day with a web route and no registration, which is the defect this
 * exists to catch before it is pushed rather than after.
 *
 * A handler that legitimately has no hub registration (a web-only route, a Next-specific edge)
 * needs an entry in scripts/hub-registry-exemptions.json whose reason says why that is right. A
 * bare name with no reason fails, and so does an exemption for a handler that no longer exists or
 * is now registered. The exemptions file starts empty on purpose: today's 32 are debt, not
 * legitimate exceptions, and they belong to the units that own those routes.
 *
 * What this does NOT check, because it needs the app/api tree and the method set: that every
 * method a route exports is registered at the matching path, and that every registered route has a
 * shim. apps/web/tests/hub-registry.test.ts covers both; this script is the one-second signal, not
 * a replacement for it.
 *
 * Run via `npm run check:hub-registry`. Companion tests: apps/web/tests/hub-registry.test.ts over
 * the live tree, apps/web/tests/hub-registry-find-problems.test.ts over findProblems itself (#6958).
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const MIN_REASON = 20

/**
 * handlers: [{ rel, source }]   rel is the folder under handlers, e.g. "databases/[id]/merge"
 * registry: string              text of apps/web/src/hub/handlers-registry.ts
 * exemptions: { [rel]: reason }
 */
export function findProblems({ handlers, registry, exemptions, nonApiRouted = new Set() }) {
  const problems = []
  const imports = [
    ...registry.matchAll(/import \* as (\w+) from '\.\.\/server\/handlers\/([^']+)'/g),
  ]
  const adds = [...registry.matchAll(/add\('([^']+)',\s*(\w+)\)/g)]

  const importedPaths = new Set(imports.map((m) => m[2].replace(/\/route$/, '')))
  const importedVars = new Set(imports.map((m) => m[1]))
  const addedVars = new Set(adds.map((m) => m[2]))

  const known = new Set(handlers.map((h) => h.rel))
  for (const h of handlers) {
    const exempt = Object.prototype.hasOwnProperty.call(exemptions, h.rel)
    if (importedPaths.has(h.rel)) {
      if (exempt)
        problems.push({
          rel: h.rel,
          kind: 'stale-exemption',
          note: 'now registered, remove the exemption',
        })
      continue
    }
    if (exempt) continue
    // A handler whose route file lives outside app/api is served, just not by a registry entry.
    if (nonApiRouted.has(h.rel)) continue
    problems.push({
      rel: h.rel,
      kind: 'unregistered',
      note: 'the hub registry never imports this handler',
    })
  }

  // The registry's own pairing: an import that is never add()ed is half a registration, and an
  // add() of a variable nothing imports is a route pointing at nothing.
  for (const [mod, path] of imports.map((m) => [m[1], m[2]]))
    if (!addedVars.has(mod))
      problems.push({
        rel: path,
        kind: 'imported-not-added',
        note: `imported as ${mod} but never add()ed`,
      })
  for (const [path, mod] of adds.map((m) => [m[1], m[2]]))
    if (!importedVars.has(mod))
      problems.push({
        rel: path,
        kind: 'added-not-imported',
        note: `add() names ${mod}, which no import defines`,
      })

  // An exact duplicate add() line registers the same module at the same path twice.
  const seen = new Set()
  for (const [path, mod] of adds.map((m) => [m[1], m[2]])) {
    const key = `${path} ${mod}`
    if (seen.has(key))
      problems.push({
        rel: path,
        kind: 'duplicate-add',
        note: `${mod} is registered at this path twice`,
      })
    seen.add(key)
  }

  for (const [rel, reason] of Object.entries(exemptions)) {
    if (!known.has(rel)) problems.push({ rel, kind: 'stale-exemption', note: 'no such handler' })
    else if (typeof reason !== 'string' || reason.trim().length < MIN_REASON)
      problems.push({
        rel,
        kind: 'bare-exemption',
        note: `an exemption needs a reason of at least ${MIN_REASON} characters`,
      })
  }
  return problems
}

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

/**
 * A handler is any module under src/server/handlers that exports an HTTP method - not only a file
 * called route.ts. `share-channels/manifest-route.ts` serves a real route and was invisible to the
 * old filename test, which is how a handler can be served and uncounted at the same time.
 */
function exportsHttpMethod(source) {
  return HTTP_METHODS.some((method) =>
    new RegExp(
      `export\\s+(?:const|async\\s+function|function)\\s+${method}\\b|export\\s*\\{[^}]*\\b${method}\\b`,
    ).test(source),
  )
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name)
    if (name.isDirectory()) walk(p, out)
    else if (name.name.endsWith('.ts')) out.push(p)
  }
  return out
}

/**
 * Handler modules that a route file outside `app/api` imports. The hub registry mirrors `app/api`,
 * so a handler serving a route that lives elsewhere (`app/share/...`) cannot be registered there
 * and is not missing a registration - it is a different category, and the category is decided by
 * finding the route file that imports it, not by a name or a list.
 */
function nonApiRoutedHandlers(root, handlerRoot) {
  const appRoot = join(root, 'apps/web/app')
  const apiRoot = join(appRoot, 'api')
  const routed = new Set()
  const files = existsSync(appRoot) ? walk(appRoot) : []
  for (const file of files) {
    if (file.startsWith(apiRoot + sep)) continue
    const source = readFileSync(file, 'utf8')
    for (const m of source.matchAll(/from\s+'@\/server\/handlers\/([^']+)'/g)) {
      routed.add(m[1].replace(/\/route$/, ''))
    }
  }
  return routed
}

export function loadTree(root) {
  const handlerRoot = join(root, 'apps/web/src/server/handlers')
  const handlers = walk(handlerRoot)
    .map((file) => {
      const source = readFileSync(file, 'utf8')
      if (!exportsHttpMethod(source)) return null
      const parts = relative(handlerRoot, file).split(sep)
      // route.ts is the handler for its folder; any other filename is part of the handler's name.
      const rel =
        parts[parts.length - 1] === 'route.ts'
          ? parts.slice(0, -1).join('/')
          : parts.join('/').replace(/\.ts$/, '')
      return { rel, source }
    })
    .filter(Boolean)
  const registry = readFileSync(join(root, 'apps/web/src/hub/handlers-registry.ts'), 'utf8')
  const exFile = join(root, 'scripts/hub-registry-exemptions.json')
  const exemptions = requireBaseline(exFile, 'exemptions file')
  return {
    handlers,
    registry,
    exemptions,
    nonApiRouted: nonApiRoutedHandlers(root, handlerRoot),
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tree = loadTree(process.cwd())
  const problems = findProblems(tree)
  if (problems.length > 0) {
    for (const p of problems) console.error(`${p.kind}: ${p.rel} (${p.note})`)
    console.error(`${problems.length} handler registration problem(s)`)
    process.exit(1)
  }
  const registered = tree.handlers.filter((h) =>
    new RegExp(
      `from '\\.\\./server/handlers/${h.rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/route)?'`,
    ).test(tree.registry),
  ).length
  const nonApi = tree.handlers.filter((h) => tree.nonApiRouted.has(h.rel)).length
  console.log(
    `handlers ${tree.handlers.length}, registered ${registered}, non-api-route ${nonApi}, ` +
      `unregistered ${tree.handlers.length - registered - nonApi}, exempt ${Object.keys(tree.exemptions).length}`,
  )
  console.log('every handler is registered in the hub registry, or exempt with a reason')
}

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(`check-hub-registry: no ${what} at ${file} - refusing to report "no findings" against nothing`)
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
