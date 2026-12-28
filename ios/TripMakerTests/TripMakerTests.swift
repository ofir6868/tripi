import XCTest
import MapKit
@testable import TripMaker

final class TripMakerTests: XCTestCase {
    private func detail(start: String?, days: Int = 3, draft: Bool = false, moments: String = "[]") throws -> TripDetail {
        let json = """
        {"trip":{"id":1,"share_code":"123456","title":"רומא","days":\(days),"is_draft":\(draft),"start_date":\(start.map { "\"\($0)\"" } ?? "null"),
         "day_names":{"2":{"t":"הוותיקן","a":7}},"day_titles":null,"something_new":[1]},
         "items":[
          {"id":3,"day_number":1,"time_label":null,"title":"ג'לטו","sort_order":0},
          {"id":1,"day_number":1,"time_label":"9:00","title":"קולוסיאום","transit":null},
          {"id":2,"day_number":1,"time_label":"06:10","title":"טיסה","category":"נסיעה","transit":{"mode":"flight","number":"LY381","tickets":[{"name":"כרטיס","size":1,"file":9},{"name":"כרטיס","size":1,"file":9},{"name":"ישן","size":2}]}},
          {"id":4,"day_number":2,"time_label":"10:00","title":"ותיקן"}],
         "hotels":[{"id":1,"name":"מלון","night_start":1,"night_end":2}],"moments":\(moments),"canEdit":true}
        """
        return try JSONDecoder().decode(TripDetail.self, from: Data(json.utf8))
    }

    func testReadsATripAndOrdersItsDay() throws {
        let d = try detail(start: "2027-03-10T00:00:00.000Z")
        XCTAssertEqual(d.stops(day: 1).map(\.id), [2, 1, 3])
        XCTAssertEqual(d.stops(day: 1)[1].hour, "09:00")
        XCTAssertEqual(d.trip.dayName(2), "הוותיקן")
        XCTAssertNil(d.trip.dayName(1))
        XCTAssertEqual(d.tickets.map(\.file), [9])
        XCTAssertEqual(d.hotel(night: 2)?.name, "מלון")
        XCTAssertNil(d.hotel(night: 3))
    }

    func testTheStopUnderWay() {
        func stop(_ id: Int, _ time: String?, arr: String? = nil) -> Stop {
            Stop(id: id, dayNumber: 1, timeLabel: time, title: "תחנה", transit: arr.map { Transit(mode: "train", arr: $0) })
        }
        let day = [stop(1, "09:00"), stop(2, "10:00"), stop(3, "16:00", arr: "19:30"), stop(4, "23:00", arr: "01:00"), stop(5, nil)]
        func at(_ h: Int, _ m: Int = 0) -> Int? { TripDetail.underWay(day, at: h * 60 + m)?.id }
        XCTAssertNil(at(8, 59))
        XCTAssertEqual(at(9), 1)
        XCTAssertEqual(at(10), 2)
        XCTAssertEqual(at(11, 59), 2)
        XCTAssertNil(at(12)) // two hours on, nothing says it is still going
        XCTAssertEqual(at(19, 29), 3)
        XCTAssertNil(at(19, 30))
        XCTAssertEqual(at(23, 59), 4)
    }

    func testDaysAreDaysInEveryTimeZone() throws {
        let t = try detail(start: "2027-03-10T00:00:00.000Z").trip
        XCTAssertEqual(t.start, Day(y: 2027, m: 3, d: 10))
        XCTAssertEqual(t.end, Day(y: 2027, m: 3, d: 12))
        XCTAssertEqual(t.dayNumber(on: Day(y: 2027, m: 3, d: 9)), 0)
        XCTAssertTrue(t.isUnderWay(on: Day(y: 2027, m: 3, d: 12)))
        XCTAssertTrue(t.isBehind(on: Day(y: 2027, m: 3, d: 13)))
        // a clock change inside the span does not lose a day
        XCTAssertEqual(Day(y: 2027, m: 3, d: 25).days(to: Day(y: 2027, m: 3, d: 28)), 3)
        let ny = Calendar.gregorian(TimeZone(identifier: "America/New_York")!)
        XCTAssertEqual(Day(Date(timeIntervalSince1970: 1_804_651_200), in: ny).days(to: Day(Date(timeIntervalSince1970: 1_804_651_200), in: .gregorian(.gmt))), 1)
    }

    func testRemindersInOrderAndOnlyAhead() throws {
        let jerusalem = Calendar.gregorian(TimeZone(identifier: "Asia/Jerusalem")!)
        let m = #"[{"id":5,"title":"רכבת לפירנצה","starts_at":"2027-03-11T14:00:00.000Z","lead_minutes":60,"status":"active"},{"id":6,"title":"הצעה","starts_at":"2027-03-11T15:00:00.000Z","status":"proposed"}]"#
        let d = try detail(start: "2027-03-10", moments: m)
        let before = jerusalem.date(from: DateComponents(year: 2027, month: 3, day: 1))!
        let all = Reminders.plan([d], now: before, calendar: jerusalem)
        XCTAssertEqual(all.map(\.id), ["eve-123456", "day-123456-1", "day-123456-2", "moment-5"])
        XCTAssertEqual(all[1].body, "06:10 טיסה ועוד 2")
        XCTAssertEqual(all[2].title, "יום 2 · הוותיקן")
        XCTAssertEqual(all[3].when.hour, 15) // 16:00 in Jerusalem, an hour ahead
        XCTAssertEqual(all[3].body, "בשעה 16:00 · רומא")
        let midway = jerusalem.date(from: DateComponents(year: 2027, month: 3, day: 11, hour: 8))!
        XCTAssertEqual(Reminders.plan([d], now: midway, calendar: jerusalem).map(\.id), ["moment-5"])
        var empty = try detail(start: "2027-03-10", draft: true); empty.items = []
        XCTAssertEqual(Reminders.plan([try detail(start: nil), empty], now: before, calendar: jerusalem), [])
        XCTAssertEqual(Reminders.plan(Array(repeating: d, count: 40), now: before, calendar: jerusalem).count, Reminders.limit)
    }

    func testTheAppSignInSecretMatchesTheServersChallenge() {
        // sha256("abc") in base64url, as routes/auth.js computes it
        XCTAssertEqual(SignIn.challenge("abc"), "ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0")
        XCTAssertEqual(SignIn.hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
    }

    // MARK: the day's map

    private let cologne = [(50.9413, 6.9583), (50.9408, 6.9600), (50.9372, 6.9625), (50.9392, 6.9606)].map { CLLocationCoordinate2D(latitude: $0.0, longitude: $0.1) }

    func testADaysMapIsAsWideAsTheDay() {
        func km(_ r: MKMapRect) -> Double { r.width / MKMapPointsPerMeterAtLatitude(MKMapPoint(x: r.midX, y: r.midY).coordinate.latitude) / 1000 }
        let day = Framing.rect(cologne)
        XCTAssertLessThan(km(day), 1.5)
        cologne.forEach { XCTAssertTrue(day.contains(MKMapPoint($0))) }
        // one stop: its own streets, in the middle
        let one = Framing.rect([cologne[0]])
        XCTAssertEqual(km(one), 0.7, accuracy: 0.05)
        XCTAssertEqual(MKMapPoint(x: one.midX, y: one.midY).coordinate.latitude, 50.9413, accuracy: 0.0001)
        // a wrong pin across the sea, or the airport at home, does not widen it
        let newYork = CLLocationCoordinate2D(latitude: 40.7128, longitude: -74.0060)
        XCTAssertEqual(km(Framing.rect(cologne + [newYork])), km(day), accuracy: 0.01)
        // a real day trip is shown whole, and so are two stops however far
        let bonn = CLLocationCoordinate2D(latitude: 50.7374, longitude: 7.0982)
        XCTAssertTrue(Framing.rect(cologne + [bonn]).insetBy(dx: -1, dy: -1).contains(MKMapPoint(bonn)))
        XCTAssertTrue(Framing.rect([cologne[0], newYork]).insetBy(dx: -1, dy: -1).contains(MKMapPoint(newYork)))
        XCTAssertNil(MapPin(Stop(id: 1, dayNumber: 1, title: "בלי מיקום", lat: 0, lon: 0)))
    }

    /// laid out first as a sliver, then under a bar, as when the planner opens a trip: every
    /// stop is still inside the picture
    @MainActor func testEveryStopIsInThePictureWhateverTheScreenDoes() {
        let host = UIViewController(), v = FramedMap()
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
        window.rootViewController = host; window.makeKeyAndVisible()
        host.additionalSafeAreaInsets = UIEdgeInsets(top: 400, left: 0, bottom: 200, right: 0)
        v.frame = CGRect(x: 16, y: 0, width: 370, height: 4)
        host.view.addSubview(v)
        XCTAssertFalse(v.map.isUserInteractionEnabled) // a scrolling finger leaves it be
        func check(_ what: String, _ c: [CLLocationCoordinate2D]) {
            v.layoutIfNeeded()
            let inside = v.bounds.insetBy(dx: 12, dy: 12)
            for p in c {
                let at = v.map.convert(p, toPointTo: v)
                XCTAssertTrue(inside.contains(at), "\(what): \(at) of \(v.bounds.size)")
            }
            XCTAssertLessThan(v.map.region.span.latitudeDelta, 0.05, what)
        }
        v.show(cologne.map { MapPin(title: "", lat: $0.latitude, lon: $0.longitude) })
        v.layoutIfNeeded()
        v.frame = CGRect(x: 16, y: 60, width: 370, height: 210)
        check("under the bar", cologne)
        v.frame.origin.y = 500
        check("moved", cologne)
        let park = CLLocationCoordinate2D(latitude: 50.9583, longitude: 6.9733)
        UIView.performWithoutAnimation { v.show([MapPin(title: "", lat: park.latitude, lon: park.longitude)]) }
        v.frame.size.width = 371
        check("another day, one stop", [park])
    }

    @MainActor func testATripWithNoDatesIsNotNoTrip() throws {
        let store = AppStore(demo: true)
        let bare = try detail(start: nil)
        store.seed(nil, [bare])
        XCTAssertEqual(store.undated?.shareCode, "123456")
        XCTAssertNil(store.next(after: .today))
        // a plan counts once it has a route, and never before a trip that is settled
        var plan = try detail(start: nil, draft: true)
        store.seed(nil, [plan])
        XCTAssertEqual(store.undated?.shareCode, "123456")
        plan.items = []
        store.seed(nil, [plan])
        XCTAssertNil(store.undated)
    }

    // MARK: a new trip

    func testFindsAPlaceAsItIsTyped() {
        XCTAssertGreaterThan(Place.all.count, 700)
        XCTAssertGreaterThan(Place.popular.count, 7)
        XCTAssertEqual(Place.search("רומ").first?.name, "רומא")
        XCTAssertEqual(Place.search("rome").first?.name, "רומא")
        XCTAssertEqual(Place.search("יוון").first?.country, "יוון")
        XCTAssertEqual(Place.search("סנטורני").first?.name, "סנטוריני") // a letter short
        XCTAssertEqual(Place.search("ניו-יורק").first?.name, "ניו יורק")
        XCTAssertTrue(Place.search("ר").isEmpty)
        XCTAssertTrue(Place.search("קשקושבלבוש").isEmpty)
        XCTAssertTrue(Place.oneOff("abcd", "abxd") && Place.oneOff("abcd", "abd") && Place.oneOff("abcd", "abcde"))
        XCTAssertFalse(Place.oneOff("abcd", "axyd"))
    }
    func testANewTripIsWhatTheSiteExpects() throws {
        var p = TripPlan()
        p.places = [try XCTUnwrap(Place.search("רומא").first), Place(name: "עיירה", country: nil)]
        p.days = 6; p.start = Day(y: 2027, m: 3, d: 9); p.who = "זוג"; p.likes = ["קניות", "חופים וים"]; p.notes = " עם עגלה \n"
        let b = p.body(ai: true)
        XCTAssertTrue(JSONSerialization.isValidJSONObject(b))
        XCTAssertEqual(b["title"] as? String, "רומא · עיירה")
        XCTAssertEqual(b["start_date"] as? String, "2027-03-09")
        XCTAssertEqual(b["days"] as? Int, 6)
        let s = try XCTUnwrap(b["plan_state"] as? [String: Any])
        XCTAssertEqual(s["interests"] as? [String], ["חופים וים", "קניות"])
        XCTAssertEqual(s["facts"] as? [String], ["מי נוסע: זוג"])
        XCTAssertEqual(s["notes"] as? String, "עם עגלה")
        XCTAssertNil(p.body(ai: false)["plan_state"]) // nothing for the AI from whoever said no
    }
    func testLinksLeaveWithNoPartnersCounter() {
        let shop = "https://www.tiqets.com/he/rome-c71631/"
        let wrapped = URL(string: "https://tp.media/r?campaign_id=89&marker=766283&p=2074&trs=567116&u=" + shop.addingPercentEncoding(withAllowedCharacters: .alphanumerics)!)!
        XCTAssertEqual(WebModel.plain(wrapped).absoluteString, shop)
        XCTAssertEqual(WebModel.plain(URL(string: "https://www.aviasales.com/search/TLV0103ROM1?marker=766283")!).query() ?? "", "")
        XCTAssertEqual(WebModel.plain(URL(string: "https://www.booking.com/x?a=1")!).absoluteString, "https://www.booking.com/x?a=1")
    }
    func testTheFirstEmptyDay() throws {
        XCTAssertEqual(try detail(start: nil).firstEmptyDay, 3)
        XCTAssertNil(try detail(start: nil, days: 2).firstEmptyDay)
    }

    // MARK: files that are only on this phone

    private func phone() -> (PhoneFiles, URL) {
        let root = URL.temporaryDirectory.appending(path: UUID().uuidString)
        addTeardownBlock { try? FileManager.default.removeItem(at: root) }
        return (PhoneFiles(shown: root.appending(path: "files"), held: root.appending(path: "held")), root)
    }
    private func put(_ text: String, _ name: String, _ dir: URL) throws {
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        try Data(text.utf8).write(to: dir.appending(path: name))
    }
    private func names(_ dir: URL) -> [String] { ((try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? []).sorted() }

    func testFilesWaitForTheirOwnerAndNobodyElse() throws {
        let (p, root) = phone()
        try put("a", "כרטיס.pdf", p.mine("111111")); try put("b", "ביטוח", p.mine("222222"))
        try put("site", "אישור.pdf", root.appending(path: "files/111111/site-9")) // the site has this one
        p.hold(for: 7)
        XCTAssertEqual(names(p.mine("111111")) + names(p.mine("222222")), [], "still in sight")
        XCTAssertEqual(names(root.appending(path: "files/111111/site-9")), ["אישור.pdf"])
        p.bringBack(for: 8)
        XCTAssertEqual(names(p.mine("111111")) + names(p.mine("222222")), [], "somebody else got them")
        // meanwhile the same name was shared in anew: neither is written over
        try put("c", "כרטיס.pdf", p.mine("111111"))
        p.bringBack(for: 7)
        XCTAssertEqual(names(p.mine("111111")), ["כרטיס 2.pdf", "כרטיס.pdf"]); XCTAssertEqual(names(p.mine("222222")), ["ביטוח"])
        XCTAssertEqual(try String(contentsOf: p.mine("111111").appending(path: "כרטיס.pdf"), encoding: .utf8), "c")
        XCTAssertEqual(try String(contentsOf: p.mine("111111").appending(path: "כרטיס 2.pdf"), encoding: .utf8), "a")
        XCTAssertEqual(names(root.appending(path: "held")), [], "something stayed behind")
    }
    func testFilesHeldTwiceAndTheOnesNobodyCameFor() throws {
        let (p, root) = phone()
        try put("a", "x.pdf", p.mine("111111")); p.hold(for: 7)
        try put("b", "x.pdf", p.mine("111111")); p.hold(for: 7)
        XCTAssertEqual(names(root.appending(path: "held/7/111111")), ["x 2.pdf", "x.pdf"])
        p.sweep(now: .now.addingTimeInterval(89 * 86400)); XCTAssertEqual(names(root.appending(path: "held")), ["7"])
        p.sweep(now: .now.addingTimeInterval(91 * 86400)); XCTAssertEqual(names(root.appending(path: "held")), [])
        try put("a", "x.pdf", p.mine("111111")); p.hold(for: 7); p.forget(7); p.bringBack(for: 7)
        XCTAssertEqual(names(p.mine("111111")), [])
    }
    /// the whole store: who signs in after what
    @MainActor func testWhoSeesTheFilesAfterASignInEnds() throws {
        AppStore().signOut()
        let store = AppStore()
        let noa = Person(id: 2_000_000_007, name: "נועה"), dan = Person(id: 2_000_000_008, name: "דן")
        defer { store.signIn("t", dan); store.signOut(); store.signIn("t", noa); store.signOut() }
        let ticket = URL.temporaryDirectory.appending(path: "\(UUID().uuidString).pdf"); try Data("a".utf8).write(to: ticket)
        // nothing here waits, so the refresh each sign-in asks for never gets to run
        store.signIn("t1", noa); XCTAssertTrue(store.add(ticket, to: "111111"))
        store.ended()
        XCTAssertNil(store.token); XCTAssertNil(store.person); XCTAssertEqual(store.files("111111"), [])
        store.signIn("t2", dan); XCTAssertEqual(store.files("111111"), [], "another person sees them")
        store.signOut(); XCTAssertEqual(store.files("111111"), [])
        store.signIn("t3", noa); XCTAssertEqual(store.files("111111").count, 1, "they did not come back")
        // another person signs in on a page while Noa is still in
        store.signIn("t4", dan); XCTAssertEqual(store.files("111111"), [])
        store.signIn("t5", noa); XCTAssertEqual(store.files("111111").count, 1)
        // the same person, a new key
        store.signIn("t6", noa); XCTAssertEqual(store.files("111111").count, 1)
        // her own "יציאה" is for good
        store.signOut(); store.signIn("t7", noa); XCTAssertEqual(store.files("111111"), [])
    }
}
