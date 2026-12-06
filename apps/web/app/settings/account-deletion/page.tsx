import type { Metadata } from 'next'
import { AccountDeletionPanel } from './panel'

export const metadata: Metadata = { title: 'Delete account data' }

/**
 * Settings > Delete account data (spec 22.17). The request, its date, what goes and what stays, and
 * the record download all live on one screen: a second confirmation page is what REL-1901 rule 6
 * argues against.
 */
export default function AccountDeletionSettingsPage() {
  return <AccountDeletionPanel />
}
