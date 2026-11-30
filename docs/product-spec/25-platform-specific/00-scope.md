# 25. Platform-specific features

Scope added by Ag (Nov 29): features that differ per platform (Android, iOS, Windows, macOS, Linux, web, browser extension, CLI, MCP). No paid service, paid API or paid plan may appear as a dependency. Template: `../00-entry-template.md`. Repo anchors (verified at 37105ab): `apps/native/src-tauri` (Tauri, capabilities `default.json`, `desktop.json`, `mobile.json` with `haptics:default` for android and iOS), `apps/native/src-tauri/src/{focus,idle,lock_watchdog,lock_win,loopback_http,update}.rs`, `apps/web/src/platform/*.ts`, `apps/extension`, `apps/cli`, `apps/mcp`, `apps/worker`. Entries are written by the platform lane, see `../LANES.md`.

The root id is defined below as a structural heading so references resolve. (platform-specific features); entries reference it as their parent.

### PLAT-000 Platform-specific features (root)

Structural root, not a feature entry: every top-level entry in this folder lists it as parent. It has no template fields by design and is excluded from entry counts.
