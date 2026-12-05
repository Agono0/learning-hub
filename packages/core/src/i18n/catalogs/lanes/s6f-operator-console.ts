/**
 * Slice S6-F, the operator console (spec 15.13 SUP-003 to SUP-005).
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name.
 */
export const en: Record<string, string> = {
  's6f.operator.title': 'Operator console',
  's6f.operator.intro':
    'Every action here comes from the support action catalogue. Each one is recorded with who ran it, on which workspace, why and when, and nothing else is kept.',
  's6f.operator.noSecrets':
    'No secret value can be read or shown here. A parameter that looks like one is refused, not stored.',
  's6f.operator.workspace': 'Workspace',
  's6f.operator.chooseWorkspace': 'Choose a workspace',
  's6f.operator.action': 'Action',
  's6f.operator.effect': 'What it does',
  's6f.operator.undoAvailable': 'Can be undone',
  's6f.operator.undoNone': 'Cannot be undone',
  's6f.operator.disabled': 'Not available: {why}',
  's6f.operator.reason': 'Reason',
  's6f.operator.reasonHint': 'What the customer asked for. It goes in the record.',
  's6f.operator.confirm': 'I read the effect and want to run this permanent action',
  's6f.operator.run': 'Run',
  's6f.operator.running': 'Running…',
  's6f.operator.refused': 'Refused: {why}',
  's6f.operator.done': 'Recorded at {at}.',
  's6f.operator.refusedParams': 'Not stored: {names}',
  's6f.operator.counts':
    '{total, plural, one {# attempt} other {# attempts}} on this workspace, {refused} refused.',
  's6f.operator.audit.title': 'Recent operator actions',
  's6f.operator.audit.empty': 'No operator action has been run on this workspace.',
  's6f.operator.audit.allowed': 'Ran',
  's6f.operator.audit.refused': 'Refused',
  's6f.operator.contentNone': 'No support action reads or writes user content.',
}
