/**
 * GET /api/f/:publicId — the published form as a submitter sees it
 * (FRS-001): title, description, fields, help text and the consent text.
 * Never the database name, other rows or the workspace name (rule 8). A
 * closed form answers the closed state (rule 4); a draft or unknown link
 * returns the same not-found (rule 9). The response carries noindex and a
 * restrictive referrer policy (rule 10).
 */
import { getFormByPublicId, listFormFields } from '@learning-hub/db'
import { UPLOAD_DEFAULTS, platformMarkState, type UploadRules } from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { notFound, publicIdParam } from '../../forms/guard'

const publicHeaders = {
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex',
  'cache-control': 'no-store',
}

export const GET = withRoute(async (req: Request) => {
  const form = getFormByPublicId(publicIdParam(req))
  if (!form || form.state === 'draft' || form.state === 'broken') return notFound()
  if (form.state === 'closed')
    return Response.json(
      { state: 'closed', reason: form.closedReason ?? 'switch', title: form.title },
      { status: 200, headers: publicHeaders },
    )
  const settings = form.settings as {
    consentText?: string
    language?: string
    collectsSensitiveData?: boolean
    uploads?: UploadRules
    /** PMK-001's per-workspace switch. The workspace settings row does not
     * exist yet, so the flag rides the form settings until it lands; the state
     * itself is decided by `platformMarkState`, which is the one place the
     * plan gate is read. */
    hidePlatformMark?: boolean
    properties?: { id: string; config?: { options?: { id: string; label: string }[] } }[]
  }
  // Choice fields need their options on the page. Only id and label leave
  // the server: no colour, no property name (rule 8).
  const optionsOf = (propertyId: string) =>
    (settings.properties?.find((p) => p.id === propertyId)?.config?.options ?? []).map((o) => ({
      id: o.id,
      label: o.label,
    }))
  const fields = listFormFields(form.id).map((f) => ({
    id: f.id,
    type: f.propertyType,
    label: f.label,
    help: f.help,
    required: f.required,
    readOnly: f.readOnly,
    rules: f.rules,
    options:
      f.propertyType === 'select' || f.propertyType === 'multi_select'
        ? optionsOf(f.propertyId)
        : [],
  }))
  return Response.json(
    {
      state: 'published',
      title: form.title,
      description: form.description,
      language: settings.language ?? 'en',
      consentText: settings.consentText ?? '',
      sensitiveDataWarning: settings.collectsSensitiveData === true,
      fields,
      // PMK-001: free-plan pages carry the credit line, and the page is told
      // whether it shows and whether this workspace may hide it at all. No
      // stored plan exists yet, so the resolver answers for the free plan,
      // which is also ENT-002 rule 8's default for an unknown plan.
      platformMark: platformMarkState({
        planId: 'free',
        hideMark: settings.hidePlatformMark === true,
      }),
      // FFM-006 rule 1: the per-file and per-submission limits and the
      // accepted types are shown before upload. The daily storage cap is
      // for the builder only (rule 10) and is not sent here.
      uploads: settings.uploads
        ? {
            maxFileBytes: settings.uploads.maxFileBytes ?? UPLOAD_DEFAULTS.maxFileBytes,
            maxFiles: settings.uploads.maxFiles ?? UPLOAD_DEFAULTS.maxFiles,
            acceptedMimes: settings.uploads.acceptedMimes ?? [...UPLOAD_DEFAULTS.acceptedMimes],
          }
        : null,
    },
    { headers: publicHeaders },
  )
})
