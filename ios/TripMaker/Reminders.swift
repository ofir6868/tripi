import Foundation
import UserNotifications

/// The phone reminds by itself, from the trips it holds: no server and no signal needed.
struct Reminder: Equatable {
    var id: String
    var title: String
    var body: String
    var when: DateComponents
    var code: String
}

enum Reminders {
    static let limit = 60 // iOS keeps 64 waiting per app
    static let key = "reminders_on"
    static var isOn: Bool { UserDefaults.standard.bool(forKey: key) }

    /// What should ring from now on, soonest first: the evening before, each morning of the
    /// trip, and whatever the travellers asked to be reminded of.
    static func plan(_ trips: [TripDetail], now: Date, calendar: Calendar = .current) -> [Reminder] {
        var out: [(Date, Reminder)] = []
        func add(_ id: String, _ code: String, _ title: String, _ body: String, _ when: DateComponents) {
            guard let at = Calendar.gregorian(calendar.timeZone).date(from: when), at > now else { return }
            out.append((at, Reminder(id: id, title: title, body: body, when: when, code: code)))
        }
        for d in trips {
            let t = d.trip, code = t.shareCode
            if let start = t.start, !((t.isDraft ?? false) && d.items.isEmpty) {
                var eve = start.adding(-1).components; eve.hour = 18; eve.minute = 0
                let first = d.stops(day: 1).first
                add("eve-\(code)", code, "מחר יוצאים: \(t.name)", first.map { line($0) } ?? "הכול מוכן בטלפון, גם בלי קליטה", eve)
                for n in 1...t.length {
                    let stops = d.stops(day: n)
                    guard let s = stops.first else { continue }
                    var at = start.adding(n - 1).components; at.hour = 7; at.minute = 30
                    let more = stops.count > 1 ? " ועוד \(stops.count - 1)" : ""
                    add("day-\(code)-\(n)", code, "יום \(n) · \(t.dayName(n) ?? t.name)", line(s) + more, at)
                }
            }
            for m in d.moments ?? [] where m.status == nil || m.status == "active" {
                guard let starts = m.date else { continue }
                let ring = starts.addingTimeInterval(-Double(m.leadMinutes ?? 60) * 60)
                let c = Calendar.gregorian(calendar.timeZone).dateComponents([.year, .month, .day, .hour, .minute], from: ring)
                let f = DateFormatter(); f.dateFormat = "HH:mm"; f.timeZone = calendar.timeZone
                add("moment-\(m.id)", code, m.title, "בשעה \(f.string(from: starts)) · \(t.name)", c)
            }
        }
        return out.sorted { $0.0 < $1.0 }.prefix(limit).map(\.1)
    }
    private static func line(_ s: Stop) -> String { [s.hour, s.title].compactMap { $0 }.joined(separator: " ") }

    static func turnOn(_ trips: [TripDetail]) async -> Bool {
        let ok = (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false
        UserDefaults.standard.set(ok, forKey: key)
        if ok { await schedule(trips) }
        return ok
    }
    static func turnOff() {
        UserDefaults.standard.set(false, forKey: key)
        UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
    }
    static func schedule(_ trips: [TripDetail]) async {
        guard isOn else { return }
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()
        for r in plan(trips, now: .now) {
            let c = UNMutableNotificationContent()
            c.title = r.title; c.body = r.body; c.sound = .default
            c.threadIdentifier = r.code; c.userInfo = ["code": r.code]
            try? await center.add(UNNotificationRequest(identifier: r.id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: r.when, repeats: false)))
        }
    }
}
