/**
 * RSM-007: a notebook resumes on its last page and zoom, with the tool state and
 * never with a selection: a restored selection would be a destructive surprise,
 * because the next stroke would replace what the reader had selected.
 */
export interface InkResume {
  docId: string
  page: number
  zoom: number
  tool?: string
  updatedAt: string
}

export const INK_ZOOM_MIN = 0.25
export const INK_ZOOM_MAX = 4

export function saveInkResume(input: Omit<InkResume, 'zoom'> & { zoom: number }): InkResume {
  const resume: InkResume = {
    docId: input.docId,
    page: Math.max(1, Math.trunc(input.page) || 1),
    zoom: Math.min(
      INK_ZOOM_MAX,
      Math.max(INK_ZOOM_MIN, Number.isFinite(input.zoom) ? input.zoom : 1),
    ),
    updatedAt: input.updatedAt,
  }
  if (input.tool) resume.tool = input.tool
  return resume
}

/** Rule 5: a crash keeps the last saved page, so a resume always has something to open. */
export function restoreInkResume(
  resume: InkResume | null,
  fallbackPage = 1,
): { page: number; zoom: number; tool?: string } {
  if (!resume) return { page: fallbackPage, zoom: 1 }
  const restored: { page: number; zoom: number; tool?: string } = {
    page: resume.page,
    zoom: resume.zoom,
  }
  if (resume.tool) restored.tool = resume.tool
  return restored
}
