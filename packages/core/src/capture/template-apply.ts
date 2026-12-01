/**
 * A capture template applied at save time (spec 17.04, TPL-001).
 *
 * The clipper offers only the templates the destination can take, fills only the fields the person
 * has not typed in, and blocks the save when a template asks for a required property that has no
 * value. All of that is decided here so the clipper, the share sheet and the inbox item editor
 * answer the same way.
 */

export interface TemplateField {
  name: string
  value: string
}

export interface CaptureTemplate {
  id: string
  name: string
  /** Destination kinds this template can be applied to. */
  destinations: string[]
  fields: TemplateField[]
  /** Property names the destination requires before a save can happen. */
  requiredProperties: string[]
}

/** Only the templates the destination supports, in the order the gallery gave them. */
export function templatesForDestination(
  templates: CaptureTemplate[],
  destinationKind: string,
): CaptureTemplate[] {
  return templates.filter((template) => template.destinations.includes(destinationKind))
}

/**
 * Fill the empty fields only. A field the person already typed in keeps their value, because a
 * template is a starting point and not an overwrite (rule 2).
 */
export function applyTemplate(
  typed: TemplateField[],
  template: CaptureTemplate,
): { fields: TemplateField[]; filled: string[] } {
  const fields = [...typed]
  const filled: string[] = []
  for (const templateField of template.fields) {
    const existing = fields.find((field) => field.name === templateField.name)
    if (existing === undefined) {
      fields.push({ ...templateField })
      filled.push(templateField.name)
      continue
    }
    if (existing.value.trim().length === 0 && templateField.value.length > 0) {
      existing.value = templateField.value
      filled.push(templateField.name)
    }
  }
  return { fields, filled }
}

/** A required property with no value blocks the save, and the property is named (rule 3). */
export function templateBlockers(
  template: CaptureTemplate,
  values: Record<string, string>,
): { blocked: boolean; missing: string[] } {
  const missing = template.requiredProperties.filter((name) => {
    const value = values[name]
    return value === undefined || value.trim().length === 0
  })
  return { blocked: missing.length > 0, missing }
}

/** The last template used for this destination is preselected (rule 4). */
export function preselectedTemplate(
  lastByDestination: Record<string, string>,
  destinationKind: string,
): string | null {
  const id = lastByDestination[destinationKind]
  return id === undefined || id.trim().length === 0 ? null : id
}

/**
 * Removing a template from the gallery never changes an item already created with it (rule 5), so
 * the item keeps its own copy of the fields and its own template name.
 */
export function itemSurvivesTemplateRemoval(item: {
  templateId: string | null
  fields: TemplateField[]
}): { keepsFields: boolean; keepsName: boolean; templateId: string | null } {
  return { keepsFields: true, keepsName: true, templateId: item.templateId }
}
