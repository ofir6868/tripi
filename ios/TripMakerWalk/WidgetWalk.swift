import XCTest

/// The widgets where people meet them: put on the simulator's own Home Screen and Lock Screen by
/// hand, photographed in each state and look, and tapped. SHOTS says where the pictures go.
final class WidgetWalk: XCTestCase {
    private let app = XCUIApplication()
    private let phone = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    private func shot(_ name: String) {
        guard let dir = ProcessInfo.processInfo.environment["SHOTS"] else { return }
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: dir).appending(path: "w-\(name).png"))
    }
    private func rest(_ s: Double) { Thread.sleep(forTimeInterval: s) }
    private func button(_ words: String...) -> XCUIElement {
        phone.buttons.matching(NSCompoundPredicate(orPredicateWithSubpredicates: words.map { NSPredicate(format: "label CONTAINS[c] %@", $0) })).firstMatch
    }
    @discardableResult private func tap(_ e: XCUIElement, _ what: String, wait: Double = 15) -> Bool {
        guard e.waitForExistence(timeout: wait) else { shot("lost-\(what)"); print("SEEN at \(what)\n\(phone.debugDescription)"); XCTFail("not there: \(what)"); return false }
        if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.5)).tap() }
        return true
    }
    /// the app leaves its widgets this state, and stays behind them
    private func set(_ moment: String) {
        app.launchArguments = ["-demo", "YES", "-screen", "today", "-widget", moment, "-AppleLanguages", "(he)", "-AppleLocale", "he_IL"]
        app.launch()
        rest(5)
        XCUIDevice.shared.press(.home)
        rest(4)
    }
    /// a long press on the wallpaper, again if the phone was busy
    private func edit() {
        for _ in 0..<4 {
            phone.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.6)).press(forDuration: 2.5)
            if button("עריכה", "Edit").waitForExistence(timeout: 5) { return }
        }
    }
    /// puts one of the sizes beside the app's own icon: 0 is the small one
    private func add(pages: Int) {
        let field = phone.searchFields.firstMatch
        for turn in 0..<3 where !field.exists {
            edit()
            tap(button("עריכה", "Edit"), "edit"); rest(1)
            tap(button("הוספת וידג", "הוספת הווידג", "Add Widget"), "add widget")
            if !field.waitForExistence(timeout: 25) { shot("gallery-lost-\(turn)"); XCUIDevice.shared.press(.home); rest(3) }
        }
        guard tap(field, "search") else { return }
        field.typeText("טריפ"); rest(3)
        guard tap(phone.cells.containing(NSPredicate(format: "label CONTAINS %@", "טריפ")).firstMatch, "our widget") else { return }
        rest(4)
        for _ in 0..<pages { phone.swipeRight(); rest(2) } // the next size is on the left
        shot("gallery-\(pages)")
        tap(button("הוספת הווידג", "הוספת וידג", "Add Widget"), "add this size"); rest(3)
        shot("added-\(pages)")
        tap(button("סיום", "Done"), "done"); rest(2)
    }

    func testHome() {
        set("now")
        add(pages: 1)
        for m in ["now", "last", "before", "none"] { set(m); shot("home-\(m)") }

        // a tap opens the stop itself
        set("now")
        let ours = phone.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "הבא בתור: בזיליקת")).firstMatch
        if tap(ours, "the widget") {
            XCTAssertTrue(app.wait(for: .runningForeground, timeout: 20)); rest(1.2); shot("tapped"); rest(3)
            XCTAssertTrue(app.staticTexts["בזיליקת פטרוס הקדוש"].firstMatch.isHittable)
        }

        // the small one beside it, and the Home Screen's other looks
        set("now")
        add(pages: 0)
        set("now"); shot("home-both")
        edit()
        guard tap(button("עריכה", "Edit"), "edit"), tap(button("התאמה", "Customize"), "customize") else { return }
        rest(3)
        for (name, words) in [("dark", ["כהה", "Dark"]), ("clear", ["שקוף", "Clear"]), ("tinted", ["עם גוון", "Tinted"])] {
            if tap(button(words[0], words[1]), name) { rest(4); shot("look-\(name)") }
        }
        XCUIDevice.shared.press(.home)
    }
    /// the simulator has let nobody change its Lock Screen so far; what it shows is in the pictures
    func testLock() {
        set("now")
        let device = XCUIDevice.shared, lock = NSSelectorFromString("pressLockButton")
        guard device.responds(to: lock) else { return }
        device.perform(lock); rest(3); device.perform(lock); rest(3)
        for (i, y) in [0.17, 0.45, 0.62].enumerated() {
            phone.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: y)).press(forDuration: 1.5 + Double(i)); rest(2)
            shot("lock-\(i)")
            if button("התאמה", "Customize").exists { button("התאמה", "Customize").tap(); rest(3); shot("lock-customize"); print("SEEN lock\n\(phone.debugDescription)"); return }
        }
    }
}
