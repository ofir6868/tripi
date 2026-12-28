import XCTest
@testable import TripMaker

/// What the widgets say, at every minute that matters.
final class NextUpTests: XCTestCase {
    private let monday = Day(y: 2027, m: 3, d: 8)
    private func stop(_ id: Int, _ day: Int, _ time: String?, _ title: String = "תחנה", arr: String? = nil) -> Stop {
        Stop(id: id, dayNumber: day, timeLabel: time, title: title, note: "סוד", transit: arr.map { Transit(mode: "train", arr: $0, booking: "XK7P2Q", seat: "14A") })
    }
    private func trip(_ start: Day?, days: Int = 4, code: String = "a", id: Int = 1, draft: Bool = false, _ items: [Stop]) -> TripDetail {
        TripDetail(trip: TripSummary(id: id, shareCode: code, title: "רומא", startDate: start?.iso, days: days, isDraft: draft), items: items)
    }
    private var rome: TripDetail {
        trip(monday, [stop(1, 1, "06:10", arr: "09:05"), stop(2, 1, "13:00"), stop(3, 1, "19:30"), stop(4, 2, "10:00"), stop(5, 2, nil), stop(6, 4, "12:00"), stop(7, 4, "23:00", arr: "01:30")])
    }
    private func at(_ d: Day, _ h: Int, _ m: Int = 0, _ all: [TripDetail]) -> NextUp { NextUp.at(d, minute: h * 60 + m, Shelf(all)) }
    private func ids(_ u: NextUp) -> (now: Int?, ahead: [Int], away: [Int]) {
        guard case .underWay(_, let now, let ahead) = u.state else { return (nil, [], []) }
        return (now?.id, ahead.map(\.stop.id), ahead.map(\.away))
    }
    private func check(_ u: NextUp, _ now: Int?, _ ahead: [Int], _ away: [Int], line: UInt = #line) {
        let g = ids(u)
        XCTAssertEqual(g.now, now, line: line); XCTAssertEqual(g.ahead, ahead, line: line); XCTAssertEqual(g.away, away, line: line)
    }

    func testThroughATrip() {
        let t = [rome]
        check(at(monday, 0, 0, t), nil, [1, 2], [0, 0])
        check(at(monday, 7, 0, t), 1, [2, 3], [0, 0])       // in the air until it lands
        check(at(monday, 9, 5, t), nil, [2, 3], [0, 0])
        check(at(monday, 13, 0, t), 2, [3, 4], [0, 1])
        check(at(monday, 20, 0, t), 3, [4, 5], [1, 1])      // the last stop of the day, and tomorrow
        check(at(monday, 22, 0, t), nil, [4, 5], [1, 1])
        let second = monday.adding(1)
        check(at(second, 11, 0, t), 4, [5, 6], [0, 2])      // a stop with no hour, then a free day
        check(at(second, 19, 59, t), nil, [5, 6], [0, 2])
        check(at(second, 20, 0, t), nil, [6, 7], [2, 2])    // evening: it is not ahead any more
        check(at(monday.adding(2), 9, 0, t), nil, [6, 7], [1, 1])
        let last = monday.adding(3)
        check(at(last, 13, 0, t), 6, [7], [0])
        check(at(last, 23, 30, t), 7, [], [])
        XCTAssertEqual(at(monday.adding(4), 0, 30, t).state, .none)
    }
    func testAStopThatCrossesMidnightIsStillUnderWay() {
        let t = [trip(monday, [stop(1, 1, "23:00", arr: "01:30"), stop(2, 2, "09:00")])]
        check(at(monday.adding(1), 1, 0, t), 1, [2], [0])
        check(at(monday.adding(1), 1, 30, t), nil, [2], [0])
    }
    func testBeforeWithoutDatesAndAfter() {
        XCTAssertEqual(at(monday.adding(-12), 10, 0, [rome]).state, .waiting(days: 12, first: rome.items[0]))
        XCTAssertEqual(at(monday.adding(-1), 23, 59, [rome]).state, .waiting(days: 1, first: rome.items[0]))
        XCTAssertEqual(at(monday, 10, 0, []).state, .none)
        XCTAssertEqual(at(monday, 10, 0, [trip(nil, [stop(1, 1, "09:00")])]).state, .undated)
        XCTAssertEqual(at(monday, 10, 0, [trip(nil, draft: true, [])]).state, .none)      // a plan with no route yet
        XCTAssertEqual(at(monday.adding(9), 10, 0, [rome]).state, .none)
        // over, and another one is coming
        let next = trip(monday.adding(20), code: "b", id: 2, [])
        XCTAssertEqual(at(monday.adding(9), 10, 0, [rome, next]).trip?.shareCode, "b")
        XCTAssertEqual(at(monday.adding(9), 10, 0, [rome, next]).state, .waiting(days: 11, first: nil))
        // a trip with dates and an empty route
        XCTAssertEqual(at(monday.adding(20), 10, 0, [next]).state, .underWay(day: 1, now: nil, ahead: []))
    }

    /// the widgets and the app's Today screen name the same two stops
    @MainActor func testTheWidgetsAgreeWithTheTodayScreen() {
        for d in [Demo.trip(startingIn: 0), rome] {
            for n in 1...d.trip.length {
                let day = d.trip.start!.adding(n - 1), stops = d.stops(day: n)
                for minute in stride(from: 0, to: 1440, by: 5) {
                    let u = ids(NextUp.at(day, minute: minute, Shelf([d])))
                    let now = TripDetail.underWay(stops, at: minute), next = stops.first { ($0.minutes ?? -1) > minute }
                    XCTAssertEqual(u.now, now?.id, "day \(n), minute \(minute)")
                    if let next { XCTAssertEqual(u.ahead.first, next.id, "day \(n), minute \(minute)") }
                }
            }
        }
    }

    func testTheTimelineHoldsEveryChangeAndNothingElse() throws {
        let cal = Calendar.gregorian(TimeZone(identifier: "Europe/Rome")!)
        func date(_ d: Day, _ h: Int, _ m: Int = 0) -> Date { var c = d.components; c.hour = h; c.minute = m; return cal.date(from: c)! }
        let line = NextUp.timeline(Shelf([rome]), from: date(monday, 8), calendar: cal)
        XCTAssertEqual(line.map(\.date), [
            date(monday, 8), date(monday, 9, 5), date(monday, 13), date(monday, 15), date(monday, 19, 30), date(monday, 21, 30),
            date(monday.adding(1), 0), date(monday.adding(1), 10), date(monday.adding(1), 12), date(monday.adding(1), 20),
            date(monday.adding(2), 0),
            date(monday.adding(3), 0), date(monday.adding(3), 12), date(monday.adding(3), 14), date(monday.adding(3), 23),
        ])
        // each entry says what a fresh look at that minute would
        for e in line { XCTAssertEqual(e.up, NextUp.timeline(Shelf([rome]), from: e.date, calendar: cal).first?.up) }
        // by the clock of another place the same stops fall at other moments: asked again within the hour
        let tokyo = NextUp.timeline(Shelf([rome]), from: date(monday, 1), calendar: .gregorian(TimeZone(identifier: "Asia/Tokyo")!))
        XCTAssertEqual(ids(tokyo[0].up).now, 1) // 09:00 there
        XCTAssertEqual(NextUp.again(line, from: line[0].date), line[0].date.addingTimeInterval(3600))
        // counting down: once a day
        let before = NextUp.timeline(Shelf([rome]), from: date(monday.adding(-12), 10), calendar: cal)
        XCTAssertEqual(before.count, 4); XCTAssertEqual(before[1].date, date(monday.adding(-11), 0))
        XCTAssertEqual(NextUp.timeline(Shelf([]), from: date(monday, 8), calendar: cal).count, 1)
        // the night the clocks go forward (28.3.2027) no hour is lost or doubled
        let spring = trip(Day(y: 2027, m: 3, d: 27), [stop(1, 2, "02:30"), stop(2, 2, "10:00")])
        let night = NextUp.timeline(Shelf([spring]), from: date(Day(y: 2027, m: 3, d: 27), 22), calendar: cal)
        XCTAssertEqual(night.last { ids($0.up).now == 2 }?.date, date(Day(y: 2027, m: 3, d: 28), 10))
    }

    func testWhatLeavesTheAppForTheWidgets() throws {
        let shelf = Shelf([rome, trip(nil, code: "u", id: 5, [stop(9, 1, nil)])] + (1...6).map { trip(monday.adding($0 * 10), code: "n\($0)", id: 10 + $0, []) })
        let out = shelf.forWidgets(on: monday)
        XCTAssertEqual(out.map(\.trip.shareCode), ["a", "n1", "n2", "n3", "u"])
        // nothing of a ticket, and no notes, on a Lock Screen's side
        let text = String(data: try JSONEncoder().encode(out), encoding: .utf8)!
        XCTAssertFalse(text.contains("XK7P2Q") || text.contains("14A") || text.contains("סוד"))
        // and the widgets reach the same answer from what they were given
        for h in 0..<24 { XCTAssertEqual(ids(at(monday, h, 0, out)).ahead, ids(at(monday, h, 0, [rome])).ahead) }
        // the place they share is really there, apart from the app's own, and takes a change once
        XCTAssertTrue(Shared.isApart)
        let was = Handoff.read()
        defer { _ = was?.save() }
        _ = Handoff().save()
        XCTAssertTrue(Handoff(trips: out).save()); XCTAssertFalse(Handoff(trips: out).save())
        XCTAssertEqual(Handoff.read()?.trips, out)
        // a cover goes when its trip does
        Shared.write(Data("a".utf8), "cover-old"); Handoff(trips: out).sweep()
        XCTAssertFalse(Shared.names.contains("cover-old")); XCTAssertTrue(Shared.names.contains("trips"))
    }

    @MainActor func testATapOpensItsStop() {
        for d in [Door.today, .trip("731502"), .stop(code: "731502", day: 2, id: 5)] { XCTAssertEqual(Door(d.url), d) }
        XCTAssertNil(Door(URL(string: "tripmaker://auth?code=1")!))
        XCTAssertNil(Door(URL(string: "tripmaker://trip?trip=../x")!))
        XCTAssertNil(Door(URL(string: "https://stop?trip=731502")!))
        XCTAssertEqual(at(monday, 7, 0, [rome]).door, .stop(code: "a", day: 1, id: 2))
        XCTAssertEqual(at(monday.adding(3), 23, 30, [rome]).door, .stop(code: "a", day: 4, id: 7))
        XCTAssertEqual(at(monday.adding(-1), 9, 0, [rome]).door, .stop(code: "a", day: 1, id: 1))
        XCTAssertEqual(at(monday.adding(-5), 9, 0, [rome]).door, .trip("a"))
        XCTAssertEqual(at(monday, 9, 0, []).door, .today)

        let store = AppStore(demo: true)
        let d = Demo.trip(startingIn: -1)
        store.seed(nil, [d])
        store.tab = .account
        store.go(.stop(code: d.trip.shareCode, day: 2, id: 5)); XCTAssertEqual(store.tab, .today); XCTAssertNil(store.opened)
        store.go(.stop(code: d.trip.shareCode, day: 3, id: 8)); XCTAssertEqual(store.tab, .trips); XCTAssertEqual(store.opened, d.trip.shareCode)
        XCTAssertEqual(store.aim, .init(code: d.trip.shareCode, day: 3, id: 8))
    }
}
