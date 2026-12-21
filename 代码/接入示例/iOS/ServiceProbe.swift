//
//  ServiceProbe.swift
//  JobsRemote
//
//  Created by Jobs on 2026年12月21日，星期一.
//

import Foundation

struct ServiceProbe: Decodable {
    let requiresKey: Bool

    static func fetch(origin: String) async throws -> ServiceProbe {
        guard let service = ServiceAddress(origin),
              service.address.fragment == nil,
              let endpoint = URL(string: "/options", relativeTo: service.address)?.absoluteURL,
              service.permits(endpoint) else {
            throw URLError(.badURL)
        }
        let session = URLSession(configuration: .ephemeral)
        defer {
            session.finishTasksAndInvalidate()
        }
        let request = URLRequest(url: endpoint,
                                 cachePolicy: .reloadIgnoringLocalCacheData,
                                 timeoutInterval: 8)
        let (body, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse,
              http.url == endpoint,
              http.statusCode == 200 else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(ServiceProbe.self, from: body)
    }
}
