# Two implementations of the password rules

**Status: decision needed. No code in this PR.**

## What is true today

Two modules implement the workspace password policy, and neither one is on a sign-in path.

| Module                                           | Rules                                                                                                                                                           | Exports | Production importers                                                           |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| `packages/core/src/admin/password-policy.ts`     | `POLICY_RULES`, `NO_ROTATION`, `validatePolicy`, `checkPassword`, `tighten`, `policyScreen`, `breachMechanism`, `inviteRulesLine`, `limitsNote`, `combinedLine` | 12      | `POLICY_RULES` only, by `packages/core/src/workspace/settings.ts` (validation) |
| `packages/core/src/workspace/password-policy.ts` | `PASSWORD_POLICY_RULE_IDS`, `PASSWORD_POLICY_RULES`, `DEFAULT_PASSWORD_POLICY`, `decidePasswordPolicy`, `checkPassword`, `policyScreenNotes`                    | 12      | none                                                                           |

So:

- two rule sets under two names (`POLICY_RULES` and `PASSWORD_POLICY_RULES`), same subject;
- `checkPassword` exists twice and nothing calls either one, which means no password is checked
  against any policy anywhere in the app;
- `validatePolicy`, `tighten`, `policyScreen`, `breachMechanism`, `inviteRulesLine`, `limitsNote`
  and `combinedLine` have no importer at all;
- `workspace/password-policy.ts` is imported by exactly one file, a test.

## Why it matters

A policy that exists in two places will disagree with itself eventually, and the copy a reviewer
reads first is the one with no caller. The screen that would show the rules is not wired either, so
an owner can configure nothing here and the settings registry only validates the shape of a value
nobody applies.

## What a fix has to decide

1. Which module owns the rules. `admin/password-policy.ts` has the ids the settings registry already
   validates against (`POLICY_RULES`); `workspace/password-policy.ts` carries the PWC-001 to PWC-003
   reasoning and the screen notes. One has to defer to the other - by re-export, not by deletion,
   so both entry points keep working.
2. Where `checkPassword` gets its caller: the password set and password change paths are the only
   places a policy can bite, and today neither calls it.
3. Whether the owner-facing screen reads the surviving module's rule list, so the screen and the
   check cannot disagree.

Nothing here is done by this PR.

## Evidence

Per-export importer scan over every production `.ts`/`.tsx` file (`git ls-files`, excluding
`node_modules` and tests), parsing import statements rather than counting name occurrences. Same
measurement as `docs/findings/client-address-twice.md`, and the same one behind
`packages/core/src/admin/enforcement-wiring.generated.ts`.
