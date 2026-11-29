# 25. Platform-specific features

Scope added by Ag (Nov 29): features that differ per platform (Android, iOS, Windows, macOS, Linux, web, browser extension, CLI, MCP). No paid service, paid API or paid plan may appear as a dependency. Template: `../00-entry-template.md`. Repo anchors (verified at 37105ab): `apps/native/src-tauri` (Tauri, capabilities `default.json`, `desktop.json`, `mobile.json` with `haptics:default` for android and iOS), `apps/native/src-tauri/src/{focus,idle,lock_watchdog,lock_win,loopback_http,update}.rs`, `apps/web/src/platform/*.ts`, `apps/extension`, `apps/cli`, `apps/mcp`, `apps/worker`. Entries are written by the platform lane, see `../LANES.md`.

Root ID: PLAT-000 names this folder itself (platform-specific features); entries reference it as their parent.
