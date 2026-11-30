import { z } from 'zod'
import { createStoredPage, listStoredPages, searchStoredPages } from '@learning-hub/db'
import { PageError as CorePageError } from '@learning-hub/core/pages/index'
import { ApiError, readJson, withRoute } from '@/lib/api'

/** Page contracts fail closed and do not reveal targets outside the requested scope. */
export async function pageAction<T>(fn: () => T | Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof CorePageError)
      throw new ApiError(
        error.code === 'not_found' || error.code === 'workspace_unavailable'
          ? 404
          : error.code === 'locked'
            ? 409
            : 400,
        error.message,
        { code: error.code },
      )
    throw error
  }
}
export function pageScope(req: Request): string {
  const id = new URL(req.url).searchParams.get('workspaceId')
  if (!id || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id))
    throw new ApiError(400, 'A valid workspaceId is required')
  return id
}
const schema = z
  .object({
    id: z
      .string()
      .regex(/^[0-9A-HJKMNP-TV-Z]{26}$/)
      .optional(),
    title: z.string().max(4096).default(''),
    parentId: z.string().nullable().optional(),
    markdown: z.string().max(500000).optional(),
  })
  .strict()
export const GET = withRoute(async (req: Request) =>
  pageAction(() =>
    Response.json({
      pages: new URL(req.url).searchParams.has('q')
        ? searchStoredPages(pageScope(req), new URL(req.url).searchParams.get('q') ?? '')
        : listStoredPages(pageScope(req), new URL(req.url).searchParams.get('trash') === '1'),
    }),
  ),
)
export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, schema)
  return pageAction(() =>
    Response.json(
      { page: createStoredPage({ ...body, workspaceId: pageScope(req) }) },
      { status: 201 },
    ),
  )
})
