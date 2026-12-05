# Two definitions of "who is calling"

**Status: decision needed. No code in this PR.**

## What is true today

There are two `clientAddress` functions, both in production code, and the request paths use the
second one while the allow-list that would consume the first has no importer at all.

| Definition                                   | Shape                                                                                                                                                          | Importers                                                                                                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/server/public-limits.ts:111`   | `clientAddress(req: Request, env)` - walks `x-forwarded-for` from the right, skips trusted proxy hops, returns `string \| null`                                | `apps/web/src/server/handlers/forms/guard.ts`, `apps/web/src/server/handlers/public/pages/[token]/route.ts`, `apps/web/src/server/handlers/public/pages/[token]/report/route.ts` |
| `packages/core/src/admin/ip-allowlist.ts:73` | `clientAddress({ trustedChain, clientSuppliedHeader })` - takes the last hop of a chain the caller has already built, returns `{ address, fromHeader: false }` | none                                                                                                                                                                             |

The second one is documented as IPW-001 rule 6 ("the client address is the nearest trusted proxy's
verified peer ... a client-supplied header is never consulted"). The first one is the one that
actually reads a header, and the one the request paths call.

## Why it matters

An allow-list is an access-control decision, and it starts with "which address is this". The module
that owns the allow-list defines its own answer, and nothing uses it; the answer the app uses lives
in a different package and is not the one the allow-list's own rule describes. Two definitions of
the same input to an access-control decision will eventually disagree, and the one that matters is
the copy nothing validates against.

Related, same area: `packages/core/src/workspace/ip-allow-list.ts` (10 exports, no caller) and
`packages/core/src/admin/ip-allowlist.ts` (15 exports, only `parseCidr` imported, by
`packages/core/src/workspace/settings.ts`) are two allow-list modules. `allowCheck`,
`ipInCidr`, `refusalPage`, `apiRefusal`, `refusalCount`, `firstEntryConfirm`, `grantException` and
`activeExceptions` have no importer, so an allow-list can be stored and no request is checked
against it.

## What a fix has to decide

1. Which module owns address extraction. The web copy knows about `x-forwarded-for` and trusted
   proxies; the core copy takes a chain someone else built. Picking the core one means the edge has
   to build and hand over the chain; picking the web one means the core module's rule 6 needs its
   wording changed to match what the app does.
2. Whether the two allow-list modules converge, and which one keeps the behaviour.
3. Where the single enforcement call goes on the request path, so `allowCheck` has a caller.

Nothing here is done by this PR. It exists so the decision has an owner and the evidence sits next
to it.

## Evidence

Per-export importer scan over every production `.ts`/`.tsx` file (`git ls-files`, excluding
`node_modules` and tests), parsing import statements rather than counting name occurrences. The same
measurement backs `packages/core/src/admin/enforcement-wiring.generated.ts`, which is why the
compliance checklist now reports both controls as `partial` rather than `on`.
