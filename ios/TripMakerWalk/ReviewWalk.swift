import XCTest

/// The app as a person would try it, at a person's pace, on the real site and as a guest: what
/// App Review gets as a screen recording (.github/workflows/app-video.yml). Every scene leaves
/// its time in the log, for cutting the wait out. The guest and the trip are deleted at the end.
final class ReviewWalk: XCTestCase {
    private let app = XCUIApplication()

    private func mark(_ s: String) { print("MARK \(s) \(Date().timeIntervalSince1970)") }
    private func rest(_ s: Double) { Thread.sleep(forTimeInterval: s) }
    @discardableResult private func tap(_ e: XCUIElement, _ what: String, wait: Double = 20) -> Bool {
        guard e.waitForExistence(timeout: wait) else { XCTFail("not there: \(what)"); print("SEEN \(app.debugDescription)"); return false }
        if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.5)).tap() }
        return true
    }
    private func tab(_ name: String) { tap(app.tabBars.buttons[name], "tab \(name)") }
    /// a slow finger, so that the eye can follow
    private func drag(_ from: Double, _ to: Double) {
        let a = app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: from)), b = app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: to))
        a.press(forDuration: 0.05, thenDragTo: b, withVelocity: 420, thenHoldForDuration: 0.1)
    }

    override func setUp() { continueAfterFailure = true }
    /// whatever happened above, nothing of this run stays on the site
    override func tearDown() {
        app.terminate(); app.launch()
        app.tabBars.buttons["חשבון"].tap()
        let all = app.buttons["מחיקת כל הנתונים שלי"]
        guard all.waitForExistence(timeout: 20) else { print("LEFT nothing to delete"); return }
        all.tap()
        let sure = app.buttons["מחיקה לתמיד"]
        guard sure.waitForExistence(timeout: 30) else { print("LEFT the guest stayed"); return }
        sure.tap()
        print("LEFT \(all.waitForNonExistence(timeout: 30) ? "nothing: the guest and the trip are deleted" : "the guest stayed")")
    }

    func testWalk() throws {
        app.launchArguments = ["-AppleLanguages", "(he)", "-AppleLocale", "he_IL"]
        app.launch()
        let skip = app.buttons["דילוג"] // a new install opens on the tour (Tour.swift)
        if skip.waitForExistence(timeout: 60) { skip.tap() }
        XCTAssert(app.tabBars.buttons["טיול חדש"].waitForExistence(timeout: 60))
        rest(4) // the pictures of a first launch
        mark("open"); rest(2.5)

        tab("טיול חדש"); rest(2.5)
        tap(app.buttons["רומא"], "Rome"); rest(1.5)
        tap(app.buttons["פחות ימים"], "fewer days"); rest(1.2)
        let date = app.buttons.containing(NSPredicate(format: "label CONTAINS 'תאריך יציאה'")).firstMatch
        if tap(date, "date") { rest(2); tap(app.buttons["שמירה"], "today"); rest(1.5) }
        tap(app.buttons["זוג"], "who"); rest(0.8)
        drag(0.65, 0.4); rest(0.8)
        tap(app.buttons["אוכל ומסעדות"], "taste"); rest(0.6)
        tap(app.buttons["היסטוריה ותרבות"], "taste"); rest(1.2)
        tap(app.buttons["לבנות מסלול"], "build")
        XCTAssert(app.buttons["מאשרים וממשיכים"].waitForExistence(timeout: 20))
        mark("consent"); rest(6)
        tap(app.buttons["מאשרים וממשיכים"], "agree")

        XCTAssert(app.staticTexts["בונים את המסלול"].waitForExistence(timeout: 30))
        mark("building")
        let ready = app.buttons.containing(NSPredicate(format: "label CONTAINS 'מלונות והמלצות'")).firstMatch
        XCTAssert(ready.waitForExistence(timeout: 420), "the route never came")
        mark("ready"); rest(5)
        tap(app.buttons["יום 2"], "day 2"); rest(2.5)
        tap(app.buttons["יום 1"], "day 1"); rest(1.5)
        drag(0.75, 0.35); rest(3)

        mark("stop")
        let hours = app.staticTexts.matching(NSPredicate(format: "label MATCHES '[0-9]{2}:[0-9]{2}'"))
        print("HOURS \(hours.allElementsBoundByIndex.map(\.label))")
        let seen = hours.allElementsBoundByIndex.filter(\.isHittable)
        if let one = seen.dropFirst().first ?? seen.first, tap(one, "a stop") {
            rest(2.5)
            let clock = app.datePickers.firstMatch
            if tap(clock.buttons.firstMatch.exists ? clock.buttons.firstMatch : clock, "the time") {
                rest(1.5)
                let wheel = app.pickerWheels.element(boundBy: 0) // the minutes: the hours do not follow a drag
                if wheel.waitForExistence(timeout: 8) {
                    print("WHEELS \(app.pickerWheels.allElementsBoundByIndex.map { "\($0.value ?? "")" })")
                    let c = wheel.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.5))
                    c.press(forDuration: 0.05, thenDragTo: c.withOffset(.init(dx: 0, dy: -36)), withVelocity: 90, thenHoldForDuration: 0.2)
                    rest(1.5)
                    print("WHEELS \(app.pickerWheels.allElementsBoundByIndex.map { "\($0.value ?? "")" })")
                    app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.9)).tap(); rest(1.2) // beside the wheels: they close
                } else { print("SEEN \(app.debugDescription)") }
            }
            tap(app.buttons["שמירה"], "save"); rest(3.5)
            print("HOURS \(hours.allElementsBoundByIndex.map(\.label))")
        }

        mark("map")
        drag(0.35, 0.7); rest(1)
        tap(app.buttons["מפת היום"], "the map"); rest(5)
        tap(app.buttons["סגירה"], "close the map"); rest(1.2)

        mark("today")
        tab("היום"); rest(4)
        drag(0.7, 0.4); rest(2.5)

        mark("account")
        tab("חשבון"); rest(4)
        tap(app.buttons["עזרה ודיווח"], "help"); rest(3.5)
        tap(app.buttons["סגירה"], "close help"); rest(1.5)
        tap(app.buttons["מחיקת כל הנתונים שלי"], "delete my data")
        XCTAssert(app.buttons["מחיקה לתמיד"].waitForExistence(timeout: 30)); rest(4.5)
        tap(app.buttons["ביטול"], "cancel"); rest(2.5)
        mark("end"); rest(1)
    }
}
