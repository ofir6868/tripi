import Foundation
import CryptoKit

/// What the app leaves for its widgets, in the folder they share: the trips ahead, and their
/// covers, small. The widgets only read it, so they need no signal and no sign-in.
struct Handoff: Codable, Equatable {
    static let group = "group.il.co.tripmaker.app"
    static let kind = "next"

    var trips: [TripDetail] = []
    /// for our own pictures, in debug builds: the hour the widgets make believe it is
    var pretend: Int?

    static var home: URL? { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) }
    private static var file: URL? { home?.appending(path: "next.json") }

    /// nil when it is there and cannot be read yet: a phone that restarted and was not unlocked
    static func read() -> Handoff? {
        guard let file, FileManager.default.fileExists(atPath: file.path) else { return Handoff() }
        return (try? Data(contentsOf: file)).flatMap { try? JSONDecoder().decode(Handoff.self, from: $0) }
    }
    /// true when it says something new
    func save() -> Bool {
        guard let file = Self.file, Self.read() != self, let data = try? JSONEncoder().encode(self) else { return false }
        return (try? data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }

    static func cover(_ address: String?) -> URL? {
        guard let address, !address.isEmpty else { return nil }
        let name = SHA256.hash(data: Data(address.utf8)).prefix(12).map { String(format: "%02x", $0) }.joined()
        return home?.appending(path: "cover-\(name).jpg")
    }
    /// covers of trips that are no longer there
    func sweep() {
        guard let home = Self.home else { return }
        let keep = Set(trips.compactMap { Self.cover($0.trip.coverImage)?.lastPathComponent })
        for f in (try? FileManager.default.contentsOfDirectory(at: home, includingPropertiesForKeys: nil)) ?? []
        where f.lastPathComponent.hasPrefix("cover-") && !keep.contains(f.lastPathComponent) { try? FileManager.default.removeItem(at: f) }
    }
}
