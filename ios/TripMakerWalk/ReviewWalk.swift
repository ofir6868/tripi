import XCTest

/// Stills of the app for the ad, state by state (branch only, never main). Each state is a
/// PNG of the whole screen beside a list of what is on it and where.
final class AdWalk: XCTestCase {
    private let app = XCUIApplication()
    private var n = 0
    private let dir = ProcessInfo.processInfo.environment["AD_DIR"] ?? "/tmp/ad"

    private func rest(_ s: Double) { Thread.sleep(forTimeInterval: s) }
    private func snap(_ name: String, tree: Bool = true) {
        n += 1
        let to = "\(dir)/\(String(format: "%03d", n))_\(name)"
        do { try XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: to + ".png")) } catch { print("SNAP \(name): \(error)") }
        if tree { try? app.debugDescription.write(toFile: to + ".txt", atomically: true, encoding: .utf8) }
        print("SNAP \(name)")
    }
    private func open(_ args: [String]) {
        app.terminate()
        app.launchArguments = ["-AppleLanguages", "(he)", "-AppleLocale", "he_IL"] + args
        app.launch(); rest(9)
    }
    @discardableResult private func tap(_ e: XCUIElement, _ what: String, wait: Double = 15) -> Bool {
        guard e.waitForExistence(timeout: wait) else { print("NOT THERE \(what)"); snap("missing"); return false }
        if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.5)).tap() }
        rest(1.3); return true
    }
    private func drag(_ x0: Double, _ y0: Double, _ x1: Double, _ y1: Double) {
        let a = app.coordinate(withNormalizedOffset: .init(dx: x0, dy: y0)), b = app.coordinate(withNormalizedOffset: .init(dx: x1, dy: y1))
        a.press(forDuration: 0.05, thenDragTo: b, withVelocity: 300, thenHoldForDuration: 0.6); rest(1.4)
    }
    override func setUp() { continueAfterFailure = true; n = 100 * Int(ProcessInfo.processInfo.environment["AD_SET"] ?? "0")! }

    func test1New() {
        open(["-demo", "YES", "-screen", "adnew"]); rest(6)
        snap("new_empty")
        for i in 1...4 { drag(0.25, 0.37, 0.80, 0.37); snap("new_row\(i)") }
        tap(app.buttons["תאילנד"], "Thailand"); snap("new_thai")
        for i in 5...7 { tap(app.buttons["עוד ימים"], "more days"); snap("new_days\(i)") }
        tap(app.buttons["זוג"], "who"); snap("new_who")
        tap(app.buttons["חופים וים"], "beaches"); snap("new_like1")
        tap(app.buttons["אוכל ומסעדות"], "food"); snap("new_like2")
        drag(0.5, 0.65, 0.5, 0.45); snap("new_down")
    }
    func test2Build() {
        open(["-demo", "YES", "-screen", "adbuild"]); snap("build0", tree: false)
        for i in 1...9 { rest(4); snap("build\(i)", tree: i == 1) }
    }
    func test3Trip() {
        open(["-demo", "YES", "-screen", "adtrip"]); rest(8)
        snap("trip_d1")
        for d in 2...4 { tap(app.buttons["יום \(d)"], "day \(d)"); rest(6); snap("trip_d\(d)") }
        for d in (1...3).reversed() { tap(app.buttons["יום \(d)"], "day \(d)") }
        rest(3)
        for i in 1...4 { drag(0.5, 0.72, 0.5, 0.42); snap("trip_d1_down\(i)") }
        open(["-demo", "YES", "-screen", "adtrip"]); rest(4)
        tap(app.buttons["יום 2"], "day 2"); rest(5)
        for i in 1...4 { drag(0.5, 0.72, 0.5, 0.42); snap("trip_d2_down\(i)") }
        open(["-demo", "YES", "-screen", "adtrip"]); rest(4)
        tap(app.buttons["יום 3"], "day 3"); rest(5)
        for i in 1...3 { drag(0.5, 0.72, 0.5, 0.42); snap("trip_d3_down\(i)") }
    }
    func test4Today() {
        open(["-demo", "YES", "-screen", "adtoday"]); rest(8); snap("today")
        for i in 1...3 { drag(0.5, 0.72, 0.5, 0.42); snap("today_down\(i)") }
        for _ in 1...3 { drag(0.5, 0.40, 0.5, 0.75) }
        tap(app.buttons["מפת היום"], "the map"); rest(8); snap("today_map")
        open(["-demo", "YES", "-screen", "adwait"]); rest(6); snap("wait")
        open(["-demo", "YES", "-screen", "adtoday", "-offline", "YES"]); rest(3); snap("today_offline")
    }
    func test5Offline() { // run again by itself, with the signal gone from the status bar
        open(["-demo", "YES", "-screen", "adtoday", "-offline", "YES"]); rest(4); snap("today_nosignal")
        for i in 1...2 { drag(0.5, 0.72, 0.5, 0.42); snap("today_nosignal_down\(i)") }
        open(["-demo", "YES", "-screen", "adtrip", "-offline", "YES"]); rest(4); snap("trip_nosignal")
    }
    func test6Chat() {
        open(["-shoot", "make"]); rest(25); snap("chat_make")
        open(["-shoot", "chat"])
        for i in 0..<150 { rest(1); snap(String(format: "chat%03d", i), tree: i % 20 == 19) }
        open(["-shoot", "trip"]); rest(12); snap("chat_trip")
        tap(app.buttons["יום 2"], "day 2"); rest(5); snap("chat_trip_d2")
        for i in 1...4 { drag(0.5, 0.72, 0.5, 0.42); snap("chat_trip_d2_down\(i)") }
        open(["-shoot", "bye"]); rest(12); snap("chat_bye")
    }
}
