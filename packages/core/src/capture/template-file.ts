/**
 * The template file format (spec 17.04, TPL-008).
 *
 * A template travels as a small JSON file that names its schema by name and not by id, so a template
 * exported from one workspace can be imported into another. The file carries the template and
 * nothing about the person: no item, no value they typed, no database id. An import maps property
 * names to the target and reports the ones it could not map rather than dropping them quietly.
 */

export const TEMPLATE_FILE_VERSION = 1
export const TEMPLATE_FILE_MAX_BYTES = 1024 * 1024

export interface TemplateFile {
  version: number
  schemaName: string
  name: string
  body: string
  properties: string[]
  variables: string[]
}

export interface TemplateSource {
  name: string
  body: string
  properties: string[]
  variables: string[]
}

/** The exported file: the version and the schema name, and nothing about the person (rules 1 and 5). */
export function exportTemplate(
  template: TemplateSource,
  schemaName: string,
): {
  file: TemplateFile
  includesUserData: false
} {
  return {
    file: {
      version: TEMPLATE_FILE_VERSION,
      schemaName,
      name: template.name,
      body: template.body,
      properties: [...template.properties],
      variables: [...template.variables],
    },
    includesUserData: false,
  }
}

/** A file over 1 MB is refused with the limit named (rule 4). */
export function fileTooLarge(byteSize: number): { refused: boolean; limitBytes: number } {
  return { refused: byteSize > TEMPLATE_FILE_MAX_BYTES, limitBytes: TEMPLATE_FILE_MAX_BYTES }
}

/** Import maps property names onto the target database and reports what it could not map (rule 2). */
export function importTemplate(
  file: TemplateFile,
  target: { schemaName: string; properties: string[] },
): {
  accepted: boolean
  schemaMatches: boolean
  mapped: { from: string; to: string }[]
  unmapped: string[]
} {
  const mapped: { from: string; to: string }[] = []
  const unmapped: string[] = []
  for (const property of file.properties) {
    if (target.properties.includes(property)) mapped.push({ from: property, to: property })
    else unmapped.push(property)
  }
  const schemaMatches = file.schemaName === target.schemaName
  return { accepted: file.version === TEMPLATE_FILE_VERSION, schemaMatches, mapped, unmapped }
}

/**
 * An import never overwrites a template with the same name: it offers rename or replace (rule 3),
 * and nothing is written until one of them is chosen.
 */
export function nameCollision(
  file: TemplateFile,
  existingNames: string[],
): { collision: boolean; choices: ('rename' | 'replace')[]; written: false } {
  if (!existingNames.includes(file.name)) return { collision: false, choices: [], written: false }
  return { collision: true, choices: ['rename', 'replace'], written: false }
}

/** The name a rename lands on: the same name with a counter that is not already taken. */
export function renamedCopy(name: string, existingNames: string[]): string {
  let counter = 2
  let candidate = `${name} (${counter})`
  while (existingNames.includes(candidate)) {
    counter += 1
    candidate = `${name} (${counter})`
  }
  return candidate
}
