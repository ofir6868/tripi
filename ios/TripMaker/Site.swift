import Foundation
import Security

/// The site this app belongs to, and how it is asked.
enum Site {
    static let host = "tripmaker.co.il"
    static let root = URL(string: "https://tripmaker.co.il")!
    #if DEBUG && targetEnvironment(simulator)
    static let agent = "TripMakerApp/1 Claude-Agent" // our own runs, left out of the visitor numbers
    #else
    static let agent = "TripMakerApp/1"
    #endif
    static func trip(_ code: String) -> URL { root.appending(path: "trip/\(code)") }

    struct Trouble: LocalizedError {
        var message: String; var status: Int
        var ours = true // the site's own words; otherwise a proxy or the network gave up on the way
        var gone = false // the account itself is no more, not only this sign-in
        var errorDescription: String? { message }
        var expired: Bool { status == 401 }
    }

    static func call(_ path: String, method: String = "GET", body: [String: Any]? = nil, token: String?, wait: TimeInterval = 25) async throws -> Data {
        var r = URLRequest(url: URL(string: path, relativeTo: root)!, timeoutInterval: wait)
        r.httpMethod = method
        r.setValue(agent, forHTTPHeaderField: "User-Agent")
        #if DEBUG && targetEnvironment(simulator)
        r.setValue("1", forHTTPHeaderField: "x-tripmaker-test") // our own runs spend no traveller's quota (lib/test-traffic.js)
        #endif
        r.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token { r.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let body {
            r.setValue("application/json", forHTTPHeaderField: "Content-Type")
            r.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        let data: Data, reply: URLResponse
        do {
            // a phone moving between networks drops a connection now and then; asking again
            // is safe only for what changes nothing
            do { (data, reply) = try await URLSession.shared.data(for: r) }
            catch let e as URLError where method == "GET" && [.networkConnectionLost, .secureConnectionFailed].contains(e.code) {
                try await Task.sleep(for: .seconds(1))
                (data, reply) = try await URLSession.shared.data(for: r)
            }
        }
        catch is CancellationError { throw CancellationError() }
        catch { throw Trouble(message: "אין חיבור לאינטרנט. נסו שוב כשתהיה קליטה", status: 0, ours: false) }
        let status = (reply as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            let answer = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
            let said = answer?["error"] as? String
            throw Trouble(message: said ?? "משהו השתבש. נסו שוב", status: status, ours: said != nil, gone: answer?["gone"] as? Bool ?? false)
        }
        return data
    }
}

/// The sign-in token, in the phone's keychain and nowhere else.
enum Keychain {
    private static let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "tripmaker", kSecAttrAccount as String: "token"]
    static var token: String? {
        get {
            var q = query; q[kSecReturnData as String] = true
            var out: AnyObject?
            guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? Data else { return nil }
            return String(data: d, encoding: .utf8)
        }
        set {
            SecItemDelete(query as CFDictionary)
            guard let newValue else { return }
            var q = query
            q[kSecValueData as String] = Data(newValue.utf8)
            q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            SecItemAdd(q as CFDictionary, nil)
        }
    }
}
