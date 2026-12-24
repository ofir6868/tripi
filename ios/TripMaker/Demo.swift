#if DEBUG
import Foundation

/// A trip to show in screenshots and tests, in debug builds only: `-demo`, and `-screen`
/// for where to open. The dates move with the clock, so that today is always its second day.
enum Demo {
    static var wanted: Bool { ProcessInfo.processInfo.arguments.contains("-demo") }

    static var screen: String { UserDefaults.standard.string(forKey: "screen") ?? "today" }

    @MainActor static func open(_ s: AppStore) {
        guard wanted else { return }
        if screen.hasPrefix("ad") {
            s.tab = screen == "adnew" ? .new : ["adtoday", "adwait"].contains(screen) ? .today : .trips
            if ["adbuild", "adtrip"].contains(screen) { s.opened = "777001" }
            return
        }
        switch screen {
        case "trips": s.tab = .trips
        case "trip", "edit", "stop", "add", "dates", "building": s.tab = .trips; s.opened = "731502"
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

    /// for the ad: a sample week in Thailand, and the day the app thinks it is
    static var fixed: Day? {
        guard wanted, screen.hasPrefix("ad") else { return nil }
        return screen == "adtoday" ? Day(y: 2027, m: 1, d: 11) : Day(y: 2026, m: 12, d: 29)
    }
    static var thaiStops: [Stop] {
        func s(_ id: Int, _ day: Int, _ time: String, _ title: String, _ note: String?, _ cat: String, _ lat: Double?, _ lon: Double?, _ way: Transit? = nil) -> Stop {
            Stop(id: id, dayNumber: day, timeLabel: time, title: title, note: note, category: cat, area: nil, placeQuery: nil, lat: lat, lon: lon, transit: way)
        }
        return [
            s(1, 1, "09:00", "חוף ריילי", "מגיעים רק בסירה, רבע שעה מאאו נאנג", "ים", 8.0119, 98.8378),
            s(2, 1, "12:30", "חוף פרה נאנג", "המערה בקצה החוף שווה עצירה", "ים", 8.0053, 98.8372),
            s(3, 1, "17:30", "שקיעה באאו נאנג", "הטיילת מתמלאת לקראת שש", "נוף", 8.0323, 98.8226),
            s(4, 1, "19:30", "שוק הלילה", "פאד תאי ושייק מנגו", "אוכל", 8.0365, 98.8262),
            s(5, 2, "08:00", "מעבורת לקו פיפי", nil, "נסיעה", nil, nil, Transit(mode: "ferry", from: "אאו נאנג", to: "קו פיפי", arr: "09:30")),
            s(6, 2, "10:30", "מפרץ מאיה", "נכנסים ברגל, מהצד השני של האי", "ים", 7.6777, 98.7655),
            s(7, 2, "13:00", "צהריים בטונסאי", "קארי ירוק מול הסירות", "אוכל", 7.7407, 98.7710),
            s(8, 2, "15:00", "שנורקלינג באי הבמבוק", "מים רדודים וצלולים", "ים", 7.8157, 98.7937),
            s(9, 3, "09:00", "בריכת האזמרגד", "להגיע מוקדם, לפני הקבוצות", "טבע", 7.9247, 99.2603),
            s(10, 3, "12:00", "מעיינות קלונג תום", "מפל קטן של מים חמים", "טבע", 7.9275, 99.2117),
            s(11, 3, "16:00", "מקדש מערת הטיגריס", "הרבה מדרגות, ונוף של כל קראבי", "תרבות", 8.1262, 98.9239),
            s(12, 4, "09:30", "קו פודה", "חוף לבן מול צוקים", "ים", 7.9717, 98.8106),
            s(13, 4, "13:00", "קו טאפ", "בשפל הולכים בין האיים על החול", "ים", 7.9606, 98.8090),
            s(14, 4, "18:00", "עיסוי תאילנדי", nil, "טבע", 8.0330, 98.8240),
            s(15, 5, "10:00", "העיר העתיקה של קו לנטה", "בתי עץ על המים", "תרבות", 7.5290, 99.0900),
            s(16, 5, "16:30", "לונג ביץ'", nil, "ים", 7.6140, 99.0290),
            s(17, 6, "10:00", "קיאקים באו תאלן", "בין צוקים ומנגרובים", "טבע", 8.1660, 98.7480),
            s(18, 6, "17:00", "שוק סוף השבוע בקראבי", nil, "קניות", 8.0632, 98.9170),
            s(19, 7, "11:00", "טיסה הביתה", nil, "נסיעה", nil, nil, Transit(mode: "flight", from: "קראבי", to: "תל אביב")),
        ]
    }
    static let thaiDays = ["1": "חופים ושקיעה", "2": "קו פיפי", "3": "ג'ונגל ומעיינות חמים", "4": "איים בסירה", "5": "קו לנטה", "6": "קיאקים ושוק", "7": "חוזרים הביתה"]
    static let thaiPhoto = "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=1200&q=70"
    static func thai(built: Bool) -> TripDetail {
        TripDetail(trip: TripSummary(id: 77, shareCode: "777001", title: "טיול לתאילנד", destination: "תאילנד", country: "תאילנד", emoji: "🧭", coverImage: thaiPhoto,
                                     startDate: iso(Day(y: 2027, m: 1, d: 10)), days: 7, isDraft: true, isMine: true, dayTitles: built ? thaiDays : nil, dayNames: nil),
                   items: built ? thaiStops : [], hotels: [], moments: [], canEdit: true)
    }

    @MainActor static func fill(_ s: AppStore) {
        if screen.hasPrefix("ad") {
            s.seed(Person(id: 1, name: "נועה", email: nil, isGuest: true, hasPassword: false, aiOk: true), screen == "adnew" ? [] : [thai(built: screen != "adbuild")])
            if screen == "adbuild" { s.pretendBuilding("777001") }
            return
        }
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

/// The site's own chat on the sample trip, for the ad: `-shoot make` makes a guest and the
/// trip, `-shoot chat` opens it, `-shoot trip` shows it, `-shoot bye` deletes both.
@MainActor enum Shoot {
    static var step: String? { UserDefaults.standard.string(forKey: "shoot") }
    static var code: String? { UserDefaults.standard.string(forKey: "shoot_code") }
    /// the chat opens, a line is written in it, sent, and its card is approved when it comes
    static let scene = """
    (() => {
      if (window.__ad || !document.getElementById('recs-btn') || typeof TripRecs === 'undefined') return 0;
      window.__ad = 1; const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
      const till = async (f) => { for (let i = 0; i < 200; i++) { const x = f(); if (x) return x; await wait(.5); } };
      (async () => {
        await wait(5); document.getElementById('recs-btn').click();
        const t = await till(() => document.querySelector('textarea.cp-input')); await wait(5);
        t.value = 'תוסיפו ארוחת ערב על החוף ביום 2 בשבע'; t.dispatchEvent(new Event('input', { bubbles: true })); await wait(5);
        t.form.requestSubmit();
        await till(() => document.querySelector('.pc-accept')); await wait(12); document.querySelector('.pc-accept').click();
      })(); return 1;
    })()
    """
    static func start(_ s: AppStore) {
        guard let step else { return }
        Task {
            do {
                if step == "make" {
                    let d = try await Site.call("/api/auth/guest", method: "POST", body: [:], token: nil)
                    let o = try JSONSerialization.jsonObject(with: d) as! [String: Any]
                    let who = try JSONDecoder().decode(Person.self, from: JSONSerialization.data(withJSONObject: o["user"]!))
                    s.signIn(o["token"] as! String, who)
                    try await s.setAI(true)
                    let items: [[String: Any]] = Demo.thaiStops.map { i in
                        var x: [String: Any] = ["day_number": i.dayNumber, "time_label": i.timeLabel ?? "", "title": i.title, "note": i.note ?? "", "category": i.category ?? ""]
                        if let a = i.lat, let b = i.lon { x["lat"] = a; x["lon"] = b }
                        return x
                    }
                    let made = try await Site.call("/api/trips", method: "POST", body: [
                        "title": "טיול לתאילנד", "destination": "תאילנד", "country": "תאילנד", "days": 7, "draft": false, "emoji": "🧭", "cover_image": Demo.thaiPhoto,
                        "destinations": [["name": "תאילנד", "country": "תאילנד", "lat": 8.03, "lon": 98.82]], "start_date": "2027-01-10", "items": items,
                    ], token: s.token)
                    let code = (try JSONSerialization.jsonObject(with: made) as! [String: Any])["share_code"] as! String
                    UserDefaults.standard.set(code, forKey: "shoot_code")
                    await s.refreshNow(); s.tab = .trips
                    print("Shoot: made")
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
