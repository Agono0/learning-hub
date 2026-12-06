// Lets plain `node --import ./scripts/lib/ts-extensionless.mjs <script>` load the repo's
// TypeScript catalogs, which import siblings without an extension (`./lanes/ar`).
// Node's own resolver does not try `.ts`; this hook retries with it.
import { register } from 'node:module'

register(
  'data:text/javascript,' +
    encodeURIComponent(`
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context)
  } catch (error) {
    if (!['ERR_MODULE_NOT_FOUND', 'ERR_UNSUPPORTED_DIR_IMPORT'].includes(error?.code) || !/^[./]/.test(specifier)) throw error
    for (const suffix of ['.ts', '.tsx', '/index.ts']) {
      try {
        return await next(specifier + suffix, context)
      } catch {}
    }
    throw error
  }
}`),
  import.meta.url,
)
