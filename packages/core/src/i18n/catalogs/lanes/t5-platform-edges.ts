/**
 * Message keys owned by T5 platform edges and the device matrix. The screen at
 * `/diagnostics/platform-edges` labels every row it renders with one of the `edge.*` keys here, so a
 * row's label and its verdict cannot drift apart: the report names the key, the catalog supplies the
 * words, in both locales, in this file only.
 */
export const en: Record<string, string> = {
  't5.edges.find.count':
    '{count, plural, zero {no rows match} one {# row matches} two {# rows match} few {# rows match} many {# rows match} other {# rows match}}',
  't5.edges.find.idle':
    '{count, plural, zero {no rows across the report} one {# row across the report} two {# rows across the report} few {# rows across the report} many {# rows across the report} other {# rows across the report}}',
  't5.edges.fact.shell': 'Shell: {value}',
  'platform.device.section.connection.title': 'Connection',
  'platform.device.section.connection.subtitle':
    'What the shell can say about the link right now, and which of it rests on measurement.',
  'platform.device.row.connectionPlatform': 'Platform signal',
  'platform.device.row.connectionProbe': 'Reachability probe',
  'platform.device.row.connectionApi': 'Our API',
  'platform.device.row.connectionState': 'Connection state',
  'platform.device.row.connectionBanner': 'Banner',
  'platform.device.row.connectionBasis': 'Decided from',
  'platform.device.row.connectionFlaps': 'Changes in the flap window',
  'platform.device.row.coarseTargetFloor': 'Coarse pointer target',
  'platform.device.row.wcagTargetFloor': 'Smallest WCAG target',
  'platform.device.section.floor.title': 'Install floor and pairing socket',
  'platform.device.section.floor.subtitle':
    'What the oldest supported install is, what an interrupted or downgraded install does, and where the desktop app pairs.',
  'platform.device.row.windowsFloor': 'Oldest supported Windows',
  'platform.device.row.partialInstall': 'Interrupted install',
  'platform.device.row.downgrade': 'Downgrade',
  'platform.device.row.integrity': 'Tampered package',
  'platform.device.row.loopback': 'Pairing socket',
  'platform.device.row.loopbackConnections': 'Pairing connections',
  'platform.device.row.pairingToken': 'Pairing token comparison',
  'platform.device.row.pairingSync': 'Pairing token',
  'platform.device.row.buildAge': 'Build age',
  'route.title.diagnostics.platformEdges': 'Platform edges',
  'designer.focus.skipToWidgets': 'Skip to widgets',
  'designer.focus.moved': 'Focus moved to {title}',
  'focus.clock.label': 'Time remaining {time}',
  'diagnostics.hub.platformEdges.title': 'Platform edges',
  'diagnostics.hub.platformEdges.body':
    'The OS, form factor and input edges this device is running under, and the rule the app applies to each one.',
  'diagnostics.hub.platformEdges.line': 'Measured from this device, rule by rule',
  't5.edges.title': 'Platform edges',
  't5.edges.subtitle':
    'What this device is, and which platform rule the app is applying to it right now.',
  't5.edges.error':
    'The edge report could not be read. Nothing on this screen is a measurement until it loads.',
  't5.edges.loading': 'Reading this device…',
  't5.edges.empty.title': 'Nothing matched',
  't5.edges.empty.body':
    'No row on this device matches what you typed. Clear the search to see every edge again.',
  't5.edges.find.label': 'Find an edge',
  't5.edges.find.placeholder': 'gesture, crash, export…',
  't5.edges.find.previous': 'Previous',
  't5.edges.find.next': 'Next',
  't5.edges.fact.os': 'OS: {value}',
  't5.edges.fact.form': 'Form: {value}',
  't5.edges.fact.pointer': 'Pointer: {value}',
  't5.edges.fact.direction': 'Direction: {value}',
  't5.edges.fact.rows':
    '{count, plural, zero {no rules} one {# rule} two {# rules} few {# rules} many {# rules} other {# rules}}',
  't5.edges.section.os': 'Operating system',
  't5.edges.section.form': 'Form factor and screen',
  't5.edges.section.input': 'Input edges',
  't5.edges.section.a11y': 'Focus and announcements',
  't5.edges.section.type': 'Type and numerals',
  't5.edges.section.failure': 'Failure and recovery',
  't5.edges.section.files': 'Files and storage',
  't5.edges.section.install': 'Install and upgrade',
  't5.edges.section.automation': 'Automation and MCP',
  't5.edges.section.cli': 'Command line',
  't5.edges.section.device': 'Device and vault',
  't5.edges.section.dev': 'Developer edges',
}
