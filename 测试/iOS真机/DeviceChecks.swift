//
//  DeviceChecks.swift
//  JobsRemoteProbe
//
//  Created by Jobs on 2026年12月20日，星期日.
//

import WebKit
import SwiftUI
import JobsRemoteKits  // 原生授权与坐标映射

@MainActor
final class DeviceChecks: ObservableObject {

    @Published private(set) var status = "正在准备离线测试"
    @Published private(set) var progress = 0.0
    let page: WKWebView
    private var passed = [String]()
    private var started = false
    private var stage = "init"
    private let runID = UUID().uuidString

    init() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        page = WKWebView(frame: .zero,
                         configuration: configuration)
    }

    private enum Failure: Error {
        case rejected
    }

    private func check(
        _ name: String,
        _ valid: Bool
    ) throws {
        stage = name
        guard valid else {
            throw Failure.rejected
        }
        passed.append(name)
    }

    func run() async {
        guard !started else {
            return
        }
        started = true
        do {
            try save(result: "running")
            status = "正在验证原生授权与坐标"
            try await nativeChecks()
            progress = 0.4
            status = "正在验证离线网页与练习画布"
            try await webChecks()
            try save(result: "passed")
            progress = 1
            status = "本机回归通过 · \(passed.count) 项"
        } catch {
            status = "未通过 · \(stage)"
            try? save(result: "failed")
        }
    }

    private func nativeChecks() async throws {
        stage = "native.allocate"
        guard let owner = RemoteSession(),
              let peer = RemoteSession() else {
            throw Failure.rejected
        }
        defer {
            owner.stop()
            peer.stop()
        }
        try check("native.idle",
                  owner.state == .idle && !owner.requestControl())
        try check("native.view",
                  owner.startViewing() && owner.state == .viewing)
        try check("native.noImplicitGrant",
                  owner.grantControl(milliseconds: 1_000) == nil)
        try check("native.deny",
                  owner.requestControl() && owner.denyControl() && owner.state == .viewing)
        try check("native.request",
                  owner.requestControl() && owner.state == .requested)
        stage = "native.grant"
        guard let revision = owner.grantControl(milliseconds: 10_000) else {
            throw Failure.rejected
        }
        try check("native.accept",
                  owner.accept(revision: revision,
                               sequence: 1))
        try check("native.replay",
                  !owner.accept(revision: revision,
                                sequence: 1))
        try check("native.isolation",
                  peer.startViewing() && !peer.accept(revision: revision,
                                                      sequence: 2))
        try check("native.revoke",
                  owner.revokeControl() && owner.state == .viewing)
        try check("native.stale",
                  !owner.accept(revision: revision,
                                sequence: 2))
        stage = "native.renew"
        guard owner.requestControl(),
              let renewed = owner.grantControl(milliseconds: 150) else {
            throw Failure.rejected
        }
        try check("native.revision",
                  renewed != revision && !owner.accept(revision: revision,
                                                       sequence: 3))
        try await Task.sleep(nanoseconds: 220_000_000)
        try check("native.expiry",
                  !owner.accept(revision: renewed,
                                sequence: 1) && owner.state == .viewing)
        try check("native.stop",
                  owner.stop() && owner.state == .idle)
        try check("native.center",
                  RemoteSession.pixel(offset: 160,
                                      extent: 320,
                                      pixels: 1920) == 960)
        try check("native.edge",
                  RemoteSession.pixel(offset: 320,
                                      extent: 320,
                                      pixels: 1920) == 1919)
        try check("native.outside",
                  RemoteSession.pixel(offset: -1,
                                      extent: 320,
                                      pixels: 1920) == nil)
    }

    private func webChecks() async throws {
        stage = "wasm.resource"
        guard let file = Bundle.main.url(forResource: "index",
                                         withExtension: "html") else {
            throw Failure.rejected
        }
        page.loadFileURL(file,
                         allowingReadAccessTo: file)
        stage = "wasm.ready"
        var ready = false
        for _ in 0..<120 {
            try await Task.sleep(nanoseconds: 100_000_000)
            let value = try? await page.evaluateJavaScript("document.getElementById('primary')?.disabled === false")
            if value as? Bool == true {
                ready = true
                break
            }
        }
        try check("wasm.ready",
                  ready)
        try await perform("wasm.viewer",
                          """
                          primary.click()
                          point()
                          return state() === '仅观看' && output().includes('已拦截')
                          """)
        try await perform("wasm.deny",
                          """
                          primary.click()
                          deny.click()
                          return state() === '仅观看' && output().includes('已拒绝')
                          """)
        try await perform("wasm.center",
                          """
                          primary.click()
                          primary.click()
                          point()
                          return state().startsWith('可控制') && output().includes('X 440  Y 247')
                          """)
        try await perform("wasm.revoke",
                          """
                          primary.click()
                          point()
                          return state() === '仅观看' && output().includes('已拦截')
                          """)
        try await perform("wasm.renew",
                          """
                          primary.click()
                          primary.click()
                          return state().startsWith('可控制')
                          """)
        progress = 0.8
        status = "保持前台 · 等待 30 秒许可自然过期"
        try await Task.sleep(nanoseconds: 31_000_000_000)
        try await perform("wasm.expiry",
                          """
                          const expired = output().includes('已到期')
                          point()
                          return expired && state() === '仅观看' && output().includes('已拦截')
                          """)
        try await perform("wasm.stop",
                          """
                          stop.click()
                          return state() === '尚未共享' && output().includes('已停止共享')
                          """)
    }

    private func perform(
        _ name: String,
        _ action: String
    ) async throws {
        stage = name
        let script = """
        (() => {
            const byID = id => document.getElementById(id)
            const primary = byID('primary'), deny = byID('deny'), stop = byID('stop')
            const state = () => byID('state').textContent
            const output = () => byID('result').textContent
            const point = () => document.querySelector('canvas').dispatchEvent(
                new KeyboardEvent('keydown', {key: 'Enter'}))
            \(action)
        })()
        """
        let result = try await page.evaluateJavaScript(script)
        try check(name, result as? Bool == true)
    }

    private func save(result: String) throws {
        #if targetEnvironment(simulator)
        let environment = "simulator"
        #else
        let environment = "device"
        #endif
        let report: [String: Any] = [
            "environment": environment,
            "version": UIDevice.current.systemVersion,
            "run": runID,
            "stage": stage,
            "checks": passed,
            "result": result
        ]
        let file = URL.documentsDirectory.appendingPathComponent("JobsRemoteResult.json")
        let data = try JSONSerialization.data(withJSONObject: report,
                                              options: [.prettyPrinted, .sortedKeys])
        try data.write(to: file,
                       options: .atomic)
    }
}
