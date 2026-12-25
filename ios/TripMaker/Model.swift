import Foundation

// What the site's API answers, read leniently: a field the app does not know, or one that
// is missing, never costs the traveller their trip.

struct TripSummary: Codable, Identifiable, Hashable {
    var id: Int
    var shareCode: String
    var title: String?
    var destination: String?
    var country: String?
    var emoji: String?
    var coverImage: String?
    var startDate: String?
    var days: Int?
    var isDraft: Bool?
    var isMine: Bool?
    var dayTitles: [String: String]?
    var dayNames: [String: DayName]?

    struct DayName: Codable, Hashable { var t: String? }

    enum CodingKeys: String, CodingKey {
        case id, title, destination, country, emoji, days
        case shareCode = "share_code", coverImage = "cover_image", startDate = "start_date"
        case isDraft = "is_draft", isMine = "is_mine", dayTitles = "day_titles", dayNames = "day_names"
    }

    var name: String { (title ?? "").isEmpty ? (destination ?? "טיול") : title! }
    var length: Int { max(days ?? 1, 1) }
    var start: Day? { startDate.flatMap(Day.init(iso:)) }
    var end: Day? { start.map { $0.adding(length - 1) } }

    /// 1 on the first day; nil without dates
    func dayNumber(on today: Day) -> Int? { start.map { $0.days(to: today) + 1 } }
    func isUnderWay(on today: Day) -> Bool { dayNumber(on: today).map { (1...length).contains($0) } ?? false }
    func isAhead(on today: Day) -> Bool { start.map { $0 > today } ?? false }
    func isBehind(on today: Day) -> Bool { end.map { $0 < today } ?? false }

    func dayName(_ n: Int) -> String? {
        if let typed = dayTitles?[String(n)], !typed.isEmpty { return typed }
        if let given = dayNames?[String(n)]?.t, !given.isEmpty { return given }
        return nil
    }
}

struct Stop: Codable, Identifiable, Hashable {
    var id: Int
    var dayNumber: Int
    var timeLabel: String?
    var title: String
    var note: String?
    var category: String?
    var area: String?
    var placeQuery: String?
    var lat: Double?
    var lon: Double?
    var transit: Transit?

    enum CodingKeys: String, CodingKey {
        case id, title, note, category, area, lat, lon, transit
        case dayNumber = "day_number", timeLabel = "time_label", placeQuery = "place_query"
    }

    /// minutes since midnight, for the stops that have an hour
    var minutes: Int? {
        guard let t = timeLabel?.split(separator: ":"), t.count >= 2, let h = Int(t[0]), let m = Int(t[1].prefix(2)) else { return nil }
        return h * 60 + m
    }
    var hour: String? { minutes.map { String(format: "%02d:%02d", $0 / 60, $0 % 60) } }
    var isTravel: Bool { category == "נסיעה" || transit != nil }
}

struct Transit: Codable, Hashable {
    var mode: String?
    var from: String?
    var to: String?
    var arr: String?
    var carrier: String?
    var number: String?
    var booking: String?
    var seat: String?
    var tickets: [TicketRef]?
}
struct TicketRef: Codable, Hashable { var name: String; var file: Int? }

struct Hotel: Codable, Identifiable, Hashable {
    var id: Int
    var name: String
    var nightStart: Int?
    var nightEnd: Int?
    enum CodingKeys: String, CodingKey { case id, name; case nightStart = "night_start", nightEnd = "night_end" }
}

struct Moment: Codable, Identifiable, Hashable {
    var id: Int
    var title: String
    var startsAt: String
    var leadMinutes: Int?
    var status: String?
    enum CodingKeys: String, CodingKey { case id, title, status; case startsAt = "starts_at", leadMinutes = "lead_minutes" }

    var date: Date? {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = f.date(from: startsAt) { return d }
        f.formatOptions = [.withInternetDateTime]
        return f.date(from: startsAt)
    }
}

struct TripDetail: Codable, Hashable {
    var trip: TripSummary
    var items: [Stop]
    var hotels: [Hotel]?
    var moments: [Moment]?
    var canEdit: Bool?

    func stops(day: Int) -> [Stop] {
        // the server's own order inside an hour is kept; stops with no hour go last
        items.enumerated().filter { $0.element.dayNumber == day }
            .sorted { ($0.element.minutes ?? 9999, $0.offset) < ($1.element.minutes ?? 9999, $1.offset) }
            .map(\.element)
    }
    /// the stop under way at this minute of the day: the last one that began, until the next one
    /// begins. A stop has no closing hour, so it is held for two hours, or a journey until it arrives.
    static func underWay(_ stops: [Stop], at minute: Int) -> Stop? {
        guard let s = stops.last(where: { ($0.minutes ?? .max) <= minute }), let from = s.minutes else { return nil }
        var until = from + 120
        if let arr = s.transit?.arr, let m = Stop(id: 0, dayNumber: 0, timeLabel: arr, title: "").minutes { until = m > from ? m : m + 1440 }
        return minute < until ? s : nil
    }
    /// the first day with nothing in it
    var firstEmptyDay: Int? {
        let full = Set(items.map(\.dayNumber))
        return (1...trip.length).first { !full.contains($0) }
    }
    func hotel(night: Int) -> Hotel? {
        (hotels ?? []).first { ($0.nightStart ?? 0) <= night && night <= ($0.nightEnd ?? $0.nightStart ?? 0) }
    }
    var tickets: [TicketRef] {
        var seen = Set<Int>()
        return items.flatMap { $0.transit?.tickets ?? [] }.filter { $0.file.map { seen.insert($0).inserted } ?? false }
    }
}

struct Person: Codable, Hashable {
    var id: Int
    var name: String
    var email: String?
    var isGuest: Bool?
    var hasPassword: Bool?
    var aiOk: Bool?
    enum CodingKeys: String, CodingKey { case id, name, email; case isGuest = "is_guest", hasPassword = "has_password", aiOk = "ai_ok" }
    var guest: Bool { isGuest ?? false }
}

/// A calendar day with no hour and no time zone: what a trip's dates are. Read as an
/// instant, "10 במרץ" was still the 9th anywhere west of London.
struct Day: Hashable, Comparable, Codable {
    var y: Int, m: Int, d: Int

    init(y: Int, m: Int, d: Int) { self.y = y; self.m = m; self.d = d }
    init?(iso: String) {
        let p = iso.prefix(10).split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        self.init(y: p[0], m: p[1], d: p[2])
    }
    init(_ date: Date, in calendar: Calendar = .current) {
        let c = Calendar.gregorian(calendar.timeZone).dateComponents([.year, .month, .day], from: date)
        self.init(y: c.year!, m: c.month!, d: c.day!)
    }
    static var today: Day { Day(.now) }

    private var noonUTC: Date { Calendar.gregorian(.gmt).date(from: DateComponents(year: y, month: m, day: d, hour: 12))! }
    func adding(_ n: Int) -> Day { Day(noonUTC.addingTimeInterval(Double(n) * 86400), in: Calendar.gregorian(.gmt)) }
    func days(to other: Day) -> Int { Int((other.noonUTC.timeIntervalSince(noonUTC) / 86400).rounded()) }
    static func < (a: Day, b: Day) -> Bool { (a.y, a.m, a.d) < (b.y, b.m, b.d) }

    var iso: String { String(format: "%04d-%02d-%02d", y, m, d) }
    func text(_ template: String) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "he_IL"); f.timeZone = .gmt
        f.setLocalizedDateFormatFromTemplate(template)
        return f.string(from: noonUTC)
    }
    var components: DateComponents { DateComponents(year: y, month: m, day: d) }
}

extension Calendar {
    static func gregorian(_ tz: TimeZone) -> Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = tz; return c }
}

enum Say {
    static func days(_ n: Int) -> String { n == 1 ? "יום אחד" : n == 2 ? "יומיים" : "\(n) ימים" }
    static func ahead(_ n: Int) -> String { n == 0 ? "היום" : n == 1 ? "מחר" : n == 2 ? "בעוד יומיים" : "בעוד \(n) ימים" }
}
