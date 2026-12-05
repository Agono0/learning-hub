/**
 * Message keys for the sound pack marketplace screen and its review refusals (AUDIO-1, section 6
 * slice S6-AC). Own file, own prefix `audioPacks.`. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'audioPacks.title': 'Sound packs',
  'audioPacks.subtitle':
    'Packs published here are checked against the pack rules. They are form checks: they say what a pack must contain, not whether it is good.',
  'audioPacks.listings.title': 'Published packs',
  'audioPacks.catalogue':
    'This list is what publishers have had reviewed: manifests and measurements. The pack itself comes from its publisher, so install one from a file you were given.',
  'audioPacks.listings.failed': 'Could not load the published packs.',
  'audioPacks.listings.retry': 'Try again',
  'audioPacks.install': 'Install from file',
  'audioPacks.install.hint': 'Choose the pack archive (.zip). It stays on this device.',
  'audioPacks.install.done': 'Installed {name}, version {version}.',
  'audioPacks.install.mismatch': 'That file is pack {found}, not {expected}. Nothing was installed.',
  'audioPacks.install.refused': 'The pack was refused: {detail}',
  'audioPacks.install.failed': 'The file could not be read.',
  'audioPacks.listings.empty.title': 'No packs published yet',
  'audioPacks.listings.empty.body':
    'Submit a pack below. It is stored only when every rule passes.',
  'audioPacks.listings.failed':
    'The published packs could not be read. This is not an empty list: the request failed.',
  'audioPacks.listings.retry': 'Try again',
  'audioPacks.listings.row': '{name} by {author}, version {version}, licence {license}',
  'audioPacks.listings.kind.sound': 'Sound pack',
  'audioPacks.listings.kind.scene': 'Scene pack',
  'audioPacks.state.available': 'Available',
  'audioPacks.state.withdrawn': 'Withdrawn',
  'audioPacks.state.withdrawn_safety': 'Withdrawn for safety',
  'audioPacks.withdraw': 'Withdraw',
  'audioPacks.withdraw.safety': 'Withdraw for safety',
  'audioPacks.withdraw.confirm':
    'Withdraw this pack? Devices that installed it keep it and get no further versions.',
  'audioPacks.withdraw.confirmSafety':
    'Withdraw this pack for safety? Devices that installed it disable it at the next app start.',
  'audioPacks.withdraw.done': 'The pack was withdrawn.',
  'audioPacks.withdraw.failed': 'The pack was not withdrawn. Try again.',
  'audioPacks.updates.title': 'Updates for installed packs',
  'audioPacks.updates.check': 'Check for updates',
  'audioPacks.updates.none': 'No packs are installed on this device.',
  'audioPacks.updates.installed': 'Installed version {version}',
  'audioPacks.updates.available': 'Version {version} is available',
  'audioPacks.updates.failed':
    'The update check did not finish. Your installed packs are unchanged.',
  'audioPacks.updates.reason.no_update': 'Up to date.',
  'audioPacks.updates.reason.pinned': 'Pinned to the installed version.',
  'audioPacks.updates.reason.held_by_session':
    'A session is using this pack. The update waits until it ends.',
  'audioPacks.updates.reason.applies_between_sessions':
    'The new version is used from the next session.',
  'audioPacks.updates.reason.check_trigger_only':
    'Updates are checked at app start and when this screen opens, never on a timer.',
  'audioPacks.updates.withdrawn':
    'This pack was withdrawn. It stays installed and gets no further versions.',
  'audioPacks.updates.disabled':
    'This pack was withdrawn for safety and is turned off. Scenes that used it show the minimal scene.',
  'audioPacks.submit.title': 'Submit a pack',
  'audioPacks.submit.help':
    'Paste the submission JSON from the pack test run: the manifest, the declaration and the measurements.',
  'audioPacks.form.id': 'Pack id',
  'audioPacks.form.idHint': 'Lowercase words joined by hyphens, such as rain-on-windows.',
  'audioPacks.form.name': 'Pack name',
  'audioPacks.form.version': 'Version (a whole number, 1 or higher)',
  'audioPacks.form.author': 'Author',
  'audioPacks.form.description': 'Description',
  'audioPacks.form.license': 'Licence for every file',
  'audioPacks.form.licenseHint': 'The server names the licences it accepts when it refuses one.',
  'audioPacks.form.files': 'Audio files',
  'audioPacks.form.path': 'Path inside the pack',
  'audioPacks.form.bytes': 'Size in bytes',
  'audioPacks.form.sha256': 'SHA-256 (64 lowercase hex characters)',
  'audioPacks.form.addFile': 'Add another file',
  'audioPacks.form.kind': 'What this pack is',
  'audioPacks.form.kindSound': 'Sound pack',
  'audioPacks.form.kindScene': 'Scene pack',
  'audioPacks.form.layers': 'Layer files, comma separated',
  'audioPacks.form.layersHint': 'The files the loop points apply to, if any.',
  'audioPacks.form.stillFrame': 'Still frame',
  'audioPacks.form.movingLayers': 'Moving layers',
  'audioPacks.form.frameBudget': 'Frame budget in ms',
  'audioPacks.form.measurements': 'Harness measurements (paste the harness output)',
  'audioPacks.form.measurementsHint': 'The local harness produces these; this screen cannot. Paste its JSON, which must carry peakDb and maxTransientDb.',
  'audioPacks.form.errRequired': 'This is required.',
  'audioPacks.form.errKebab': 'Lowercase words joined by hyphens.',
  'audioPacks.form.errVersion': 'A whole number, 1 or higher.',
  'audioPacks.form.errPath': 'A path inside the pack, without two dots.',
  'audioPacks.form.errBytes': 'A positive number of bytes.',
  'audioPacks.form.errSha': '64 lowercase hex characters.',
  'audioPacks.form.errJson': 'That is not valid JSON.',
  'audioPacks.form.errMeasurements': 'The measurements need numeric peakDb and maxTransientDb.',
  'audioPacks.submit.action': 'Review and publish',
  'audioPacks.submit.published': 'Published {name}, version {version}.',
  'audioPacks.submit.changeNote': 'Changed: {note}',
  'audioPacks.submit.refused': 'The pack was refused. Nothing was stored.',
  'audioPacks.submit.failed': 'The pack was not submitted. Try again.',
  'audioPacks.refuse.manifest': 'Manifest: {detail}',
  'audioPacks.refuse.author': 'The manifest has no author.',
  'audioPacks.refuse.declaration': 'The declaration is incomplete: {fields}',
  'audioPacks.refuse.nameTerms': 'The pack name uses words a pack name may not carry: {terms}.',
  'audioPacks.refuse.size': 'The pack is {sizeMb} MB, over the {capMb} MB cap.',
  'audioPacks.refuse.code': 'A pack contains no code. These files are code: {files}.',
  'audioPacks.refuse.remote': 'A pack points at nothing remote. These point at a URL: {files}.',
  'audioPacks.refuse.claims': 'The listing makes a claim the rules forbid: {claims}.',
  'audioPacks.refuse.benefit':
    'The listing names a health, sleep or concentration benefit. Remove it.',
  'audioPacks.refuse.layerChecks':
    'The declaration lists {declared} layers but {measured} were measured.',
  'audioPacks.refuse.audio': 'Layer {layer} failed: {failures}.',
  'audioPacks.refuse.sceneCheck': 'A scene pack needs its scene measurements.',
  'audioPacks.refuse.scene': 'The scene failed: {failures}.',
  'audioPacks.refuse.withdrawn': 'The pack {packId} is withdrawn and takes no new version.',
  'audioPacks.refuse.versionNotHigher':
    'Version {version} is not higher than the published version {current}.',
  'audioPacks.change.kind_changed': 'An update cannot change the kind of the pack.',
  'audioPacks.change.data_kinds_changed':
    'An update cannot change the kinds of data the pack carries.',
  'audioPacks.change.license_changed': 'An update cannot change the licence.',
  'audioPacks.change.author_changed': 'An update cannot change the author.',
  'audioPacks.change.peak_volume_raised':
    'An update cannot be louder than the version it replaces.',
  'audioPacks.change.sudden_sound_added': 'An update cannot add a sudden sound.',
  'audioPacks.change.structure_changed_needs_new_submission':
    'The files changed. Submit it as a new pack.',
}
