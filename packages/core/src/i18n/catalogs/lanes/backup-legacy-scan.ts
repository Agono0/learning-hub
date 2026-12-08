/**
 * Message keys owned by the legacy backup scan screen (spec 20, backup/restore hygiene).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The screen is `apps/web/src/components/backup/LegacyScanPanel.tsx`; its words used to live in a
 * local `{ en, ar }` map beside it (`legacy-scan-strings.ts`), which no lane could lint. The key
 * names after the dot are the map's own, because the panel indexes them by state
 * (`s[props.cloud.state]`), so they are part of that screen's contract.
 */
export const en: Record<string, string> = {
  'backupLegacyScan.title': 'Check older backups',
  'backupLegacyScan.subtitle':
    'Backups and cloud copies made before a recent fix may hold data that should have stayed on this device. Check a backup file here. Nothing is changed or deleted.',
  'backupLegacyScan.fileTitle': 'Check a backup file',
  'backupLegacyScan.pick': 'Choose a backup file',
  'backupLegacyScan.checking': 'Checking',
  'backupLegacyScan.fileFailed': 'The file could not be checked. Try again.',
  'backupLegacyScan.clean': 'No sensitive tables were found in this file.',
  'backupLegacyScan.flagged':
    'This file holds {tables} sensitive tables with {rows} rows. Treat it like a password file: keep it private and delete copies you no longer need.',
  'backupLegacyScan.encrypted':
    'This file is encrypted, so it cannot be checked without its passphrase. It is protected by that passphrase.',
  'backupLegacyScan.unreadable': 'This is not a backup file this app can read.',
  'backupLegacyScan.cloudTitle': 'Cloud copy',
  'backupLegacyScan.cloudLoading': 'Checking the cloud copy',
  'backupLegacyScan.cloudFailed': 'Could not read the cloud copy status. Try again.',
  'backupLegacyScan.not_configured': 'No cloud copy is set up on this device.',
  'backupLegacyScan.never_synced': 'This device has never pushed to a cloud copy.',
  'backupLegacyScan.protected':
    'The cloud copy is end-to-end encrypted. If encryption was turned on after earlier pushes, treat those earlier pushes as exposed.',
  'backupLegacyScan.treat_as_exposed':
    'This device has pushed to a cloud copy without end-to-end encryption. Treat what was pushed before the fix as exposed. Whether to change any secrets is your decision.',
  'backupLegacyScan.lastSynced': 'Last push:',
}
