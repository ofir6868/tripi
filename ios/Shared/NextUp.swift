import Foundation

/// What a traveller wants to know at a glance at one minute: the stop under way and the one after
/// it; before the trip, how long is left. Worked out from the trips on the phone alone.
struct NextUp: Hashable {
    enum State: Hashable {
        case none                                              // no trip on this phone
        case undated                                           // a trip with a route and no dates
        case waiting(days: Int, first: Stop?)                  // before it: the first stop is shown on its eve
        case underWay(day: Int, now: Stop?, ahead: [Ahead])    // during it: at most two stops ahead
    }
    struct Ahead: Hashable {
        var stop: Stop
        var away: Int  // days from today
        var date: Day
        /// "מחר", "יום רביעי"; nothing for today
        var when: String? { away == 0 ? nil : away == 1 ? "מחר" : date.text("EEEE") }
    }
    var trip: TripSummary?
    var state: State

    /// a stop with no hour is still ahead until the evening; after that, tomorrow is
    static let evening = 20 * 60

    static func at(_ day: Day, minute: Int, _ shelf: Shelf) -> NextUp {
        if let t = shelf.current(on: day), let n = t.dayNumber(on: day) {
            let d = shelf.details[t.shareCode] ?? TripDetail(trip: t, items: [])
            let clock = (n - 1) * 1440 + minute
            let begun = d.timed.last { $0.from <= clock }
            var ahead: [Ahead] = []
            for m in n...t.length where ahead.count < 2 {
                for s in d.stops(day: m) where ahead.count < 2 {
                    if m == n { guard s.minutes.map({ $0 > minute }) ?? (minute < evening) else { continue } }
                    ahead.append(Ahead(stop: s, away: m - n, date: day.adding(m - n)))
                }
            }
            return NextUp(trip: t, state: .underWay(day: n, now: begun.flatMap { clock < $0.until ? $0.stop : nil }, ahead: ahead))
        }
        if let t = shelf.next(after: day), let start = t.start {
            return NextUp(trip: t, state: .waiting(days: day.days(to: start), first: shelf.details[t.shareCode]?.stops(day: 1).first))
        }
        if let t = shelf.undated { return NextUp(trip: t, state: .undated) }
        return NextUp(trip: nil, state: .none)
    }

    /// what stands at each moment from now on, a new entry only when something changes. The
    /// clock is the phone's own: a trip's hours are those of the place it is in.
    static func timeline(_ shelf: Shelf, from now: Date, days: Int = 3, limit: Int = 40, calendar: Calendar = .current) -> [(date: Date, up: NextUp)] {
        let cal = Calendar.gregorian(calendar.timeZone), today = Day(now, in: cal)
        func date(_ d: Day, _ minute: Int) -> Date? {
            var c = d.components; c.hour = minute / 60; c.minute = minute % 60
            return cal.date(from: c)
        }
        var turns = Set<Date>()
        for i in 0...days {
            let d = today.adding(i)
            if let m = date(d, 0) { turns.insert(m) }
            guard let t = shelf.current(on: d), let n = t.dayNumber(on: d), let trip = shelf.details[t.shareCode] else { continue }
            var minutes = trip.timed.flatMap { [$0.from, $0.until] }.map { $0 - (n - 1) * 1440 }.filter { (0..<1440).contains($0) }
            if trip.stops(day: n).contains(where: { $0.minutes == nil }) { minutes.append(evening) }
            for m in minutes { if let at = date(d, m) { turns.insert(at) } }
        }
        var out: [(date: Date, up: NextUp)] = []
        for at in [now] + turns.filter({ $0 > now }).sorted() {
            let c = cal.dateComponents([.hour, .minute], from: at)
            let up = NextUp.at(Day(at, in: cal), minute: (c.hour ?? 0) * 60 + (c.minute ?? 0), shelf)
            if up != out.last?.up { out.append((at, up)) }
            if out.count == limit { break }
        }
        return out
    }

    /// when to ask again. Everything ahead is already in the timeline; asking is for the phone
    /// that landed in another time zone, whose entries were worked out by the clock at home.
    static func again(_ line: [(date: Date, up: NextUp)], from now: Date) -> Date {
        let hour = now.addingTimeInterval(3600)
        switch line.first?.up.state {
        case .underWay: return hour
        case .waiting(let days, _) where days <= 1: return hour
        default: return line.dropFirst().last?.date ?? now.addingTimeInterval(86400)
        }
    }

    /// where a tap goes
    var door: Door {
        guard let t = trip else { return .today }
        switch state {
        case .underWay(_, let now, let ahead):
            if let a = ahead.first { return .stop(code: t.shareCode, day: a.stop.dayNumber, id: a.stop.id) }
            if let now { return .stop(code: t.shareCode, day: now.dayNumber, id: now.id) }
            return .trip(t.shareCode)
        case .waiting(1, let first?): return .stop(code: t.shareCode, day: first.dayNumber, id: first.id)
        default: return .trip(t.shareCode)
        }
    }
}

extension TripDetail {
    /// every stop with an hour, in minutes since the trip's first midnight. A stop has no closing
    /// hour, so it is held for two hours, or a journey until it arrives.
    var timed: [(stop: Stop, from: Int, until: Int)] {
        items.enumerated().compactMap { i, s in s.minutes.map { (i, s, (s.dayNumber - 1) * 1440 + $0) } }
            .sorted { ($0.2, $0.0) < ($1.2, $1.0) }
            .map { _, s, from in
                var until = from + 120
                if let m = s.arrives { until = from + (m - s.minutes! + 1440 - 1) % 1440 + 1 }
                return (s, from, until)
            }
    }
}
extension Stop {
    /// the minute of the day a journey ends
    var arrives: Int? { transit?.arr.flatMap { Stop(id: 0, dayNumber: 0, timeLabel: $0, title: "").minutes } }
}

/// The app's own addresses, for a tap on a widget: tripmaker://stop?trip=731502&day=2&id=5
enum Door: Hashable {
    case today
    case trip(String)
    case stop(code: String, day: Int, id: Int)

    var url: URL {
        var c = URLComponents(); c.scheme = "tripmaker"
        switch self {
        case .today: c.host = "today"
        case .trip(let code): c.host = "trip"; c.queryItems = [.init(name: "trip", value: code)]
        case .stop(let code, let day, let id): c.host = "stop"; c.queryItems = [.init(name: "trip", value: code), .init(name: "day", value: "\(day)"), .init(name: "id", value: "\(id)")]
        }
        return c.url!
    }
    init?(_ url: URL) {
        guard url.scheme == "tripmaker", let c = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return nil }
        func q(_ name: String) -> String? { c.queryItems?.first { $0.name == name }?.value }
        let code = q("trip").flatMap { $0.range(of: "^[A-Za-z0-9]{1,16}$", options: .regularExpression) != nil ? $0 : nil }
        switch c.host {
        case "today": self = .today
        case "trip": guard let code else { return nil }; self = .trip(code)
        case "stop":
            guard let code else { return nil }
            guard let day = q("day").flatMap(Int.init), let id = q("id").flatMap(Int.init) else { self = .trip(code); return }
            self = .stop(code: code, day: day, id: id)
        default: return nil
        }
    }
}
