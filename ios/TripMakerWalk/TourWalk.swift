import XCTest

/// The tour as a new traveller meets it, by hand: by itself on a first launch and only then, by
/// button and by swipe, and again from the account tab. "[tour]" in a commit message runs it.
final class TourWalk: XCTestCase {
    private let app = XCUIApplication()

    private func shot(_ name: String) {
        guard let dir = ProcessInfo.processInfo.environment["SHOTS"] else { return }
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: dir).appending(path: "t-\(name).png"))
    }
    private func title(_ s: String) -> XCUIElement { app.staticTexts[s] }

    func testTour() {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(he)", "-AppleLocale", "he_IL"]
        app.launch() // the workflow has just installed the app anew
        XCTAssert(title("מסלול מוכן, יום אחרי יום").waitForExistence(timeout: 60), "a new install opens on the tour")
        Thread.sleep(forTimeInterval: 4); shot("1")
        for (i, t) in ["משנים כל תחנה", "בטיול, רואים מה הלאה", "מתכננים יחד", "תזכורות וכרטיסים"].enumerated() {
            app.buttons["tour-next"].tap()
            XCTAssert(title(t).waitForExistence(timeout: 10), t)
            Thread.sleep(forTimeInterval: 1.5); shot("\(i + 2)")
        }
        // the screen behind the tour has a button of the same words
        XCTAssertEqual(app.buttons["tour-next"].label, "לתכנן טיול")
        app.buttons["tour-next"].tap()
        XCTAssert(app.buttons["לבנות מסלול"].waitForExistence(timeout: 10), "it ends where a trip begins")
        shot("end")

        app.terminate(); app.launch()
        XCTAssert(app.tabBars.buttons["חשבון"].waitForExistence(timeout: 60))
        Thread.sleep(forTimeInterval: 3)
        XCTAssertFalse(app.buttons["דילוג"].exists, "the second launch has no tour")

        app.tabBars.buttons["חשבון"].tap()
        let again = app.buttons["הדרכה על האפליקציה"]
        XCTAssert(again.waitForExistence(timeout: 10)); shot("account")
        again.tap()
        XCTAssert(title("מסלול מוכן, יום אחרי יום").waitForExistence(timeout: 10))
        // the next page of a Hebrew app is on the left
        app.swipeRight()
        XCTAssert(title("משנים כל תחנה").waitForExistence(timeout: 10), "a swipe turns the page")
        app.swipeLeft()
        XCTAssert(title("מסלול מוכן, יום אחרי יום").waitForExistence(timeout: 10))
        app.buttons["דילוג"].tap()
        XCTAssert(again.waitForExistence(timeout: 10) && app.buttons["דילוג"].waitForNonExistence(timeout: 10))
    }
}
