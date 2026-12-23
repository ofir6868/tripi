import XCTest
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
        XCTAssertEqual(Reminders.plan([try detail(start: nil), try detail(start: "2027-03-10", draft: true)], now: before, calendar: jerusalem), [])
        XCTAssertEqual(Reminders.plan(Array(repeating: d, count: 40), now: before, calendar: jerusalem).count, Reminders.limit)
    }

    func testTheAppSignInSecretMatchesTheServersChallenge() {
        // sha256("abc") in base64url, as routes/auth.js computes it
        XCTAssertEqual(SignIn.challenge("abc"), "ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0")
        XCTAssertEqual(SignIn.hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
    }
}
