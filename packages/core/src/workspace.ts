/**
 * Workspace tenancy and admin (bundle 9 slice 9g): creation and first-run
 * defaults (spec 15.12), the admin surface — members, roles, removal,
 * ownership, settings, delete (spec 15.4) — and invitations and joining
 * (spec 15.14).
 */
export * from './workspace/capabilities'
export * from './workspace/audit'
export * from './workspace/slug'
export * from './workspace/identity'
export * from './workspace/defaults'
export * from './workspace/create'
export * from './workspace/settings'
export * from './workspace/members'
export * from './workspace/membership-end-date'
export * from './workspace/timezone'
export * from './workspace/deactivation'
export * from './workspace/roles'
export * from './workspace/ownership'
export * from './workspace/removal'
export * from './workspace/self-demotion'
export * from './workspace/delete'
export * from './workspace/invite'
export * from './workspace/accept'
export * from './workspace/domain-join'
export * from './workspace/rules'
// Spec 11 PRM-101 to PRM-108: the principal (identity, states, merge), the
// seat caps and the access cache that makes a role change land in a minute.
export * from './permissions/principals'
export * from './permissions/limits'
export * from './permissions/access-cache'
export * from './workspace/rules'
