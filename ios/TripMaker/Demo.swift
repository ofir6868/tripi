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
        case "trip", "edit", "stop", "add", "dates", "building": s.tab = .trips; s.opened = "731502"
        case "account", "signin", "delete", "code", "support": s.tab = .account
        case "new", "newfull", "consent", "chat", "late": s.tab = .new
        case "day1", "day2", "day3", "day4", "map": s.tab = .trips; s.opened = undated
        case "undated": s.tab = .trips
        case "tour1", "tour2", "tour3", "tour4", "tour5": s.touring = true
        case "faces": Task { await Gallery.save(s) }
        default: s.tab = .today
        }
    }

    /// a trip with no dates yet, opened from the planner: close stops, a day with one, a day
    /// with one that is on the wrong side of the sea, and a day of long texts
    static let undated = "000000"
    static var day: Int { screen.hasPrefix("day") ? Int(screen.dropFirst(3)) ?? 1 : 1 }
    static var cologne: TripDetail {
        func stop(_ id: Int, _ day: Int, _ time: String?, _ title: String, _ note: String?, _ cat: String, _ lat: Double?, _ lon: Double?, _ way: Transit? = nil) -> Stop {
            Stop(id: id, dayNumber: day, timeLabel: time, title: title, note: note, category: cat, area: nil, placeQuery: nil, lat: lat, lon: lon, transit: way)
        }
        return TripDetail(trip: TripSummary(id: 9, shareCode: undated, title: "סוף שבוע ארוך בקלן עם ההורים, הילדים והחברים מהצבא", destination: "קלן", country: "גרמניה", emoji: "🍺", coverImage: nil, startDate: nil, days: 4, isDraft: false, isMine: true,
                                            dayTitles: ["1": "קתדרלת קלן", "4": "שוק חג המולד, הגשר הישן וארוחת ערב מאוחרת בעיר העתיקה"]), items: [
            stop(1, 1, "09:00", "הקתדרלה", "להגיע מוקדם", "היסטוריה", 50.9413, 6.9583),
            stop(2, 1, "11:00", "מוזיאון לודוויג", nil, "אמנות", 50.9408, 6.9600),
            stop(3, 1, "14:00", "העיר העתיקה", nil, "עיר", 50.9372, 6.9625),
            stop(4, 1, "18:00", "ארוחת ערב", nil, "אוכל", nil, nil),
            stop(5, 2, "10:00", "גן החיות של קלן", nil, "טבע", 50.9583, 6.9733),
            stop(6, 3, "09:30", "מוזיאון השוקולד", nil, "תרבות", 50.9322, 6.9642),
            stop(7, 3, "12:00", "טיילת הריין", nil, "נוף", 50.9292, 6.9646),
            stop(8, 3, "15:00", "כיכר נוימרקט", nil, "קניות", 50.9360, 6.9477),
            stop(9, 3, nil, "תחנה עם מיקום שגוי", nil, "עיר", 40.7128, -74.0060),
            stop(10, 4, "10:30", "Römisch-Germanisches Museum והכיכר שמאחוריו, כולל הפסיפס של דיוניסוס", "הכניסה מהצד של תחנת הרכבת. כדאי לקנות כרטיס משולב עם הקתדרלה, כי בסופי שבוע התור ארוך במיוחד והמוזיאון נסגר מוקדם. עגלות נכנסות רק מהכניסה הצדדית, ואת התיקים הגדולים משאירים במלתחה בקומת הקרקע ליד החנות.", "תרבות", 50.9407, 6.9589),
            stop(11, 4, "17:45", "רכבת לדיסלדורף", nil, "נסיעה", nil, nil, Transit(mode: "train", from: "Köln Hauptbahnhof", to: "Düsseldorf Flughafen", arr: "18:32", carrier: "Deutsche Bahn", number: "RE 10123", booking: "XK7P2Q",
                 tickets: [TicketRef(name: "כרטיס של אבא.pdf", file: 1), TicketRef(name: "כרטיס של אמא.pdf", file: 2), TicketRef(name: "כרטיס של הילדים.pdf", file: 3)])),
        ])
    }

    /// the hours and the trips the widgets are looked at with: `-widget now` and the rest
    static let moments = ["now", "flight", "gap", "last", "night", "eve", "before", "final", "free", "long", "bare", "undated", "none"]
    static var moment: String? { UserDefaults.standard.string(forKey: "widget") }

    @MainActor static func trip(startingIn days: Int) -> TripDetail { rome(Day.today.adding(days)) }
    @MainActor static func handoff(for moment: String) -> Handoff {
        func at(_ d: TripDetail, _ h: Int, _ m: Int = 0) -> Handoff { Handoff(trips: Shelf([d]).forWidgets(on: .today), pretend: h * 60 + m) }
        switch moment {
        case "flight": return at(trip(startingIn: 0), 7)
        case "gap": return at(trip(startingIn: -1), 11, 30)
        case "last": return at(trip(startingIn: -1), 20)
        case "night": return at(trip(startingIn: -1), 22, 30)
        case "eve": return at(trip(startingIn: 1), 18)
        case "before": return at(trip(startingIn: 12), 10)
        case "final": return at(trip(startingIn: -3), 16)
        case "free": var d = trip(startingIn: -1); d.items.removeAll { [2, 3].contains($0.dayNumber) }; return at(d, 10)
        case "long": var d = cologne; d.trip.startDate = iso(Day.today.adding(-3)); return at(d, 11)
        case "bare": var d = trip(startingIn: -1); d.items = d.items.map { var s = $0; s.timeLabel = nil; return s }; return at(d, 10)
        case "undated": return at(cologne, 10)
        case "none": return Handoff(trips: [], pretend: 600)
        default: return at(trip(startingIn: -1), 10)
        }
    }

    @MainActor static func fill(_ s: AppStore) {
        if screen == "building" {
            var d = cologne; d.items = []; d.trip.isDraft = true; d.canEdit = true
            d.trip.shareCode = "731502"; d.trip.title = "טיול לקלן"
            s.seed(Person(id: 1, name: "נועה", email: nil, isGuest: true, hasPassword: false, aiOk: true), [d]); s.pretendBuilding("731502")
            return
        }
        if ["late", "map", "day1", "day2", "day3", "day4", "undated", "undatedToday"].contains(screen) {
            s.seed(Person(id: 1, name: "נועה", email: nil, isGuest: true, hasPassword: false, aiOk: true), [cologne], loaded: screen != "late")
            return
        }
        let ahead = screen == "waiting"
        func other(_ id: Int, _ code: String, _ title: String, _ cover: String, _ from: Day, _ days: Int, _ emoji: String) -> TripDetail {
            TripDetail(trip: TripSummary(id: id, shareCode: code, title: title, destination: title, country: nil, emoji: emoji, coverImage: cover, startDate: iso(from), days: days, isDraft: false, isMine: true), items: [])
        }
        var all = [rome(Day.today.adding(ahead ? 12 : -1))]
        if !ahead {
            all.append(other(2, "2", "סופ\"ש בלונדון", "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80", Day.today.adding(38), 4, "🎡"))
            all.append(other(3, "3", "פריז", "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80", Day.today.adding(-120), 5, "🥐"))
        }
        s.seed(Person(id: 1, name: "נועה", email: nil, isGuest: false, hasPassword: true, aiOk: true), all)
    }
    private static func rome(_ start: Day) -> TripDetail {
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
        return TripDetail(trip: rome, items: items, hotels: [Hotel(id: 1, name: "מלון ליד הפנתאון", nightStart: 1, nightEnd: 3)], moments: [], canEdit: true)
    }
    private static func iso(_ d: Day) -> String { String(format: "%04d-%02d-%02dT00:00:00.000Z", d.y, d.m, d.d) }
}
#endif
