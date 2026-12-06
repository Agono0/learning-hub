//
//  WidgetBridgePlugin.swift
//  Learning HUB iOS APP target — UNVERIFIED SOURCE (see README.md in this folder).
//
//  The app-side half of the iOS widget: the same four commands the Android `StudyWidgetPlugin`
//  answers (`status`, `saveConfig`, `publish`, `requestPin`), so the web layer's
//  `apps/web/src/platform/widgets.ts` needs no platform branch beyond the host check it already
//  does. On iOS the "widget" is a WidgetKit extension in the same app group, so there is nothing
//  to pin from the app: `requestPin` answers `unsupported` and the settings page tells the learner
//  to add it from the Home Screen, which is how iOS works for every app.
//
//  This file belongs to the APP target, not the extension target: only the app can write into the
//  shared container at publish time.
//

import Foundation
import WidgetKit
import Tauri

class WidgetBridgePlugin: Plugin {
    /// Placed count (unknown on iOS: the OS does not tell an app how many widgets it has),
    /// last publish instant, and the stored config.
    @objc public func status(_ invoke: Invoke) {
        let config = WidgetSharedStore.readConfig()
        let snapshot = WidgetSharedStore.readSnapshot()
        invoke.resolve([
            "placed": 0,
            "lastPublishedAt": snapshot?.publishedAt ?? NSNull(),
            "config": [
                "content": config.content,
                "accent": config.accent,
                "theme": config.theme,
                "density": config.density,
                "refreshMinutes": config.refreshMinutes,
            ],
        ])
    }

    /// Store the config the settings page saved and reload the widget timelines.
    @objc public func saveConfig(_ invoke: Invoke) {
        guard let payload = invoke.parseArgs([String: Any].self),
              let configJSON = payload["configJson"] as? String,
              let data = configJSON.data(using: .utf8)
        else {
            invoke.reject("could not save widget config")
            return
        }
        do {
            try WidgetSharedStore.writeConfig(data)
            WidgetCenter.shared.reloadAllTimelines()
            invoke.resolve(["config": configJSON])
        } catch {
            invoke.reject("could not save widget config")
        }
    }

    /// Store a dashboard snapshot and reload the widget timelines.
    @objc public func publish(_ invoke: Invoke) {
        guard let payload = invoke.parseArgs([String: Any].self),
              let snapshotJSON = payload["snapshotJson"] as? String,
              let data = snapshotJSON.data(using: .utf8)
        else {
            invoke.reject("could not publish widget snapshot")
            return
        }
        do {
            try WidgetSharedStore.writeSnapshot(data)
            WidgetCenter.shared.reloadAllTimelines()
            invoke.resolve(["placed": 0])
        } catch {
            invoke.reject("could not publish widget snapshot")
        }
    }

    /// iOS has no in-app "place this widget" request; the Home Screen owns it.
    @objc public func requestPin(_ invoke: Invoke) {
        invoke.resolve(["requested": false, "reason": "unsupported"])
    }
}
