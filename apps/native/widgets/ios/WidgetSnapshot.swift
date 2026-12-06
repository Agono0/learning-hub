//
//  WidgetSnapshot.swift
//  Learning HUB widget extension — UNVERIFIED SOURCE (see README.md in this folder).
//
//  The shape mirrors `WidgetSnapshot` in apps/web/src/platform/widget-snapshot.ts. The app writes
//  it into the App Group container; the extension reads it. Nothing here has been compiled: this
//  repo has no Xcode project (`apps/native/src-tauri/gen/` holds `android` only), so these files
//  are a prepared extension source that a person with a Mac adds to a Widget Extension target.
//

import Foundation

/// What the app publishes, decoded from `snapshot.json` in the App Group container.
struct WidgetSnapshot: Codable {
    struct Next: Codable {
        let kind: String
        /// The learner's own words (a lesson or exam title); nil for the kinds whose row text is
        /// app copy, which the widget supplies in the device language.
        let title: String?
    }

    let version: Int
    /// ISO-8601 instant (`Date.toISOString()` on the web side).
    let publishedAt: String
    let dueCount: Int
    let reviewsToday: Int
    let reviewTarget: Int
    let streakCurrent: Int
    let streakBest: Int
    let xpToday: Int
    let xpTotal: Int
    let focusMinutesToday: Int
    let next: Next?
    /// Content ids the dashboard could not read: "due", "streak", "next".
    let unavailable: [String]

    /// The publish instant as a `Date`, or nil when the payload carried an unparseable one.
    var publishedDate: Date? {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = formatter.date(from: publishedAt) { return date }
        formatter.formatOptions = [.withInternetDateTime]
        return formatter.date(from: publishedAt)
    }
}

/// What the app publishes as `config.json`. Same fields and same closed sets as
/// `WidgetConfig` in apps/web/src/platform/widget-config.ts.
struct WidgetConfig: Codable {
    var content: [String]
    var accent: String
    var theme: String
    var density: String
    var refreshMinutes: Int

    static let fallback = WidgetConfig(
        content: ["due", "next"],
        accent: "indigo",
        theme: "system",
        density: "comfortable",
        refreshMinutes: 30
    )

    /// Draw order, matching `WIDGET_CONTENT_IDS` on the web side and `StudyWidgetModel.ORDER`
    /// on Android. Three rows at most.
    var orderedContent: [String] {
        let order = ["due", "streak", "next", "focus"]
        return order.filter { content.contains($0) }.prefix(3).map { $0 }
    }
}

/// The App Group the app and the extension share. It must be enabled on BOTH targets with exactly
/// this identifier, or the container URL is nil and the widget has no data (see README).
enum WidgetSharedStore {
    static let appGroup = "group.dev.learninghub.app"
    static let configFile = "widget-config.json"
    static let snapshotFile = "widget-snapshot.json"

    static func container() -> URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroup)
    }

    static func readConfig() -> WidgetConfig {
        guard let url = container()?.appendingPathComponent(configFile),
              let data = try? Data(contentsOf: url),
              let config = try? JSONDecoder().decode(WidgetConfig.self, from: data)
        else { return .fallback }
        return config
    }

    static func readSnapshot() -> WidgetSnapshot? {
        guard let url = container()?.appendingPathComponent(snapshotFile),
              let data = try? Data(contentsOf: url),
              let snapshot = try? JSONDecoder().decode(WidgetSnapshot.self, from: data),
              snapshot.version == 1
        else { return nil }
        return snapshot
    }

    private static func requireContainer() throws -> URL {
        guard let container = container() else {
            throw NSError(
                domain: "dev.learninghub.widgets",
                code: 1,
                userInfo: [NSLocalizedDescriptionKey: "App Group \(appGroup) is not enabled"]
            )
        }
        return container
    }

    /// The app-side half: write the config. Called from the app's own code (the Tauri iOS plugin in
    /// `WidgetBridgePlugin.swift`), never from the extension.
    static func writeConfig(_ data: Data) throws {
        try data.write(to: try requireContainer().appendingPathComponent(configFile), options: .atomic)
    }

    /// The app-side half: write a snapshot. Separate from the config on purpose — a publish must
    /// never overwrite the learner's choices with whatever the caller happened to send.
    static func writeSnapshot(_ data: Data) throws {
        try data.write(to: try requireContainer().appendingPathComponent(snapshotFile), options: .atomic)
    }
}
