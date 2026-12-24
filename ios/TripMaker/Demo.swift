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
        case "trips", "vtripsa", "vtripsb", "vtripsc": s.tab = .trips
        case let c where c.hasPrefix("open"): s.tab = .trips; s.opened = "7t-" + c.dropFirst(4)
        case "romemap", "widemap", "trip", "edit", "stop", "add", "dates", "building": s.tab = .trips; s.opened = "731502"
        case "account", "signin", "delete", "code", "support": s.tab = .account
        case "new", "newfull", "consent", "chat", "late": s.tab = .new
        case "day1", "day2", "day3", "day4", "map": s.tab = .trips; s.opened = undated
        case "undated": s.tab = .trips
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
        if screen.hasPrefix("open") || screen.hasPrefix("soon") || screen.hasPrefix("vtrips") {
            let all = vivid
            let one = String(screen.dropFirst(4))
            s.seed(Person(id: 1, name: "נועה", email: nil, isGuest: false, hasPassword: true, aiOk: true), screen.hasPrefix("vtrips") ? Array(screen == "vtripsa" ? all.prefix(4) : screen == "vtripsb" ? all[3...6] : all.suffix(2)) : all.filter { $0.trip.shareCode == "7t-" + one })
            return
        }
        let ahead = screen == "waiting"
        let start = Day.today.adding(ahead ? 12 : -1)
        func stop(_ id: Int, _ day: Int, _ time: String, _ title: String, _ note: String?, _ cat: String, _ lat: Double?, _ lon: Double?, _ way: Transit? = nil) -> Stop {
            Stop(id: id, dayNumber: day, timeLabel: time, title: title, note: note, category: cat, area: nil, placeQuery: nil, lat: lat, lon: lon, transit: way)
        }
        let rome = TripSummary(id: 1, shareCode: "731502", title: "רומא בארבעה ימים", destination: "רומא", country: "איטליה", emoji: "🍕",
                               coverImage: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=80",
                               startDate: iso(start), days: 4, isDraft: false, isMine: true,
                               dayTitles: ["1": "רומא העתיקה", "2": screen == "widemap" ? "רומא הקלאסית" : "הוותיקן וטרסטוורה", "3": "כיכרות ומזרקות", "4": "וילה בורגזה"], dayNames: nil)
        let items = [
            stop(1, 1, "06:10", "טיסה לרומא", nil, "נסיעה", nil, nil, Transit(mode: "flight", from: "תל אביב", to: "רומא", arr: "09:05", seat: "14A", tickets: [TicketRef(name: "כרטיס עלייה למטוס.pdf", file: 1)])),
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
        let across = [
            stop(4, 2, "09:00", "הקולוסיאום", "להזמין כרטיסים מראש באתר הרשמי", "היסטוריה", 41.8902, 12.4922),
            stop(5, 2, "11:30", "הפנתאון", nil, "היסטוריה", 41.8986, 12.4769),
            stop(6, 2, "13:30", "טירת סנט אנג'לו", "הנוף מהגג שווה את המדרגות", "נוף", 41.9031, 12.4663),
            stop(7, 2, "15:30", "בזיליקת פטרוס הקדוש", "כתפיים וברכיים מכוסות", "תרבות", 41.9022, 12.4539),
        ]
        func other(_ id: Int, _ code: String, _ title: String, _ cover: String, _ from: Day, _ days: Int, _ emoji: String) -> TripDetail {
            TripDetail(trip: TripSummary(id: id, shareCode: code, title: title, destination: title, country: nil, emoji: emoji, coverImage: cover, startDate: iso(from), days: days, isDraft: false, isMine: true), items: [])
        }
        var all = [TripDetail(trip: rome, items: screen == "widemap" ? items.filter { $0.dayNumber != 2 } + across : items, hotels: [Hotel(id: 1, name: "מלון ליד הפנתאון", nightStart: 1, nightEnd: 3)], moments: [], canEdit: true)]
        if !ahead {
            all.append(other(2, "2", "סופ\"ש בלונדון", "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80", Day.today.adding(38), 4, "🎡"))
            all.append(other(3, "3", "פריז", "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80", Day.today.adding(-120), 5, "🥐"))
        }
        s.seed(Person(id: 1, name: "נועה", email: nil, isGuest: false, hasPassword: true, aiOk: true), all)
    }
    /// colourful places, for the store pictures: `open` opens the trip, `soon` counts down to it
    static var vivid: [TripDetail] {
        func stop(_ id: Int, _ day: Int, _ time: String, _ title: String, _ cat: String, _ lat: Double, _ lon: Double) -> Stop {
            Stop(id: id, dayNumber: day, timeLabel: time, title: title, note: nil, category: cat, area: nil, placeQuery: nil, lat: lat, lon: lon, transit: nil)
        }
        func trip(_ id: Int, _ code: String, _ title: String, _ dest: String, _ country: String, _ photo: String, _ ahead: Int, _ days: Int, _ names: [String: String], _ items: [Stop]) -> TripDetail {
            TripDetail(trip: TripSummary(id: id, shareCode: "7t-" + code, title: title, destination: dest, country: country, emoji: "✈️", coverImage: "https://images.unsplash.com/" + photo + "?auto=format&fit=crop&w=1200&q=80",
                                         startDate: iso(Day.today.adding(ahead)), days: days, isDraft: false, isMine: true, dayTitles: names, dayNames: nil), items: items, hotels: [], moments: [], canEdit: true)
        }
        return [
            trip(23, "lisbon", "ליסבון", "ליסבון", "פורטוגל", "photo-1585208798174-6cedd86e019a", 12, 5, ["1": "אלפמה והטראם"], [stop(230, 1, "09:30", "טירת סאו ז'ורז'", "היסטוריה", 38.7139, -9.1335), stop(231, 1, "11:30", "סמטאות אלפמה", "עיר", 38.7119, -9.13), stop(232, 1, "13:30", "שוק טיים אאוט", "אוכל", 38.7067, -9.1459), stop(233, 1, "16:00", "מגדל בלם", "היסטוריה", 38.6916, -9.216), stop(234, 1, "18:00", "שקיעה במירדואורו", "נוף", 38.7196, -9.1327)]),
            trip(21, "thai", "תאילנד", "תאילנד", "תאילנד", "photo-1552465011-b4e21bf6e79a", 48, 10, ["1": "חופים ושקיעה"], [stop(210, 1, "09:00", "חוף ריילי", "ים", 8.0119, 98.8378), stop(211, 1, "12:30", "חוף פרה נאנג", "ים", 8.0053, 98.8372), stop(212, 1, "17:30", "שקיעה באו נאנג", "נוף", 8.0323, 98.8226)]),
            trip(22, "sant", "סנטוריני", "סנטוריני", "יוון", "photo-1613395877344-13d4a8e0d49e", 140, 5, ["1": "אויה"], [stop(220, 1, "10:00", "אויה", "עיר", 36.4618, 25.3753), stop(221, 1, "13:00", "מפרץ אמודי", "אוכל", 36.4603, 25.3711), stop(222, 1, "16:00", "החוף האדום", "ים", 36.3486, 25.3945), stop(223, 1, "19:30", "שקיעה במבצר", "נוף", 36.4601, 25.3728)]),
            trip(25, "dubro", "דוברובניק", "דוברובניק", "קרואטיה", "photo-1555990793-da11153b2473", 150, 5, ["1": "העיר העתיקה"], [stop(250, 1, "10:00", "חומות העיר", "נוף", 42.6407, 18.1077)]),
            trip(26, "venice", "ונציה", "ונציה", "איטליה", "photo-1514890547357-a9ee288728e0", 160, 3, ["1": "התעלה הגדולה"], [stop(260, 1, "10:00", "גשר ריאלטו", "עיר", 45.438, 12.3359)]),
            trip(27, "barca", "ברצלונה", "ברצלונה", "ספרד", "photo-1583422409516-2895a77efded", 180, 4, ["1": "גאודי"], [stop(270, 1, "10:00", "סגרדה פמיליה", "תרבות", 41.4036, 2.1744)]),
            trip(24, "ams", "אמסטרדם", "אמסטרדם", "הולנד", "photo-1534351590666-13e3e96b5017", 200, 4, ["1": "תעלות"], [stop(240, 1, "10:00", "התעלות", "עיר", 52.3702, 4.8952)]),
            trip(28, "ny", "ניו יורק", "ניו יורק", "ארצות הברית", "photo-1496442226666-8d4d0e62e6e9", 280, 7, ["1": "מנהטן"], [stop(280, 1, "10:00", "סנטרל פארק", "טבע", 40.7812, -73.9665)]),
        ]
    }
    static var romeItems: [[String: Any]] {
        func s(_ d: Int, _ t: String, _ title: String, _ note: String, _ cat: String, _ lat: Double, _ lon: Double) -> [String: Any] {
            ["day_number": d, "time_label": t, "title": title, "note": note, "category": cat, "lat": lat, "lon": lon]
        }
        return [
            s(1, "13:00", "הקולוסיאום", "להזמין כרטיסים מראש באתר הרשמי", "היסטוריה", 41.8902, 12.4922),
            s(1, "15:30", "הפורום הרומאי", "כלול באותו כרטיס של הקולוסיאום", "היסטוריה", 41.8925, 12.4853),
            s(2, "09:00", "מוזיאוני הוותיקן", "הכניסה בזמן שהוזמן, להגיע רבע שעה לפני", "אמנות", 41.9065, 12.4536),
            s(2, "12:30", "בזיליקת פטרוס הקדוש", "כתפיים וברכיים מכוסות", "תרבות", 41.9022, 12.4539),
            s(2, "15:00", "טירת סנט אנג'לו", "הנוף מהגג שווה את המדרגות", "נוף", 41.9031, 12.4663),
            s(3, "09:30", "הפנתאון", "", "היסטוריה", 41.8986, 12.4769),
            s(3, "11:00", "פיאצה נבונה", "", "עיר", 41.8992, 12.4731),
            s(3, "17:00", "מזרקת טרווי", "לפני השקיעה", "עיר", 41.9009, 12.4833),
            s(4, "10:00", "גלריה בורגזה", "כניסה לפי שעה, רק בהזמנה", "אמנות", 41.9142, 12.4923),
            s(4, "12:30", "גני וילה בורגזה", "", "טבע", 41.9128, 12.4852),
        ]
    }
    private static func iso(_ d: Day) -> String { String(format: "%04d-%02d-%02dT00:00:00.000Z", d.y, d.m, d.d) }
}

/// The site's own pages as the app shows them, for the store: `-shoot make` makes a guest
/// and a trip, `-shoot recs|chat|hotels|route` opens them, `-shoot bye` deletes both.
@MainActor enum Shoot {
    static var step: String? { UserDefaults.standard.string(forKey: "shoot") }
    /// two trips: a draft to Brussels the site itself builds (steps b_), and a booked one to Thailand (steps t_)
    static var code: String? { UserDefaults.standard.string(forKey: (step ?? "").hasPrefix("b_") ? "shoot_draft" : "shoot_code") }
    private static let to = "const to = (el, o) => el && window.scrollTo(0, el.getBoundingClientRect().top + scrollY - o); const pic = (n) => [...document.querySelectorAll('#days-container img')].filter(i => i.getBoundingClientRect().height > 90)[n]; const open = () => document.querySelectorAll('#days-container .day-block.tt-folded .tt-dayfold')[0]?.click(); "
    static let script: [String: String] = [
        "b_route1": to + "to(document.getElementById('days-container'), 150); setTimeout(() => to(pic(0), 170), 3500); setTimeout(() => to(pic(0), 170), 7000); 1",
        "b_route2": to + "to(document.getElementById('days-container'), 150); setTimeout(() => to(pic(1), 170), 3500); setTimeout(() => to(pic(1), 170), 7000); 1",
        "b_route3": to + "to(document.getElementById('days-container'), 150); setTimeout(() => to(pic(2), 170), 3500); setTimeout(() => to(pic(2), 170), 7000); 1",
        "b_chat": "document.getElementById('recs-btn').click(); 1",
        "b_ask": "document.getElementById('recs-btn').click(); setTimeout(() => TripPlan.say('תוסיפו ערב של וופלים ושוקולד ביום 2'), 4000); 1",
        "b_hotels": "document.getElementById('hotels-btn').click(); 1",
        "t_recs": "document.getElementById('recs-btn').click(); setTimeout(() => TripRecs.say('מה חובה לראות בתאילנד?'), 2500); 1",
        "t_recstop": "document.getElementById('recs-btn').click(); setTimeout(() => { let e = document.querySelector('.rec-card'); while (e && !(e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; if (e) e.scrollTop = 0; else window.scrollTo(0, 0); }, 5000); 1",
        "t_ride": "document.getElementById('tt-transport-btn').click(); 1",
        "t_friends": "localStorage.setItem('tm_tt_panels', JSON.stringify({ crew: false, money: true, share: false })); document.getElementById('tt-friends-btn').click(); 1",
        "t_money": "document.getElementById('settle-btn').click(); 1",
        "t_spent": "document.getElementById('tt-friends-btn').click(); setTimeout(() => document.getElementById('budget-btn').click(), 1500); 1",
        "t_prep1": to + "document.querySelector('.tt-panel[data-panel=checklist] > .tt-head').click(); setTimeout(() => to(document.querySelector('.tt-tabset'), 230), 1500); setTimeout(() => to(document.querySelector('.tt-tabset'), 230), 5000); 1",
        "t_prep2": to + "document.querySelector('.tt-panel[data-panel=checklist] > .tt-head').click(); setTimeout(() => to(document.getElementById('tt-ready'), 130), 1500); setTimeout(() => to(document.getElementById('tt-ready'), 130), 5000); 1",
        "t_list": "document.getElementById('checklist-btn').click(); 1",
    ]
    private static func day(_ n: Int) -> String { let d = Day.today.adding(n); return String(format: "%04d-%02d-%02d", d.y, d.m, d.d) }
    private static func stop(_ d: Int, _ t: String, _ title: String, _ note: String, _ cat: String, _ lat: Double, _ lon: Double, _ cost: Int = 0) -> [String: Any] {
        ["day_number": d, "time_label": t, "title": title, "note": note, "category": cat, "lat": lat, "lon": lon, "cost": cost]
    }
    private static func post(_ path: String, _ body: [String: Any], _ token: String?) async throws -> [String: Any] {
        try JSONSerialization.jsonObject(with: try await Site.call(path, method: "POST", body: body, token: token, wait: 240)) as? [String: Any] ?? [:]
    }
    static func start(_ s: AppStore) {
        guard let step else { return }
        Task {
            do {
                if step == "make" {
                    let o = try await post("/api/auth/guest", [:], nil)
                    let who = try JSONDecoder().decode(Person.self, from: JSONSerialization.data(withJSONObject: o["user"]!))
                    s.signIn(o["token"] as! String, who)
                    _ = try? await Site.call("/api/me", method: "PATCH", body: ["name": "נועה"], token: s.token)
                    try await s.setAI(true)
                    let places: [[String: Any]] = [["name": "בנגקוק", "country": "תאילנד", "lat": 13.7563, "lon": 100.5018], ["name": "צ'יאנג מאי", "country": "תאילנד", "lat": 18.7883, "lon": 98.9853], ["name": "קראבי", "country": "תאילנד", "lat": 8.0863, "lon": 98.9063]]
                    let legs: [[String: Any]] = [
                            stop(1, "09:00", "טיסה מתל אביב לבנגקוק", "טיסה ישירה, כ-11 שעות.", "נסיעה", 13.6900, 100.7501, 2900),
                            stop(2, "10:00", "הארמון המלכותי", "מומלץ לבקר מוקדם. כתפיים וברכיים מכוסות.", "היסטוריה", 13.7500, 100.4913, 50),
                            stop(2, "13:00", "ואט פו", "הבודהה השוכב, ליד הארמון.", "תרבות", 13.7465, 100.4930, 30),
                            stop(5, "09:30", "טיסה פנימית לצ'יאנג מאי", "משך הטיסה כשעה ורבע.", "נסיעה", 18.7668, 98.9626, 180),
                            stop(6, "09:00", "דוי סוטפ", "מקדש על ההר, עם נוף לכל העיר.", "תרבות", 18.8049, 98.9216, 5),
                            stop(9, "11:00", "טיסה פנימית לקראבי", "משך הטיסה כשעתיים.", "נסיעה", 8.0991, 98.9862, 260),
                            stop(10, "09:00", "חוף ריילי", "מגיעים בסירה מאו נאנג.", "ים", 8.0119, 98.8378, 0),
                            stop(11, "09:30", "מעבורת לאיי פי פי", "ההפלגה כשעה וחצי.", "נסיעה", 7.7407, 98.7784, 70),
                            stop(14, "12:00", "טיסה חזרה לתל אביב", "דרך בנגקוק.", "נסיעה", 8.0991, 98.9862, 0),
                    ]
                    let thai = try await post("/api/trips", [
                        "title": "תאילנד בשבועיים", "destination": "תאילנד", "country": "תאילנד", "days": 14, "draft": false, "emoji": "🏝️",
                        "cover_image": "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=1200&q=80",
                        "destinations": places,
                        "start_date": day(96),
                        "items": legs,
                    ], s.token)
                    let code = thai["share_code"] as! String
                    UserDefaults.standard.set(code, forKey: "shoot_code")
                    let three = ["נועה", "דניאל", "מאיה"]
                    let paid: [(String, Int, String, String)] = [("מלון בבנגקוק", 1140, "דניאל", "לינה"), ("טיסות פנימיות", 1320, "נועה", "נסיעות"), ("סיור סירות לאיים", 540, "מאיה", "אטרקציות"), ("ארוחת ערב על הנהר", 285, "דניאל", "אוכל")]
                    for (t, a, by, c) in paid {
                        _ = try? await post("/api/trips/code/\(code)/expenses", ["title": t, "amount": a, "paid_by": by, "split_among": three, "category": c], s.token)
                    }
                    _ = try? await post("/api/trips/code/\(code)/checklist/top", [:], s.token)
                    let brussels: [[String: Any]] = [["name": "בריסל", "country": "בלגיה", "lat": 50.8467, "lon": 4.3525]]
                    let state: [String: Any] = ["interests": ["היסטוריה ותרבות", "אוכל ומסעדות"], "facts": [String](), "autobuild": true]
                    let b = try await post("/api/trips", [
                        "title": "טיול לבריסל", "destination": "בריסל", "country": "בלגיה", "days": 4, "draft": true, "emoji": "🧇", "items": [Any](),
                        "destinations": brussels,
                        "plan_state": state,
                    ], s.token)
                    let draft = b["share_code"] as! String
                    UserDefaults.standard.set(draft, forKey: "shoot_draft")
                    _ = try? await post("/api/trips/code/\(draft)/plan/build", ["auto": true], s.token)
                    await s.refreshNow(); s.tab = .trips
                } else if step == "bye" {
                    _ = try await Site.call("/api/me/delete", method: "POST", body: ["confirm": true], token: s.token)
                    s.signOut(); s.tab = .account
                } else {
                    try await Task.sleep(for: .seconds(2)); s.tab = .trips; s.opened = code
                }
            } catch { print("Shoot: \(error)") }
        }
    }
}
#endif
// store pictures
