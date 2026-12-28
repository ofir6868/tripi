import XCTest
import WebKit
@testable import TripMaker

/// The app against the real site, with a guest and a trip made for it and deleted at the
/// end. Runs only when asked (TM_LIVE=1), and says it is a test (lib/test-traffic.js).
@MainActor
final class LiveTests: XCTestCase {
    private func ask(_ path: String, _ body: [String: Any]? = nil, token: String? = nil) async throws -> [String: Any] {
        var r = URLRequest(url: URL(string: path, relativeTo: Site.root)!)
        r.setValue("1", forHTTPHeaderField: "x-tripmaker-test")
        r.setValue("tripmaker-ios-test", forHTTPHeaderField: "User-Agent")
        if let token { r.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let body {
            r.httpMethod = "POST"
            r.setValue("application/json", forHTTPHeaderField: "Content-Type")
            r.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        // a simulator that has just started refuses its first secure connections
        var got: (Data, URLResponse)?
        for turn in 1...5 where got == nil {
            do { got = try await URLSession.shared.data(for: r) }
            catch let e as URLError where e.code == .secureConnectionFailed && turn < 5 { print("LiveTests: refused, turn \(turn)"); try await Task.sleep(for: .seconds(6)) }
        }
        let (d, reply) = try XCTUnwrap(got)
        XCTAssertEqual((reply as? HTTPURLResponse)?.statusCode, 200, "\(path): \(String(data: d.prefix(200), encoding: .utf8) ?? "")")
        return try JSONSerialization.jsonObject(with: d) as? [String: Any] ?? [:]
    }
    private func forget(_ token: String) async throws {
        var r = URLRequest(url: URL(string: "/api/me/delete", relativeTo: Site.root)!)
        r.httpMethod = "POST"
        r.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.httpBody = Data(#"{"confirm":true}"#.utf8)
        _ = try await URLSession.shared.data(for: r)
    }
    private func until(_ what: String, _ seconds: Double = 30, _ ok: () async -> Bool) async throws {
        let end = Date.now.addingTimeInterval(seconds)
        while Date.now < end { if await ok() { return }; try await Task.sleep(for: .milliseconds(250)) }
        XCTFail("never happened: \(what)")
    }

    func testAGuestsTripFromTheSiteToThePhoneAndGone() async throws {
        try XCTSkipUnless(ProcessInfo.processInfo.environment["TM_LIVE"] == "1")
        let guest = try await ask("/api/auth/guest", [:])
        let token = try XCTUnwrap(guest["token"] as? String), user = try XCTUnwrap(guest["user"] as? [String: Any])
        // whatever fails below, nothing of this test stays on the site
        var guests = [token]
        addTeardownBlock { [self] in for t in await MainActor.run(body: { guests }) { try? await forget(t) } }
        let start = Day.today.adding(1)
        let trip = try await ask("/api/trips", [
            "title": "בדיקת אייפון", "destination": "רומא", "country": "איטליה", "days": 2, "draft": false,
            "destinations": [["name": "רומא", "country": "איטליה", "lat": 41.9, "lon": 12.49]],
            "start_date": String(format: "%04d-%02d-%02d", start.y, start.m, start.d),
            "items": [["day_number": 1, "time_label": "12:00", "title": "הפנתאון"], ["day_number": 1, "time_label": "09:00", "title": "הקולוסיאום"]],
        ], token: token)
        let code = try XCTUnwrap(trip["share_code"] as? String)

        // the site's trip reaches the phone...
        let store = AppStore()
        store.signIn(token, try JSONDecoder().decode(Person.self, from: JSONSerialization.data(withJSONObject: user)))
        await store.refreshNow()
        XCTAssertEqual(store.trips.map(\.shareCode), [code])
        XCTAssertEqual(store.trips.first?.start, start)
        XCTAssertEqual(store.details[code]?.stops(day: 1).map(\.title), ["הקולוסיאום", "הפנתאון"])
        XCTAssertEqual(store.person?.guest, true)
        // ...and is there the moment the app opens again, before anything is fetched
        let again = AppStore()
        XCTAssertTrue(again.token == token, "the sign-in did not survive a restart") // never the value: the log is public
        XCTAssertEqual(again.details[code]?.items.count, 2)

        // the site's own page, inside the app, is signed in as the same person
        var asked: Bool?
        let web = WebModel()
        web.view.frame = CGRect(x: 0, y: 0, width: 400, height: 800)
        web.attach(store) { asked = $0.joining }
        web.load(Site.root.appending(path: "plan"))
        try await until("the planner loads signed in", 120) {
            (try? await web.view.evaluateJavaScript("typeof TRIPMAKER !== 'undefined' && TRIPMAKER.token") as? String) == token
        }
        // the page draws its header a moment later, and here it stays unseen
        try await until("the page drops its own header", 60) {
            (try? await web.view.evaluateJavaScript("(() => { const h = document.querySelector('.site-header'); return !!h && document.documentElement.classList.contains('tm-app') && getComputedStyle(h).display === 'none'; })()") as? Bool) == true
        }
        // "sign up" on the page opens the app's own sheet
        _ = try? await web.view.evaluateJavaScript("openAuthModal(() => {}, 'register', 'test'); 1")
        try await until("the app is asked to sign in", 20) { asked == true }
        // a guest the page makes becomes the app's guest
        let second = try await ask("/api/auth/guest", [:])
        let other = try XCTUnwrap(second["token"] as? String)
        guests.append(other)
        _ = try await web.view.callAsyncJavaScript("TRIPMAKER.saveAuth(token, user); return 1", arguments: ["token": other, "user": second["user"]!], in: nil, contentWorld: .page)
        try await until("the app takes the page's guest", 20) { store.token == other }

        // a key the site refuses: the sign-in ends, and a file that is only on this phone waits
        let mine = try XCTUnwrap(store.person)
        let ticket = URL.temporaryDirectory.appending(path: "\(UUID().uuidString).pdf"); try Data("a".utf8).write(to: ticket)
        XCTAssertTrue(store.add(ticket, to: code))
        store.signIn("refused", mine)
        XCTAssertEqual(store.files(code).count, 1)
        try await until("the refused sign-in ends", 40) { await store.refreshNow(); return store.token == nil }
        XCTAssertEqual(store.files(code), [])
        store.signIn(other, mine)
        XCTAssertEqual(store.files(code).count, 1, "the file did not come back")

        // both guests go, and the phone lets go of them
        let gone = try await ask("/api/me/delete", ["confirm": true], token: token)
        XCTAssertEqual(gone["ok"] as? Bool, true)
        _ = try await ask("/api/me/delete", ["confirm": true], token: other)
        guests = []
        try await until("the phone forgets a deleted account", 40) { await store.refreshNow(); return store.token == nil }
        XCTAssertTrue(store.trips.isEmpty)
        XCTAssertNil(AppStore().token)
        // deleted, not only ended: the file went with the account
        store.signIn(other, mine); XCTAssertEqual(store.files(code), []); store.signOut()
    }

    /// a trip made, changed and deleted on the phone's own screens, by somebody who never signed in
    func testATripPlannedOnThePhone() async throws {
        let live = ProcessInfo.processInfo.environment
        try XCTSkipUnless(live["TM_LIVE"] == "1")
        AppStore().signOut()
        let store = AppStore()
        addTeardownBlock { [self] in if let t = await MainActor.run(body: { store.token }) { try? await forget(t); await MainActor.run { store.signOut() } } }
        var plan = TripPlan()
        plan.places = Array(Place.search("רומא").prefix(1)); plan.days = 2
        let code = try await store.create(plan, ai: false)
        XCTAssertEqual(store.person?.guest, true)
        XCTAssertNotEqual(store.person?.aiOk, true)
        XCTAssertNil(store.building[code])
        try await store.save(["title": "הפנתאון", "day_number": 2, "time_label": "09:30", "note": "", "lat": 41.8986, "lon": 12.4769], stop: nil, in: code)
        var stop = try XCTUnwrap(store.details[code]?.items.first)
        XCTAssertEqual(stop.hour, "09:30"); XCTAssertEqual(stop.dayNumber, 2); XCTAssertNotNil(stop.lat)
        try await store.save(["title": "הפנתאון מבפנים", "day_number": 1, "time_label": NSNull()], stop: stop.id, in: code)
        stop = try XCTUnwrap(store.details[code]?.items.first)
        XCTAssertEqual(stop.title, "הפנתאון מבפנים"); XCTAssertEqual(stop.dayNumber, 1); XCTAssertNil(stop.hour); XCTAssertNotNil(stop.lat)
        let start = Day.today.adding(20)
        try await store.setStart(start, of: code)
        XCTAssertEqual(store.trips.first?.start, start)
        XCTAssertEqual(store.next(after: .today)?.shareCode, code)
        try await store.remove(stop: stop.id, from: code)
        XCTAssertEqual(store.details[code]?.items.count, 0)
        // a guest is asked for an account before others can open it
        do { try await store.publish(code); XCTFail("a guest shared a trip") } catch let t as Site.Trouble { XCTAssertEqual(t.status, 401) }

        // the site's planner writes the route: asked for only in a run that says so, it costs
        if live["TM_BUILD"] == "1" {
            try await store.setAI(true)
            store.build(code)
            XCTAssertEqual(store.building[code], .running)
            try await until("the route is built", 260) { store.building[code] == nil }
            let d = try XCTUnwrap(store.details[code])
            XCTAssertGreaterThan(d.items.count, 5); XCTAssertNil(d.firstEmptyDay)
            print("LiveTests: a route of \(d.items.count) stops, \(d.items.filter { $0.lat != nil }.count) on the map")
        }
        try await store.delete(trip: code)
        XCTAssertTrue(store.trips.isEmpty); XCTAssertNil(store.details[code])
    }
}
