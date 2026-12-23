#if DEBUG
import Foundation

/// A trip to show in screenshots and tests, in debug builds only: `-demo`, and `-screen`
/// for where to open. The dates move with the clock, so that today is always its second day.
enum Demo {
    static var wanted: Bool { ProcessInfo.processInfo.arguments.contains("-demo") }

    static var screen: String { UserDefaults.standard.string(forKey: "screen") ?? "today" }

    @MainActor static func open(_ s: AppStore) {
        guard wanted else { return }
        switch screen {
        case "trips": s.tab = .trips
        case "trip", "edit": s.tab = .trips; s.opened = "731502"
        case "account", "signin", "delete", "code": s.tab = .account
        case "new": s.tab = .new
        default: s.tab = .today
        }
    }

    @MainActor static func fill(_ s: AppStore) {
        let ahead = screen == "waiting"
        let start = Day.today.adding(ahead ? 12 : -1)
        func stop(_ id: Int, _ day: Int, _ time: String, _ title: String, _ note: String?, _ cat: String, _ lat: Double?, _ lon: Double?, _ way: Transit? = nil) -> Stop {
            Stop(id: id, dayNumber: day, timeLabel: time, title: title, note: note, category: cat, area: nil, placeQuery: nil, lat: lat, lon: lon, transit: way)
        }
        let rome = TripSummary(id: 1, shareCode: "731502", title: "רומא בארבעה ימים", destination: "רומא", country: "איטליה", emoji: "🍕",
                               coverImage: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=80",
                               startDate: iso(start), days: 4, isDraft: false, isMine: true,
                               dayTitles: ["1": "רומא העתיקה", "2": "הוותיקן וטרסטוורה", "3": "כיכרות ומזרקות", "4": "וילה בורגזה"], dayNames: nil)
        let items = [
            stop(1, 1, "06:10", "טיסה לרומא", nil, "נסיעה", nil, nil, Transit(mode: "flight", from: "תל אביב", to: "רומא", arr: "09:05", seat: "14A")),
            stop(2, 1, "13:00", "הקולוסיאום", "להזמין כרטיסים מראש באתר הרשמי", "היסטוריה", 41.8902, 12.4922),
            stop(3, 1, "15:30", "הפורום הרומאי", "כלול באותו כרטיס של הקולוסיאום", "היסטוריה", 41.8925, 12.4853),
            stop(4, 2, "09:00", "מוזיאוני הוותיקן", "הכניסה בזמן שהוזמן, להגיע רבע שעה לפני", "אמנות", 41.9065, 12.4536),
            stop(5, 2, "12:30", "בזיליקת פטרוס הקדוש", "כתפיים וברכיים מכוסות", "תרבות", 41.9022, 12.4539),
            stop(6, 2, "15:00", "טירת סנט אנג'לו", "הנוף מהגג שווה את המדרגות", "נוף", 41.9031, 12.4663),
            stop(7, 2, "19:30", "ארוחת ערב בטרסטוורה", "קאצ'ו אה פפה ברחובות הקטנים", "אוכל", 41.8897, 12.4694),
            stop(8, 3, "09:30", "הפנתאון", nil, "היסטוריה", 41.8986, 12.4769),
            stop(9, 3, "11:00", "פיאצה נבונה", nil, "עיר", 41.8992, 12.4731),
            stop(10, 3, "17:00", "מזרקת טרווי", "לפני השקיעה", "עיר", 41.9009, 12.4833),
            stop(11, 4, "10:00", "גלריה בורגזה", "כניסה לפי שעה, רק בהזמנה", "אמנות", 41.9142, 12.4923),
            stop(12, 4, "12:30", "גני וילה בורגזה", nil, "טבע", 41.9128, 12.4852),
        ]
        func other(_ id: Int, _ code: String, _ title: String, _ cover: String, _ from: Day, _ days: Int, _ emoji: String) -> TripDetail {
            TripDetail(trip: TripSummary(id: id, shareCode: code, title: title, destination: title, country: nil, emoji: emoji, coverImage: cover, startDate: iso(from), days: days, isDraft: false, isMine: true), items: [])
        }
        var all = [TripDetail(trip: rome, items: items, hotels: [Hotel(id: 1, name: "מלון ליד הפנתאון", nightStart: 1, nightEnd: 3)], moments: [], canEdit: true)]
        if !ahead {
            all.append(other(2, "2", "סופ\"ש בלונדון", "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80", Day.today.adding(38), 4, "🎡"))
            all.append(other(3, "3", "פריז", "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80", Day.today.adding(-120), 5, "🥐"))
        }
        s.seed(Person(id: 1, name: "נועה", email: nil, isGuest: false, hasPassword: true, aiOk: true), all)
    }
    private static func iso(_ d: Day) -> String { String(format: "%04d-%02d-%02dT00:00:00.000Z", d.y, d.m, d.d) }
}
#endif
