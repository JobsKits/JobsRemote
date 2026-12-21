//
//  ServiceAddress.swift
//  JobsRemote
//
//  Created by Jobs on 2026年12月21日，星期一.
//

import Foundation

struct ServiceAddress {
    let address: URL
    let host: String
    let port: Int

    init?(_ raw: String) {
        let value = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.contains("%"),
              !value.contains("\\"),
              var parts = URLComponents(string: value),
              parts.scheme == "https",
              let host = parts.host,
              !host.isEmpty,
              parts.user == nil,
              parts.password == nil,
              parts.query == nil,
              (1...65535).contains(parts.port ?? 443),
              ["", "/", "/app/"].contains(parts.path) else {
            return nil
        }
        if let token = parts.fragment {
            guard parts.path == "/app/",
                  token.count == 65,
                  token.range(of: "^[a-zA-Z0-9_-]{32}[.][a-zA-Z0-9_-]{32}$",
                              options: .regularExpression) != nil else {
                return nil
            }
        }
        parts.path = "/app/"
        guard let target = parts.url else {
            return nil
        }
        self.address = target
        self.host = host.lowercased()
        self.port = parts.port ?? 443
    }

    var domain: String {
        return port == 443 ? host : "\(host):\(port)"
    }

    func permits(_ url: URL) -> Bool {
        return url.scheme == "https"
            && url.host?.lowercased() == host
            && (url.port ?? 443) == port
            && url.user == nil
            && url.password == nil
    }
}
