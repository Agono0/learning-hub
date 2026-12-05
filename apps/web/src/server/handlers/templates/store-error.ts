/**
 * Map the template store's tagged errors to HTTP. `exists` is a conflict, a missing row is a
 * 404, and anything the core validators refused is a 400. Anything else keeps bubbling to
 * withRoute's sanitized 500.
 */
import { TemplateStoreError } from '@learning-hub/db/repos/template-builder'
import { ApiError } from '@/lib/api'

export function mapTemplateStoreError(err: unknown): never {
  if (err instanceof TemplateStoreError) {
    const status = err.code === 'exists' ? 409 : err.code === 'not-found' ? 404 : 400
    throw new ApiError(status, err.message, { code: err.code })
  }
  throw err
}
