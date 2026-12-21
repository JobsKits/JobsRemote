//
//  RouteTests.swift
//  JobsRemote
//
//  Created by Jobs on 2026年12月21日，星期一.
//

import Foundation

@main
struct RouteTests {
    static func main() {
        let left = String(repeating: "a",
                          count: 32)
        let right = String(repeating: "_",
                           count: 32)
        let text = "https://remote.example:443/app/#" + left + "." + right
        guard let address = ServiceAddress(text) else {
            fatalError("Valid invitation rejected")
        }
        precondition(address.address.absoluteString == text)
        precondition(ServiceAddress("https://remote.example")?.address.path == "/app")
        precondition(address.permits(URL(string: "https://remote.example/demo/")!))
        precondition(!address.permits(URL(string: "https://remote.example:4280/")!))
        precondition(!address.permits(URL(string: "https://other.example/")!))
        precondition(!address.permits(URL(string: "http://remote.example/")!))
        for value in [
            "file:///tmp/app/", "javascript:alert(1)", "http://127.0.0.1/app/", "http://remote.example/app/",
            "https://name@remote.example/app/", "https://remote.example/?token=x",
            "https://remote.example/app/#short", "https://remote.example:0/", "https://remote.example/x/app/",
            "https://remote.example/app/#mac.token", "https://remote.example/%61pp/"
        ] {
            precondition(ServiceAddress(value) == nil)
        }
        print("iOS Swift: 17 route and origin checks passed")
    }
}
