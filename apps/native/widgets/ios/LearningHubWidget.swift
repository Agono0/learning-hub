//
//  LearningHubWidget.swift
//  Learning HUB widget extension — UNVERIFIED SOURCE (see README.md in this folder).
//
//  A WidgetKit widget showing the same rows as the Android one: reviews due, streak, next up,
//  focus today. It reads the snapshot the app wrote into the App Group; it never queries the app's
//  database, which lives in the webview's storage and is not reachable from an extension.
//
//  The three honest states the Android renderer also implements, kept identical here so the two
//  platforms cannot disagree about what "no data" means:
//    - no snapshot at all        → "Open Learning HUB to sync"
//    - a section that failed     → a dash and "Could not load", never a zero
//    - older than 24 hours       → the rows stay, with "Last synced …" underneath
//

import SwiftUI
import WidgetKit

/// One row of the widget, resolved to strings the view can draw.
struct WidgetRow: Identifiable {
    let id: String
    let label: String
    let value: String
    let detail: String?
    let unavailable: Bool
}

enum WidgetState {
    case notSynced
    case noRows
    case ready([WidgetRow], stale: Date?)
    case allUnavailable([WidgetRow])
}

struct LearningHubEntry: TimelineEntry {
    let date: Date
    let state: WidgetState
    let accent: Color
    let compact: Bool
    let refreshMinutes: Int
}

/// The accent presets, the same hex values as the Android renderer and the settings preview.
private let accents: [String: Color] = [
    "indigo": Color(red: 0x63 / 255, green: 0x66 / 255, blue: 0xF1 / 255),
    "violet": Color(red: 0xA7 / 255, green: 0x8B / 255, blue: 0xFA / 255),
    "emerald": Color(red: 0x34 / 255, green: 0xD3 / 255, blue: 0x99 / 255),
    "amber": Color(red: 0xFB / 255, green: 0xBF / 255, blue: 0x24 / 255),
    "rose": Color(red: 0xFB / 255, green: 0x71 / 255, blue: 0x85 / 255),
]

private let kindLabels: [String: String] = [
    "review": String(localized: "Reviews"),
    "lesson": String(localized: "Lesson"),
    "exam": String(localized: "Exam"),
    "focus": String(localized: "Focus"),
    "quest": String(localized: "Daily quest"),
    "journal": String(localized: "Journal"),
]

private func number(_ value: Int) -> String {
    value.formatted()
}

/// Resolve a snapshot + config into the rows to draw. Mirrors `StudyWidgetModel.view` on Android.
func resolveState(config: WidgetConfig, snapshot: WidgetSnapshot?, now: Date) -> WidgetState {
    let ids = config.orderedContent
    if ids.isEmpty { return .noRows }
    guard let snapshot else { return .notSynced }

    let unavailable = Set(snapshot.unavailable)
    let rows: [WidgetRow] = ids.compactMap { id in
        switch id {
        case "due":
            if unavailable.contains("due") {
                return WidgetRow(id: id, label: String(localized: "Due now"), value: "—",
                                 detail: String(localized: "Could not load"), unavailable: true)
            }
            return WidgetRow(
                id: id,
                label: String(localized: "Due now"),
                value: number(snapshot.dueCount),
                detail: String(localized: "\(number(snapshot.reviewsToday)) of \(number(snapshot.reviewTarget)) reviewed today"),
                unavailable: false
            )
        case "streak":
            if unavailable.contains("streak") {
                return WidgetRow(id: id, label: String(localized: "Streak"), value: "—",
                                 detail: String(localized: "Could not load"), unavailable: true)
            }
            return WidgetRow(
                id: id,
                label: String(localized: "Streak"),
                value: number(snapshot.streakCurrent),
                detail: String(localized: "\(number(snapshot.xpToday)) XP today"),
                unavailable: false
            )
        case "next":
            if unavailable.contains("next") {
                return WidgetRow(id: id, label: String(localized: "Next up"), value: "—",
                                 detail: String(localized: "Could not load"), unavailable: true)
            }
            guard let next = snapshot.next else {
                return WidgetRow(id: id, label: String(localized: "Next up"),
                                 value: String(localized: "Nothing queued"), detail: nil,
                                 unavailable: false)
            }
            return WidgetRow(
                id: id,
                label: kindLabels[next.kind] ?? String(localized: "Next up"),
                value: next.title ?? String(localized: "Open Today"),
                detail: nil,
                unavailable: false
            )
        case "focus":
            return WidgetRow(
                id: id,
                label: String(localized: "Focus today"),
                value: number(snapshot.focusMinutesToday),
                detail: String(localized: "\(number(snapshot.focusMinutesToday)) min"),
                unavailable: false
            )
        default:
            return nil
        }
    }

    if rows.isEmpty { return .notSynced }
    if rows.allSatisfy({ $0.unavailable }) { return .allUnavailable(rows) }
    let published = snapshot.publishedDate
    let stale = published.flatMap { now.timeIntervalSince($0) > 24 * 60 * 60 ? $0 : nil }
    return .ready(rows, stale: stale)
}

struct LearningHubProvider: TimelineProvider {
    func placeholder(in context: Context) -> LearningHubEntry {
        LearningHubEntry(
            date: Date(),
            state: .ready(
                [
                    WidgetRow(id: "due", label: "Due now", value: "12", detail: "3 of 20 reviewed today", unavailable: false),
                    WidgetRow(id: "next", label: "Lesson", value: "Cell respiration", detail: nil, unavailable: false),
                ],
                stale: nil
            ),
            accent: accents["indigo"] ?? .indigo,
            compact: false,
            refreshMinutes: 30
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (LearningHubEntry) -> Void) {
        completion(entry(now: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<LearningHubEntry>) -> Void) {
        let now = Date()
        let entry = entry(now: now)
        // WidgetKit decides the real cadence; asking for the learner's cadence is the best we can
        // do, and iOS may coalesce it. The widget labels stale data either way.
        let next = now.addingTimeInterval(TimeInterval(max(15, entry.refreshMinutes) * 60))
        completion(Timeline(entries: [entry], policy: .after(next)))
    }

    private func entry(now: Date) -> LearningHubEntry {
        let config = WidgetSharedStore.readConfig()
        let snapshot = WidgetSharedStore.readSnapshot()
        return LearningHubEntry(
            date: now,
            state: resolveState(config: config, snapshot: snapshot, now: now),
            accent: accents[config.accent] ?? .indigo,
            compact: config.density == "compact",
            refreshMinutes: config.refreshMinutes
        )
    }
}

struct LearningHubWidgetView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.colorScheme) private var colorScheme
    let entry: LearningHubEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("Learning HUB")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(.secondary)
                Spacer(minLength: 4)
                if case let .ready(_, stale) = entry.state, let stale {
                    Text("Last synced \(stale, style: .relative)")
                        .font(.system(size: 10))
                        .foregroundStyle(.secondary)
                }
            }
            switch entry.state {
            case .notSynced:
                Text("Open Learning HUB to sync")
                    .font(.system(size: 13))
                    .foregroundStyle(.secondary)
            case .noRows:
                Text("Choose what to show in Learning HUB → Settings → Home screen widgets")
                    .font(.system(size: 12))
                    .foregroundStyle(.secondary)
            case let .allUnavailable(rows), let .ready(rows, _):
                ForEach(visibleRows(rows)) { row in
                    VStack(alignment: .leading, spacing: 0) {
                        Text(row.value)
                            .font(.system(size: 22, weight: .bold, design: .rounded))
                            .foregroundStyle(row.unavailable ? Color.secondary : entry.accent)
                            .lineLimit(1)
                        Text(row.label)
                            .font(.system(size: 12))
                            .lineLimit(1)
                        if !entry.compact, let detail = row.detail {
                            Text(detail)
                                .font(.system(size: 10))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                        }
                    }
                }
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .containerBackground(for: .widget) {
            colorScheme == .dark ? Color(red: 0x12 / 255, green: 0x12 / 255, blue: 0x1A / 255) : Color.white
        }
        .widgetURL(URL(string: "learninghub://today"))
    }

    /// How many rows fit the family: a small widget shows one, medium two, large three.
    private func visibleRows(_ rows: [WidgetRow]) -> [WidgetRow] {
        switch family {
        case .systemSmall: return Array(rows.prefix(1))
        case .systemLarge, .systemExtraLarge: return Array(rows.prefix(3))
        default: return Array(rows.prefix(2))
        }
    }
}

struct LearningHubWidget: Widget {
    let kind = "LearningHubWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: LearningHubProvider()) { entry in
            LearningHubWidgetView(entry: entry)
        }
        .configurationDisplayName("Today")
        .description("Reviews due, your streak, what is next and the focus you have done.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
