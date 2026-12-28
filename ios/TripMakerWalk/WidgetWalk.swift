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
    private func any(_ words: String...) -> XCUIElement {
        phone.descendants(matching: .any).matching(NSCompoundPredicate(orPredicateWithSubpredicates: words.map { NSPredicate(format: "label CONTAINS[c] %@", $0) })).firstMatch
    }
    private func button(_ words: String...) -> XCUIElement {
        phone.buttons.matching(NSCompoundPredicate(orPredicateWithSubpredicates: words.map { NSPredicate(format: "label CONTAINS[c] %@", $0) })).firstMatch
    }
    @discardableResult private func tap(_ e: XCUIElement, _ what: String, wait: Double = 15) -> Bool {
        guard e.waitForExistence(timeout: wait) else { XCTFail("not there: \(what)"); print("SEEN at \(what)\n\(phone.debugDescription)"); shot("lost-\(what)"); return false }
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
    private func edit() {
        phone.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.72)).press(forDuration: 2.2); rest(1.5)
    }
    private func add(pages: Int) {
        edit()
        shot("edit")
        guard tap(button("עריכה", "Edit"), "edit") else { return }
        guard tap(button("הוספת וידג", "הוספת הווידג", "Add Widget"), "add widget") else { return }
        let field = phone.searchFields.firstMatch
        guard tap(field, "search") else { return }
        field.typeText("טריפ"); rest(3)
        shot("gallery-search")
        guard tap(phone.cells.containing(NSPredicate(format: "label CONTAINS %@", "טריפ")).firstMatch, "our widget") else { return }
        rest(4)
        for _ in 0..<pages { phone.swipeRight(); rest(1.5) } // the next size is on the left
        shot("gallery-\(pages)")
        tap(button("הוספת הווידג", "הוספת וידג", "Add Widget"), "add this size"); rest(2)
        XCUIDevice.shared.press(.home); rest(2)
    }

    func testHome() {
        continueAfterFailure = false
        set("now")
        add(pages: 0)
        add(pages: 1)
        shot("home-now")
        for m in ["flight", "gap", "last", "eve", "before", "final", "undated", "none"] { set(m); shot("home-\(m)") }

        // a tap opens the stop itself
        set("now")
        let ours = phone.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "הבא בתור: בזיליקת")).firstMatch
        if tap(ours, "the widget") {
            XCTAssertTrue(app.wait(for: .runningForeground, timeout: 10)); rest(1.2); shot("tapped"); rest(3)
            XCTAssertTrue(app.staticTexts["בזיליקת פטרוס הקדוש"].firstMatch.isHittable)
        }
    }
    /// the Lock Screen is looked for by several ways: what each one shows stays in the pictures
    func testLock() {
        set("now")
        let top = phone.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.002)), low = phone.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.7))
        top.press(forDuration: 0.05, thenDragTo: low); rest(2)
        shot("lock-1-cover")
        phone.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.62)).press(forDuration: 3); rest(3)
        shot("lock-2-held")
        let change = button("התאמה אישית", "Customize")
        if change.waitForExistence(timeout: 3) {
            change.tap(); rest(3); shot("lock-3-customize")
        }
        print("SEEN lock\n\(phone.debugDescription)")
        // and the way through Settings
        let settings = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
        settings.launch(); rest(3)
        for _ in 0..<3 {
            let w = settings.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'רקע' OR label CONTAINS 'טפט' OR label CONTAINS 'Wallpaper'")).firstMatch
            if w.exists, w.isHittable { w.tap(); rest(4); break }
            settings.swipeUp()
        }
        shot("lock-4-settings")
        print("SEEN settings\n\(settings.debugDescription)")
    }
}
