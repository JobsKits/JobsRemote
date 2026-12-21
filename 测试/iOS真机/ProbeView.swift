//
//  ProbeView.swift
//  JobsRemoteProbe
//
//  Created by Jobs on 2026年12月20日，星期日.
//

import WebKit
import SwiftUI

struct ProbeView: View {

    @StateObject private var checks = DeviceChecks()

    var body: some View {
        VStack(alignment: .leading,
               spacing: 8) {
            Text("JobsRemoteKits")
                .font(.headline)
                .padding(.horizontal)
            Text(checks.status)
                .font(.subheadline)
                .padding(.horizontal)
                .accessibilityIdentifier("probe.status")
            ProgressView(value: checks.progress)
                .padding(.horizontal)
            PracticeCanvas(page: checks.page)
                .allowsHitTesting(false)
        }
        .padding(.top)
        .task {
            await checks.run()
        }
    }
}

private struct PracticeCanvas: UIViewRepresentable {

    let page: WKWebView

    func makeUIView(context: Context) -> WKWebView {
        return page
    }

    func updateUIView(
        _ uiView: WKWebView,
        context: Context
    ) {
        // 保持同一网页实例与同一许可计时。
    }
}
