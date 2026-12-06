//
//  LearningHubWidgetsBundle.swift
//  Learning HUB widget extension — UNVERIFIED SOURCE (see README.md in this folder).
//
//  The extension's entry point. One widget today; a second one (a review-only widget, say) is
//  added by listing it here.
//

import SwiftUI
import WidgetKit

@main
struct LearningHubWidgetsBundle: WidgetBundle {
    var body: some Widget {
        LearningHubWidget()
    }
}
