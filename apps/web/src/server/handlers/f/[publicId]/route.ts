/**
 * GET /api/f/:publicId — the published form as a submitter sees it
 * (FRS-001): title, description, fields, help text and the consent text.
 * Never the database name, other rows or the workspace name (rule 8). A
 * closed form answers the closed state (rule 4); a draft or unknown link
 * returns the same not-found (rule 9). The response carries noindex and a
 * restrictive referrer policy (rule 10).
 *
 * A scheduled form answers the pre-opening state instead (SOP-001 rule 2,
 * SOP-002 rules 1 and 2): the form's own title, description and opening
 * moment, and never the questions, because the questions are the thing being
 * waited for. The same `formPhase` call the submit path makes decides it, so
 * the page and the API cannot disagree about whether the form is open.
 */
import './public-form-lane-catalogs'
import { countSubmissions, getFormByPublicId, listFormFields } from '@learning-hub/db/repos/forms'
import {
  UPLOAD_DEFAULTS,
  platformMarkState,
  estimateForWelcome,
  formatOpeningMoment,
  formPhase,
  isPubliclyVisible,
  readTimeEstimate,
  readWelcomeScreen,
  type UploadRules,
  welcomeForPage,
} from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { notFound, publicIdParam } from '../../forms/guard'

export const access = { public: true, scope: 'possession' } as const

const publicHeaders = {
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex',
  'cache-control': 'no-store',
}

export const GET = withRoute(async (req: Request) => {
  const form = getFormByPublicId(publicIdParam(req))
  if (!form || !isPubliclyVisible(form.state)) return notFound()
  const settings = form.settings as {
    consentText?: string
    language?: string
    timezone?: string
    collectsSensitiveData?: boolean
    uploads?: UploadRules
    /** PMK-001's per-workspace switch. The workspace settings row does not
     * exist yet, so the flag rides the form settings until it lands; the state
     * itself is decided by `platformMarkState`, which is the one place the
     * plan gate is read. */
    hidePlatformMark?: boolean
    properties?: { id: string; config?: { options?: { id: string; label: string }[] } }[]
  }
  const language = settings.language ?? 'en'
  const phase = formPhase(form as never, countSubmissions(form.id), new Date().toISOString())
  if (phase.phase === 'scheduled') {
    // SOP-002 rule 1: the title, the owner's stated face and the moment, with
    // its zone, and never a field. The zone falls back to the form's own
    // declared zone, then UTC, so a moment is always shown with one.
    const zone = form.opensAtTz ?? settings.timezone ?? 'UTC'
    return Response.json(
      {
        state: 'scheduled',
        title: form.title,
        description: form.description,
        language,
        opensAt: form.opensAt,
        timezone: zone,
        openingText: formatOpeningMoment(form.opensAt ?? '', zone, language),
      },
      { status: 200, headers: publicHeaders },
    )
  }
  if (phase.phase === 'closed')
    return Response.json(
      { state: 'closed', reason: phase.reason ?? 'switch', title: form.title },
      { status: 200, headers: publicHeaders },
    )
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
      language,
      consentText: settings.consentText ?? '',
      sensitiveDataWarning: settings.collectsSensitiveData === true,
      // TMF-001 rule 1: the window is disclosed before anyone starts, so the
      // page needs it with the rest of the definition. Null means untimed.
      timeLimitMinutes: form.timeLimitMinutes ?? null,
      fields,
      // WSC-001: the welcome screen travels with the definition only when the
      // respondent should see it (a resumed response and an empty screen skip
      // it), so the page never has to decide.
      welcome: welcomeForPage(readWelcomeScreen(settings as Record<string, unknown>), {
        questionCount: fields.length,
        resumed: false,
      }),
      // FTE-001 rule 3: the estimate is shown where a respondent decides
      // whether to start, in their own language, and never computed here.
      timeEstimate: estimateForWelcome(readTimeEstimate(settings as Record<string, unknown>), {
        language: settings.language ?? 'en',
        closesAt: form.closesAt,
        roomForBoth: true,
      }),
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
