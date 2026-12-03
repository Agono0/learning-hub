/**
 * The seller block's one configuration source (SEL-001 rule 1, spec 15.73).
 *
 * The identity an invoice is issued under is configuration, never typed per invoice and never
 * editable in any UI: a seller block that drifts between invoices is a compliance failure that looks
 * like a typo. This module reads it from the deployment's environment and hands the raw values to
 * `sellerBlock`, which refuses to render an incomplete block rather than printing an invalid
 * document.
 *
 * Two shapes are read:
 *   LH_BILLING_SELLER_LEGAL_NAME / _ADDRESS / _REGISTRATION / _CONTACT  the primary entity
 *   LH_BILLING_SELLER_<REGION>_LEGAL_NAME (and the same three suffixes)   one entity per region
 */
import type { SellerIdentity } from '@learning-hub/core/billing/seller-identity'

export interface SellerConfiguration {
  primary: Partial<SellerIdentity>
  regions: Partial<SellerIdentity>[]
}

const SUFFIXES = ['LEGAL_NAME', 'ADDRESS', 'REGISTRATION', 'CONTACT'] as const

function readEntity(
  env: Record<string, string | undefined>,
  prefix: string,
  region?: string,
): Partial<SellerIdentity> {
  const value = (suffix: string): string | undefined => {
    const raw = env[`${prefix}_${suffix}`]
    return typeof raw === 'string' && raw.trim() !== '' ? raw : undefined
  }
  const entity: Partial<SellerIdentity> = {}
  const legalName = value('LEGAL_NAME')
  const address = value('ADDRESS')
  const registration = value('REGISTRATION')
  const contact = value('CONTACT')
  if (legalName !== undefined) entity.legalName = legalName
  if (address !== undefined) entity.address = address
  if (registration !== undefined) entity.registration = registration
  if (contact !== undefined) entity.contact = contact
  if (region !== undefined) entity.region = region
  return entity
}

export function sellerConfiguration(
  env: Record<string, string | undefined> = process.env,
): SellerConfiguration {
  const primary = readEntity(env, 'LH_BILLING_SELLER')
  const regions: Partial<SellerIdentity>[] = []
  for (const key of Object.keys(env)) {
    const match = /^LH_BILLING_SELLER_([A-Z]{2,3})_LEGAL_NAME$/.exec(key)
    if (!match) continue
    const region = match[1]
    if (region === undefined) continue
    regions.push(readEntity(env, `LH_BILLING_SELLER_${region}`, region))
  }
  return { primary, regions }
}

export { SUFFIXES }
