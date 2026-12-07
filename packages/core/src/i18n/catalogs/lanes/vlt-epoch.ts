/**
 * Message keys owned by lane vlt-epoch, the workspace vault epoch and its wraps (spec 27, ENC-294).
 * Keys must be unique across the whole catalog and exist in both locales.
 */
export const en: Record<string, string> = {
  'vaultepoch.title': 'The vault epoch',
  'vaultepoch.description':
    'Removing a person starts a new epoch: their key wraps are deleted, and every device that stays moves to it the next time it reports. This record shows what the removal did and what was written after it. It does not make content unreadable: workspace content is not encrypted yet, and what stops a removed person reading is the end of their sessions and their page access.',
  'vaultepoch.readFailed': 'The epoch record could not be read.',
  'vaultepoch.readFailedNote':
    'While it cannot be read, this screen claims nothing about this workspace’s epoch.',
  'vaultepoch.reveal.behind':
    'This device is behind the content: its key wrap is older than the epoch this item was written under. Unlock the vault on this device while it is online, and its wrap moves to the current epoch.',
  'vaultepoch.current': 'Epoch in force',
  'vaultepoch.neverBumped':
    'This workspace has never moved its epoch, so everything it holds is under the first epoch.',
  'vaultepoch.movedAt': 'Moved {date}',
  'vaultepoch.movedBecause': 'because {reason}',
  'vaultepoch.reason.member_removed': 'a member was removed',
  'vaultepoch.reason.custodian_removed': 'a custodian was removed',
  'vaultepoch.reason.rotation': 'the workspace key was rotated',
  'vaultepoch.wraps.title': 'Key wraps',
  'vaultepoch.wraps.description':
    'One row per person and device, written when the device unlocks its vault. A row records that the device came back, not what it can open.',
  'vaultepoch.wraps.empty':
    'No device has recorded a wrap yet. A device writes one when it unlocks the vault.',
  'vaultepoch.wraps.epoch': 'Epoch',
  'vaultepoch.wraps.current': 'Current',
  'vaultepoch.wraps.behind': 'Behind',
  'vaultepoch.wraps.pending': 'Pending',
  'vaultepoch.wraps.behindNote':
    'A device marked behind has not reported since the epoch moved, so its old wrap is still what it holds.',
  'vaultepoch.thisDevice.title': 'This device',
  'vaultepoch.thisDevice.canRead': 'This device’s wrap is at epoch {epoch}, the epoch in force.',
  'vaultepoch.thisDevice.cannotRead':
    'This device’s wrap is at epoch {epoch}; the epoch in force is {current}. It has not reported since the epoch moved.',
  'vaultepoch.thisDevice.none': 'This device has not recorded a wrap for this workspace.',
  'vaultepoch.content.title': 'Content by epoch',
  'vaultepoch.content.description':
    'Counts only. The epoch on a row says when it was written, not what it holds.',
  'vaultepoch.content.empty': 'No content carries an epoch yet.',
  'vaultepoch.content.epoch': 'Epoch',
  'vaultepoch.content.items': 'Rows',
  'vaultepoch.limit.aPersonWhoKeptACopyOfTheKeyOutsideTheWrapsStillHoldsIt':
    'A person who kept their own copy of the content still has that copy.',
  'vaultepoch.limit.contentTheyCouldAlreadyReadStaysReadableToThem':
    'Content they could already read stays readable to them.',
  'vaultepoch.limit.aDeviceThatNeverConnectsAgainKeepsItsOldWrap':
    'A device that never connects again keeps its old wrap.',
  'vaultepoch.limit.rotatingTheWorkspaceKeyItselfIsASeparateApprovedDecision':
    'Rotating a workspace key is a separate, approved decision, and no workspace key exists yet.',
  'vaultepoch.limits.title': 'What a removal does not do',
}
