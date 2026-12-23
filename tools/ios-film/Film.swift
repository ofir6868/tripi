import XCTest

/// Walks through the app at the pace of a hand, for the screen recording made by
/// .github/workflows/ios-film.yml. The trips are the made-up ones of -demo (ios/TripMaker/Demo.swift).
final class Film: XCTestCase {
    @MainActor func testWalk() throws {
        continueAfterFailure = true
        let app = XCUIApplication()
        app.launchArguments = ["-demo", "YES", "-screen", "today"]
        app.launch()
        XCTAssert(app.staticTexts["הבא בתור"].waitForExistence(timeout: 60))
        mark("today")
        rest(3)
        glide(app, 0.72, 0.38); rest(1.2)
        glide(app, 0.72, 0.30); rest(1.2)

        mark("trips")
        app.tabBars.buttons["הטיולים שלי"].tap(); rest(2)
        // the card itself is one element, named by all its texts
        app.buttons.containing(NSPredicate(format: "label CONTAINS %@", "רומא בארבעה ימים")).firstMatch.tap()
        XCTAssert(app.buttons["יום 3"].waitForExistence(timeout: 20))
        mark("trip")
        rest(1.8)
        app.buttons["יום 3"].tap(); rest(1.6)
        glide(app, 0.72, 0.34); rest(1.6)
        glide(app, 0.40, 0.74); rest(0.8)
        app.buttons["יום 4"].tap(); rest(1.4)

        mark("new")
        app.tabBars.buttons["טיול חדש"].tap()
        let ask = app.webViews.textFields["הודעה לצפי"]
        XCTAssert(ask.waitForExistence(timeout: 60))
        mark("page")
        rest(1.5)
        // written and never sent: nothing here reaches the AI or the live database
        ask.tap(); rest(0.8)
        ask.typeText("ארבעה ימים ברומא, אוכל טוב ובלי לרוץ")
        rest(2.5)
        mark("end")
    }

    private func rest(_ s: Double) { Thread.sleep(forTimeInterval: s) }
    private func mark(_ s: String) { print("FILM \(s) \(Date().timeIntervalSince1970)") }
    @MainActor private func glide(_ app: XCUIApplication, _ from: Double, _ to: Double) {
        let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: from))
        let b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: to))
        a.press(forDuration: 0.05, thenDragTo: b, withVelocity: 420, thenHoldForDuration: 0.1)
    }
}
