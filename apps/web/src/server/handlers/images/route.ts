/**
 * /api/images — upload an image for occlusion cards. Bytes are persisted by the
 * ImageStore port (src/server/storage.ts — base64 in the images.data column;
 * no filesystem write), which also registers the `images` row. This route only
 * validates (MIME allow-list + 8MB cap live HERE by design) and relays.
 * POST multipart/form-data: { file } → { id, filename, mime }
 */
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { getImageStore } from '@/server/storage'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const MAX_BYTES = 8 * 1024 * 1024

/**
 * Stable refusals, so the deck editor can say them in the person's language instead of the English
 * message (#6445). Same shape as `backup/route.ts` and `pages/route.ts`: the code rides next to
 * `error` and never replaces it.
 */
export const IMAGE_FILE_REQUIRED = 'image_file_required'
export const IMAGE_TYPE_UNSUPPORTED = 'image_type_unsupported'
export const IMAGE_TOO_LARGE = 'image_too_large'
const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  let form: FormData
  try {
    form = await req.formData()
  } catch {
    throw new ApiError(400, 'file required (multipart)', undefined, IMAGE_FILE_REQUIRED)
  }
  const file = form.get('file')
  if (!(file instanceof File))
    return Response.json(
      { error: 'file required (multipart)', code: IMAGE_FILE_REQUIRED },
      { status: 400 },
    )
  if (!ALLOWED.has(file.type))
    return Response.json(
      { error: `unsupported type: ${file.type}`, code: IMAGE_TYPE_UNSUPPORTED },
      { status: 400 },
    )
  if (file.size > MAX_BYTES)
    // The refusal carries the cap it refused on: the deck editor says it in the person's language,
    // and a sentence that states a limit must state the limit the server actually enforces.
    throw new ApiError(
      400,
      'image exceeds 8MB',
      { limitMb: MAX_BYTES / (1024 * 1024) },
      IMAGE_TOO_LARGE,
    )

  const ext =
    (file.name.split('.').pop() ?? 'png').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'png'
  const stored = await getImageStore().put(new Uint8Array(await file.arrayBuffer()), ext, file.type)
  return Response.json(
    { ok: true, id: stored.rowId, filename: stored.id, mime: file.type },
    { status: 201 },
  )
})
