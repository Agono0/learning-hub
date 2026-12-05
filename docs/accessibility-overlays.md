# Shared overlay accessibility, bundle 10b

This slice covers Menu, FocusTrap, Modal and Sheet only. It does not claim a full
component audit, screen-reader certification or an entire application translation.
Inert background semantics were Modal-only in this slice; the kit Sheet now marks
the page behind it inert too (`src/lib/overlay-inert.ts`, covered by
`tests/modal-inert-mount.test.ts`).

Menus focus the first enabled item on open, the last on ArrowUp from the trigger.
Up/Down wrap through enabled items, Home/End choose logical boundaries, and a
500ms type-ahead buffer compares normalized Latin and Arabic labels without
changing displayed text. Escape and selecting an action restore the trigger;
Tab and outside interaction leave focus with the user's new destination. Empty
or entirely disabled menus cannot invoke actions. Popup alignment uses logical
inline end and text aligns to reading start in RTL.

FocusTrap keeps the latest callbacks without replaying activation on each
parent render. Only the top active trap handles Tab/Escape and escaped focus.
Hidden, inert, disabled and negative-tabindex controls are excluded. A trap with
no sequential controls focuses its own boundary. Closing restores a still-live,
usable opener. Modal and Sheet share reference-counted scroll locking, so closing
one nested overlay cannot unlock its parent. Sheet binds its actual heading even
when the title is a ReactNode. Both allow a localized close label and explicit
direction, preserving existing defaults.

Development-only `/dev/accessibility-overlays` fixtures exercise nested overlays,
editing through rerenders, keyboard/menu actions and RTL light/dark layout. They
write no user records. The ordinary AppShell still performs its normal reads.
Production returns not-found for the fixture page.

Partial A11-006/022/028/031/033/036 only. Remaining work includes every-widget
contracts, full-gallery/route coverage, focus-order auditing across whole pages,
screen-reader/native-device/manual testing and locale catalog integration. No
schema, dependency, migration, economy, sync, secret or endpoint change.
