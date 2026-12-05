# Shared control accessibility, bundle 10a

This slice fixes the shared form and composite-control foundation. It is not a
whole-app audit or an accessibility certification.

Fields keep caller-provided IDs associated with their labels. Descriptions combine
caller IDs, hint and error in that order, with duplicates removed. A visible hint
stays present while an error is shown. Required fields expose native and ARIA
state plus visible wording, configurable with `requiredLabel`. Text controls use
`dir=auto` unless the caller supplies a direction. Values are never rewritten.
Native selects inherit the interface direction.

ErrorSummary receives localized count-first title text, field/message pairs and
an attempt number. Increment attempt on a failed submit to focus the summary.
Editing must not increment it. Links focus controls by exact ID without a CSS
selector. This primitive does not submit data or enforce network idempotency.

Tabs and KeyboardNavGroup skip disabled items, support Home/End and resolve
horizontal arrows from the control's inherited computed direction. Home/End
refer to logical first/last. Vertical arrows do not mirror. Focus identity survives
reorders, and removed/disabled items fall back to an enabled neighbour. An empty
or entirely disabled group has no tab stop. A controlled Tabs value remains owned
by its caller; a fallback tab stop does not mutate the external selection.

The development-only `/dev/accessibility-controls` page renders deterministic
Arabic/English fixtures. Production returns not-found. It holds no user records,
makes no API requests itself and saves nothing. The existing AppShell still loads its normal settings and status. Browser fixtures verify keyboard focus,
labels, errors, RTL changes, mixed text, disabled controls and responsive pixels.

## Partial spec coverage

A11-020/021/022/031/033/036 and ARS-002 are partial. Missing work includes radio
groups, migration of every form, five widget families and type-ahead, editor block
direction/export/caret behavior, all-route audits and a complete gallery. Locale
catalogs/settings and shell mirroring belong to other slices. Screen-reader,
native-device and real 200-percent browser zoom matrices have not been certified.
The large-text fixture is a layout stress case, not a replacement for those tests.

No schema, migration, dependency, economy, sync, secret, service or endpoint change.
