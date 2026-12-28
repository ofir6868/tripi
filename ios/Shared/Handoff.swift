import Foundation
import CryptoKit
import Security

/// What the app leaves for its widgets: the trips ahead, and their covers, small. The widgets
/// only read it, so they need no signal and no sign-in.
struct Handoff: Codable, Equatable {
    static let kind = "next"

    var trips: [TripDetail] = []
    /// for our own pictures, in debug builds: the minute of the day the widgets make believe it is
    var pretend: Int?

    /// nil when it is there and cannot be read yet: a phone that restarted and was not unlocked
    static func read() -> Handoff? {
        switch Shared.read("trips") {
        case .none: return Handoff()
        case .locked: return nil
        case .found(let d): return (try? JSONDecoder().decode(Handoff.self, from: d)) ?? Handoff()
        }
    }
    /// true when it says something new
    func save() -> Bool {
        guard Self.read() != self, let data = try? JSONEncoder().encode(self) else { return false }
        return Shared.write(data, "trips")
    }

    static func coverName(_ address: String?) -> String? {
        guard let address, !address.isEmpty else { return nil }
        return "cover-" + SHA256.hash(data: Data(address.utf8)).prefix(12).map { String(format: "%02x", $0) }.joined()
    }
    static func cover(_ address: String?) -> Data? {
        guard let name = coverName(address), case .found(let d) = Shared.read(name) else { return nil }
        return d
    }
    /// covers of trips that are no longer there
    func sweep() {
        let keep = Set(trips.compactMap { Self.coverName($0.trip.coverImage) })
        for name in Shared.names where name.hasPrefix("cover-") && !keep.contains(name) { Shared.remove(name) }
    }
}

/// The one place both the app and its widgets can reach: a keychain group of the team's own. A
/// shared folder (an app group) would do as well, but it has to be made by hand in Apple's
/// portal, and this one every build is signed for by itself.
enum Shared {
    enum Answer { case none, locked, found(Data) }
    private static let service = "il.co.tripmaker.next"

    /// "TEAMID.il.co.tripmaker.shared". The app has a keychain of its own too, so it names the
    /// group; which team signed it is read from where its own things land.
    private static let group: String? = {
        guard let me = Bundle.main.bundleIdentifier, !me.hasSuffix(".widget") else { return nil } // the widgets have this one alone
        var q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "il.co.tripmaker.probe", kSecAttrAccount as String: "probe",
                                kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]
        SecItemAdd(q as CFDictionary, nil)
        q[kSecAttrAccessible as String] = nil; q[kSecReturnAttributes as String] = true
        var out: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let mine = (out as? [String: Any])?[kSecAttrAccessGroup as String] as? String, mine.hasSuffix(me) else { return nil }
        return "\(mine.dropLast(me.count))il.co.tripmaker.shared"
    }()
    private static func query(_ name: String?) -> [String: Any] {
        var q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service]
        if let name { q[kSecAttrAccount as String] = name }
        if let group { q[kSecAttrAccessGroup as String] = group }
        return q
    }

    static func read(_ name: String) -> Answer {
        var q = query(name); q[kSecReturnData as String] = true
        var out: AnyObject?
        switch SecItemCopyMatching(q as CFDictionary, &out) {
        case errSecSuccess: return (out as? Data).map { .found($0) } ?? .none
        case errSecInteractionNotAllowed: return .locked
        default: return .none
        }
    }
    @discardableResult static func write(_ data: Data, _ name: String) -> Bool {
        let new: [String: Any] = [kSecValueData as String: data, kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]
        let done = SecItemUpdate(query(name) as CFDictionary, new as CFDictionary)
        guard done == errSecItemNotFound else { return done == errSecSuccess }
        return SecItemAdd(query(name).merging(new) { $1 } as CFDictionary, nil) == errSecSuccess
    }
    static func remove(_ name: String) { SecItemDelete(query(name) as CFDictionary) }
    static var names: [String] {
        var q = query(nil); q[kSecMatchLimit as String] = kSecMatchLimitAll; q[kSecReturnAttributes as String] = true
        var out: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess else { return [] }
        return (out as? [[String: Any]] ?? []).compactMap { $0[kSecAttrAccount as String] as? String }
    }
    /// where it stands, for the tests: a build signed wrong would write into the app's own
    static var isApart: Bool { group?.hasSuffix("il.co.tripmaker.shared") ?? false }
}
