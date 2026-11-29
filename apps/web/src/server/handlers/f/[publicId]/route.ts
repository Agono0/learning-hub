/**
 * GET /api/f/:publicId — the published form as a submitter sees it
 * (FRS-001): title, description, fields, help text and the consent text.
 * Never the database name, other rows or the workspace name (rule 8). A
 * closed form answers the closed state (rule 4); a draft or unknown link
 * returns the same not-found (rule 9). The response carries noindex and a
 * restrictive referrer policy (rule 10).
 */
import { getFormByPublicId, listFormFields } from '@learning-hub/db'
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
  }
  const fields = listFormFields(form.id).map((f) => ({
    id: f.id,
    type: f.propertyType,
    label: f.label,
    help: f.help,
    required: f.required,
    readOnly: f.readOnly,
    rules: f.rules,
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
    },
    { headers: publicHeaders },
  )
})
