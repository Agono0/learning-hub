/**
 * The question list a server-rendered form page needs, shared by the plain
 * page (NJS-001) and the embed page (EMB-001): same fields, same options,
 * same rules, so the two surfaces can never drift apart.
 */
import { listFormFields, type FormRow } from '@learning-hub/db'
import type { PlainQuestion } from '@learning-hub/core/forms'

/** Every field of the form as a plain question, options resolved. */
export function plainQuestionsOf(form: FormRow): PlainQuestion[] {
  const settings = form.settings as {
    properties?: { id: string; config?: { options?: { id: string; label: string }[] } }[]
  }
  // Choice fields need their options on the page. Only id and label leave the
  // server, exactly as the scripted page does (FRS-001 rule 8).
  const optionsOf = (propertyId: string) =>
    (settings.properties?.find((p) => p.id === propertyId)?.config?.options ?? []).map((o) => ({
      id: o.id,
      label: o.label,
    }))
  return listFormFields(form.id).map((field) => {
    const rules = (field.rules ?? {}) as {
      maxChars?: number
      min?: number
      max?: number
      visibleWhen?: unknown
    }
    const type = String(field.propertyType)
    return {
      id: field.id,
      label: field.label,
      help: field.help,
      required: field.required,
      readOnly: field.readOnly,
      propertyType: type,
      options: type === 'select' || type === 'multi_select' ? optionsOf(field.propertyId) : [],
      maxChars: rules.maxChars,
      min: rules.min,
      max: rules.max,
      conditional: rules.visibleWhen !== undefined,
    }
  })
}

/**
 * True when the form collects a file upload (EMB-001 rule 7): the owner turned
 * files on in the settings (FFM-006), or a file field exists at all.
 */
export function formHasFileUpload(form: FormRow): boolean {
  const settings = form.settings as { uploads?: unknown }
  if (settings.uploads) return true
  return listFormFields(form.id).some(
    (field) => String(field.propertyType).replace(/_/g, '-') === 'file',
  )
}
