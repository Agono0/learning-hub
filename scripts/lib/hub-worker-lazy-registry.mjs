/**
 * Build-time lazy loading for the hub worker's handler table.
 *
 * `apps/web/src/hub/handlers-registry.ts` imports every runtime-neutral handler module
 * (`import * as x from '../server/handlers/…/route'`, about a thousand of them) so the registry
 * works as plain source for tests, Next and the registration check. Bundled as written, that puts
 * all handlers, and everything only they import (most of `packages/db/src/repos`, the AI provider
 * adapters, zod schemas), into the chunk a visitor must download before the worker can answer its
 * first request.
 *
 * The registry only needs two things at boot: the path of each route and which HTTP methods the
 * module exports. It does not need the handler code until a request for that route arrives. So the
 * worker bundle rewrites the registry (the source file is not touched):
 *
 *   - each `import * as x from '<handler>'` becomes `const x = lazyRoute(() => import(<domain>), [methods])`,
 *     where the methods come from a first esbuild pass over the handler modules (their real exports,
 *     re-exports included);
 *   - handlers are grouped by their first directory (`databases/**`, `pages/**`, …) into one
 *     virtual module per domain, so a route's first call costs one chunk fetch, not one per route;
 *   - the stub for each method awaits the domain chunk and forwards the call with the same
 *     `(request, context)` arguments. `add()`, `matchRoute()` and the route table are unchanged, so
 *     matching precedence, params and the 404 path behave exactly as before.
 *
 * Handler modules now evaluate on first use of their domain instead of at worker start. A handler
 * module with a load-time side effect other code depends on would show up as a failing request in
 * that domain; the registry check and the route tests still run against the unmodified source.
 */
import { dirname, resolve } from 'node:path'
import { build } from 'esbuild'

export const REGISTRY_FILE = 'apps/web/src/hub/handlers-registry.ts'
const HANDLER_IMPORT =
  /^import \* as ([A-Za-z0-9_$]+) from '(\.\.\/server\/handlers\/([^']+))'\r?$/gm
const DOMAIN_PREFIX = 'hub-lazy-domain:'
const HUB_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

/** Domain chunk a handler belongs to: its first directory under server/handlers. */
export function domainOf(handlerPath) {
  const [first] = handlerPath.split('/')
  return first.replace(/[^A-Za-z0-9._-]/g, '_')
}

/** Every `import * as name from '<handler>'` in the registry source. */
export function parseHandlerImports(source) {
  return [...source.matchAll(HANDLER_IMPORT)].map((m) => ({
    name: m[1],
    spec: m[2],
    domain: domainOf(m[3]),
  }))
}

/**
 * Which of GET/POST/PUT/PATCH/DELETE each handler module exports. Read from esbuild's metafile of
 * the entry points, so `export const GET = …`, `export { GET } from …` and `export *` all count.
 * @returns {Promise<Map<string, string[]>>} spec -> methods
 */
async function discoverMethods(imports, registryDir, baseOptions) {
  const specs = [...new Set(imports.map((i) => i.spec))]
  const result = await build({
    ...baseOptions,
    entryPoints: specs.map((spec, i) => ({ in: resolve(registryDir, spec), out: `m${i}` })),
    outdir: resolve(registryDir, '.lazy-registry-probe'),
    entryNames: '[name]',
    chunkNames: 'c/[name]-[hash]',
    assetNames: 'c/[name]-[hash]',
    splitting: true,
    write: false,
    metafile: true,
  })
  const byOut = new Map(
    Object.entries(result.metafile.outputs)
      .filter(([, o]) => o.entryPoint)
      .map(([file, o]) => [file.replace(/^.*\/(m\d+)\.js$/, '$1'), o.exports]),
  )
  const methods = new Map()
  specs.forEach((spec, i) => {
    const exported = byOut.get(`m${i}`)
    if (!exported) throw new Error(`[hub-worker] no exports found for handler ${spec}`)
    methods.set(
      spec,
      HUB_METHODS.filter((m) => exported.includes(m)),
    )
  })
  return methods
}

const PRELUDE = `
/** Build-time stub: loads the handler's domain chunk on the first call, then forwards the call. */
function lazyRoute(load, methods) {
  let loading
  const mod = {}
  for (const method of methods) {
    mod[method] = async (req, ctx) => {
      loading ??= load().catch((err) => {
        loading = undefined
        throw err
      })
      return (await loading)[method](req, ctx)
    }
  }
  return mod
}
`

/**
 * esbuild plugin: serve the registry rewritten as above, and the per-domain virtual modules.
 * `baseOptions` are the build options the probe pass shares with the real build (aliases, tsconfig,
 * loaders), minus anything about output.
 */
export async function lazyRegistryPlugin(root, readFile, baseOptions) {
  const registry = resolve(root, REGISTRY_FILE)
  const registryDir = dirname(registry)
  const domains = new Map()
  const prepare = async () => {
    const source = await readFile(registry, 'utf8')
    const imports = parseHandlerImports(source)
    if (imports.length === 0)
      throw new Error('[hub-worker] no handler imports found in the registry')
    const methods = await discoverMethods(imports, registryDir, baseOptions)
    for (const { name, spec, domain } of imports) {
      if (!domains.has(domain)) domains.set(domain, [])
      domains.get(domain).push({ name, spec })
    }
    const stubs = imports
      .map(
        ({ name, spec, domain }) =>
          `const ${name} = lazyRoute(() => import(${JSON.stringify(DOMAIN_PREFIX + domain)}).then((d) => d.${name}), ${JSON.stringify(methods.get(spec))})`,
      )
      .join('\n')
    const rest = source.replace(HANDLER_IMPORT, '')
    return {
      contents: `${PRELUDE}\n${stubs}\n${rest}`,
      count: imports.length,
      domains: domains.size,
    }
  }
  // The probe build finishes before the real build starts: two esbuild runs at once doubled the
  // peak memory and killed the service on a 2 GB machine.
  const out = await prepare()
  return {
    name: 'hub-lazy-registry',
    setup(build) {
      build.onResolve({ filter: /^hub-lazy-domain:/ }, (args) => ({
        path: args.path,
        namespace: 'hub-lazy',
      }))
      build.onLoad({ filter: /.*/, namespace: 'hub-lazy' }, async (args) => {
        const members = domains.get(args.path.slice(DOMAIN_PREFIX.length)) ?? []
        return {
          contents: members
            .map((m) => `export * as ${m.name} from ${JSON.stringify(m.spec)}`)
            .join('\n'),
          loader: 'ts',
          resolveDir: registryDir,
        }
      })
      build.onLoad({ filter: /handlers-registry\.ts$/ }, async (args) => {
        if (args.path !== registry) return undefined
        return { contents: out.contents, loader: 'ts', resolveDir: registryDir }
      })
    },
  }
}
