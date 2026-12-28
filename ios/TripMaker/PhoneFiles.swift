import Foundation

/// The files shared into the app from Mail, Files or Photos. They are on this phone and nowhere
/// else, so they are not the app's to lose.
///
/// Whoever presses "יציאה", or deletes the account, takes them along (`forget`). But a sign-in
/// can also end from outside: the password was changed on the site, a month went by, another
/// sign-in took its place. Until Dec 28 2026 that wiped them too, with nobody asked. Now they
/// step aside (`hold`), under the number of the account they belong to and out of every
/// screen's reach, and come back when that same account signs in here (`bringBack`). Anybody
/// else who signs in on this phone neither sees them nor is told of them. After 90 days with
/// no return they go (`sweep`).
/// The privacy page (lib/legal.js) says when files leave the phone: it has to tell of this once
/// a version that does it is out.
struct PhoneFiles {
    let shown: URL // <shown>/<trip code>/mine/…, beside the site's own tickets
    let held: URL  // <held>/<account>/<trip code>/…, and `since` beside them
    private let disk = FileManager.default

    static let days = 90.0

    init(shown: URL, held: URL) { self.shown = shown; self.held = held }

    func mine(_ code: String) -> URL { shown.appending(path: "\(code)/mine") }
    private func place(_ who: Int) -> URL { held.appending(path: "\(who)") }
    private func inside(_ dir: URL) -> [URL] { (try? disk.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil)) ?? [] }

    /// a name nobody has there yet: "כרטיס.pdf", then "כרטיס 2.pdf"
    func free(_ name: String, in dir: URL) -> URL {
        var to = dir.appending(path: name)
        let base = (name as NSString).deletingPathExtension, ext = (name as NSString).pathExtension
        var n = 2
        while disk.fileExists(atPath: to.path) { to = dir.appending(path: ext.isEmpty ? "\(base) \(n)" : "\(base) \(n).\(ext)"); n += 1 }
        return to
    }
    private func move(_ files: [URL], to dir: URL) {
        guard !files.isEmpty else { return }
        try? disk.createDirectory(at: dir, withIntermediateDirectories: true)
        for f in files { try? disk.moveItem(at: f, to: free(f.lastPathComponent, in: dir)) }
    }

    func hold(for who: Int, now: Date = .now) {
        var any = false
        for trip in inside(shown) {
            let files = inside(mine(trip.lastPathComponent))
            if files.isEmpty { continue }
            move(files, to: place(who).appending(path: trip.lastPathComponent)); any = true
        }
        guard any else { return }
        try? Data("\(now.timeIntervalSince1970)".utf8).write(to: place(who).appending(path: "since"))
        var out = URLResourceValues(); out.isExcludedFromBackup = true // as the rest of what the app keeps
        var dir = held; try? dir.setResourceValues(out)
    }
    func bringBack(for who: Int) {
        for trip in inside(place(who)) where trip.lastPathComponent != "since" { move(inside(trip), to: mine(trip.lastPathComponent)) }
        // a file that could not be moved (a full phone) stays where it is, for the next time
        let left = inside(place(who)).contains { $0.lastPathComponent != "since" && !inside($0).isEmpty }
        if !left { forget(who) }
    }
    func forget(_ who: Int) { try? disk.removeItem(at: place(who)) }

    func sweep(now: Date = .now) {
        for p in inside(held) {
            guard let d = try? Data(contentsOf: p.appending(path: "since")), let s = String(data: d, encoding: .utf8), let since = Double(s) else { continue }
            if now.timeIntervalSince1970 - since > Self.days * 86400 { try? disk.removeItem(at: p) }
        }
    }
}
