//
//  JobsRemoteApp.swift
//  JobsRemote
//
//  Created by Jobs on 2026年12月21日，星期一.
//

import SwiftUI
import WebKit

@main
struct JobsRemoteApp: App {
    var body: some Scene {
        WindowGroup {
            Lobby()
        }
    }
}

private struct Lobby: View {
    @Environment(\.scenePhase) private var phase
    @State private var input = ""
    @State private var room: ServiceAddress?
    @State private var message = "只连接你信任的服务。加入后，请与对方核对数字。"

    var body: some View {
        NavigationStack {
            Group {
                if let room {
                    SessionPage(room: room) {
                        leave("无法打开服务，请核对网络、证书和地址。")
                    }
                    .toolbar {
                        Button("退出会话", role: .destructive) {
                            leave("已退出。再次加入需要新的邀请。")
                        }
                    }
                } else {
                    ScrollView {
                        VStack(alignment: .leading, spacing: 20) {
                            Image(systemName: "rectangle.on.rectangle")
                                .font(.largeTitle)
                                .foregroundStyle(.blue)
                                .accessibilityHidden(true)
                            Text("打开协作")
                                .font(.largeTitle.bold())
                            Text("收到邀请后，粘贴完整链接。发起共享时，输入自己的服务地址。")
                                .fixedSize(horizontal: false, vertical: true)
                            TextField("HTTPS 服务地址或邀请链接",
                                      text: $input,
                                      prompt: Text("https://…/app/").foregroundStyle(.secondary))
                                .textFieldStyle(.roundedBorder)
                                .keyboardType(.URL)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                                .onSubmit(connect)
                            Button(action: connect) {
                                Text("连接")
                                    .font(.headline)
                                    .frame(maxWidth: .infinity, minHeight: 36)
                            }
                            .buttonStyle(.borderedProminent)
                            Label(message, systemImage: "lock.shield")
                                .font(.callout)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .padding(24)
                        .frame(maxWidth: 560)
                    }
                }
            }
            .navigationTitle(room?.domain ?? "JobsRemote")
            .navigationBarTitleDisplayMode(.inline)
            .privacySensitive()
            .onChange(of: phase) { _, next in
                if next == .background {
                    leave("已切换至后台，会话已关闭。")
                }
            }
        }
    }

    private func connect() {
        guard let target = ServiceAddress(input) else {
            message = "请填写 HTTPS 服务地址或完整的 /app/ 邀请。"
            return
        }
        input = ""
        room = target
    }

    private func leave(_ reason: String) {
        input = ""
        room = nil
        message = reason
    }
}

private struct SessionPage: UIViewRepresentable {
    let room: ServiceAddress
    let failed: () -> Void

    func makeCoordinator() -> Navigation {
        return Navigation(room: room,
                          failed: failed)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.preferences
            .byJavaScriptCanOpenWindowsAutomatically(false)
            .byIsFraudulentWebsiteWarningEnabled(true)
        configuration.websiteDataStore = .nonPersistent()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero,
                             configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.allowsLinkPreview = false
        view.load(URLRequest(url: room.address))
        return view
    }

    func updateUIView(
        _ view: WKWebView,
        context: Context
    ) {}

    static func dismantleUIView(
        _ view: WKWebView,
        coordinator: Navigation
    ) {
        view.navigationDelegate = nil
        view.stopLoading()
    }

    final class Navigation:
        NSObject,
        WKNavigationDelegate {
        private let room: ServiceAddress
        private let failed: () -> Void

        init(
            room: ServiceAddress,
            failed: @escaping () -> Void
        ) {
            self.room = room
            self.failed = failed
        }

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            guard let url = navigationAction.request.url,
                  navigationAction.targetFrame?.isMainFrame == true,
                  room.permits(url) else {
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webView(
            _ webView: WKWebView,
            didFailProvisionalNavigation navigation: WKNavigation!,
            withError error: Error
        ) {
            if (error as NSError).code != NSURLErrorCancelled {
                failed()
            }
        }
    }
}
