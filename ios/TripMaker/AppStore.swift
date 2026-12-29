import SwiftUI
import Network
import AuthenticationServices
import BackgroundTasks
import WidgetKit

/// Everything the screens show: who is signed in, and their trips as last seen, on disk.
@MainActor @Observable
final class AppStore {
    private(set) var token: String?
    private(set) var person: Person?
    private(set) var trips: [TripSummary] = [] { didSet { tellWidgets() } }
    private(set) var details: [String: TripDetail] = [:] { didSet { tellWidgets() } }
    private(set) var online = true
    private(set) var loading = false
    var remindersOn = Reminders.isOn
    var tab: Tab = .today
    var opened: String?          // a trip asked for from outside: a reminder, a link
    var aim: Aim?                // and the stop in it, from a widget: shown, then forgotten
    var touring = false          // the tour of the app is open (Tour.swift)
    var incoming: URL?           // a file shared into the app, waiting for its trip
    /// counts sign-ins and sign-outs made here, so a web page takes each one once (WebScreen.swift)
    private(set) var epoch = UserDefaults.standard.integer(forKey: "epoch")

    enum Tab: Hashable { case today, trips, new, account }
    struct Aim: Equatable { var code: String; var day: Int; var id: Int }

    /// a tap on a widget
    func go(_ door: Door) {
        incoming = nil
        switch door {
        case .today: tab = .today
        case .trip(let code): tab = .trips; opened = code
        case .stop(let code, let day, let id):
            aim = Aim(code: code, day: day, id: id)
            // today's own screen when the stop is on it, the trip's page for any other day
            if let t = current(on: .today), t.shareCode == code, t.dayNumber(on: .today) == day { tab = .today } else { tab = .trips; opened = code }
        }
    }

    let pictures: Pictures
    private let home: URL
    private let own: PhoneFiles
    private let monitor = NWPathMonitor()
    private var refreshing: Task<Void, Never>?
    let isDemo: Bool

    init(demo: Bool = false) {
        isDemo = demo
        var base = URL.applicationSupportDirectory.appending(path: demo ? "demo" : "tripmaker")
        try? FileManager.default.createDirectory(at: base, withIntermediateDirectories: true)
        var keepOut = URLResourceValues(); keepOut.isExcludedFromBackup = true // it all comes back from the site
        try? base.setResourceValues(keepOut)
        home = base
        own = PhoneFiles(shown: base.appending(path: "files"), held: URL.applicationSupportDirectory.appending(path: demo ? "demo-held" : "tripmaker-held"))
        pictures = Pictures(base.appending(path: "covers"))
        #if DEBUG
        if demo { Demo.fill(self); return }
        #endif
        token = Keychain.token
        // a keychain outlives a deleted app; a new install starts clean
        if token != nil, !UserDefaults.standard.bool(forKey: "installed") { token = nil; Keychain.token = nil }
        // the tour opens by itself for a new install alone, until it is finished or skipped: a phone
        // that had the app before there was a tour holds no answer here, and is left in peace
        if !UserDefaults.standard.bool(forKey: "installed") { UserDefaults.standard.set(false, forKey: "toured") }
        touring = UserDefaults.standard.object(forKey: "toured") as? Bool == false
        UserDefaults.standard.set(true, forKey: "installed")
        person = read("person.json")
        own.sweep()
        if token != nil, let person { own.bringBack(for: person.id) } // closed halfway through a sign-out that did not happen
        trips = read("trips.json") ?? []
        for t in trips { if let d: TripDetail = read("trip-\(t.shareCode).json") { details[t.shareCode] = d } }
        tellWidgets() // what was already here before there were widgets
        monitor.pathUpdateHandler = { path in
            let up = path.status == .satisfied
            Task { @MainActor [weak self] in
                guard let self, self.online != up else { return }
                self.online = up
                if up { self.refresh() }
            }
        }
        monitor.start(queue: .global(qos: .utility))
    }

    /// the moment the screens speak of; a demo's is always the same quarter of a morning
    func now(_ real: Date) -> Date {
        isDemo ? Calendar.current.date(bySettingHour: 9, minute: 41, second: 0, of: real) ?? real : real
    }

    func seed(_ person: Person?, _ all: [TripDetail], loaded: Bool = true) {
        self.person = person
        trips = all.map(\.trip)
        details = loaded ? Dictionary(all.map { ($0.trip.shareCode, $0) }, uniquingKeysWith: { a, _ in a }) : [:]
    }

    // MARK: which trip matters now

    private var shelf: Shelf { Shelf(trips: trips, details: details) }
    func current(on day: Day) -> TripSummary? { shelf.current(on: day) }
    func next(after day: Day) -> TripSummary? { shelf.next(after: day) }
    var undated: TripSummary? { shelf.undated }

    // MARK: the widgets

    @ObservationIgnored private var telling = false
    /// leaves the widgets the trips as they stand now; many changes in a row are told once
    func tellWidgets(again: Bool = false) {
        guard !telling else { return }
        telling = true
        Task {
            telling = false
            var left = Handoff(trips: shelf.forWidgets(on: .today))
            #if DEBUG
            if isDemo { left = Demo.moment.map(Demo.handoff(for:)) ?? Handoff(trips: left.trips, pretend: 581) }
            #endif
            var new = left.save()
            for d in left.trips {
                guard let name = Handoff.coverName(d.trip.coverImage), !Shared.names.contains(name),
                      let small = await pictures.image(d.trip.coverImage)?.fitted(800) else { continue }
                guard Handoff.read() == left else { return } // signed out, or changed, meanwhile
                if let data = small.jpegData(compressionQuality: 0.6), Shared.write(data, name) { new = true }
            }
            left.sweep()
            // the phone landed somewhere else: the same trips, by another clock
            let zone = TimeZone.current.identifier
            if zone != UserDefaults.standard.string(forKey: "widget_zone") { new = true; UserDefaults.standard.set(zone, forKey: "widget_zone") }
            if new || again { WidgetCenter.shared.reloadAllTimelines() }
        }
    }

    /// while the app is away: the one trip that is on or about to be, so that what a friend
    /// changed on the site reaches the widgets too
    static let errand = "il.co.tripmaker.app.refresh"
    private var pressing: String? {
        let today = Day.today
        if let t = current(on: today) { return t.shareCode }
        return next(after: today).flatMap { today.days(to: $0.start!) <= 2 ? $0.shareCode : nil }
    }
    func planErrand() {
        guard !isDemo, token != nil, pressing != nil else { return }
        let r = BGAppRefreshTaskRequest(identifier: Self.errand)
        r.earliestBeginDate = .now.addingTimeInterval(3 * 3600)
        try? BGTaskScheduler.shared.submit(r)
    }
    func runErrand() async {
        planErrand()
        if let code = pressing { await loadTrip(code) }
        tellWidgets()
    }

    // MARK: fetching

    func refresh() {
        guard !isDemo, token != nil, refreshing == nil else { return }
        refreshing = Task { await load(); refreshing = nil }
    }
    func refreshNow() async {
        refresh()
        await refreshing?.value
    }

    private func load() async {
        loading = trips.isEmpty
        defer { loading = false }
        let mine = token
        do {
            async let me = Site.call("/api/me", token: mine)
            async let list = Site.call("/api/my-trips", token: mine)
            let (meData, listData) = try await (me, list)
            guard token == mine else { return } // signed out, or in as somebody else, meanwhile
            let p = try JSONDecoder().decode(Person.self, from: meData)
            person = p; write(p, "person.json")
            if let fresh = (try? JSONSerialization.jsonObject(with: meData) as? [String: Any])?["token"] as? String { token = fresh; Keychain.token = fresh }
            trips = try JSONDecoder().decode([Lenient<TripSummary>].self, from: listData).compactMap(\.value)
            write(trips, "trips.json")
        } catch let t as Site.Trouble where t.expired {
            if token == mine { if t.gone { signOut() } else { ended() } }
            return
        } catch { return } // what is on the phone stays
        prune()

        let today = Day.today
        let wanted = trips.filter { !$0.isBehind(on: today) }.prefix(14).map(\.shareCode)
        let holder = token
        await withTaskGroup(of: (String, TripDetail?).self) { group in
            for code in wanted { group.addTask { (code, try? await Self.fetch(code, holder)) } }
            for await (code, d) in group where d != nil && token == holder { keep(d!, code) }
        }
        guard token == holder else { return }
        await Reminders.schedule(Array(details.values))
        for code in wanted {
            guard let d = details[code] else { continue }
            _ = await pictures.image(d.trip.coverImage)
            for t in d.tickets { _ = await ticket(t, code) }
        }
    }
    private nonisolated static func fetch(_ code: String, _ token: String?) async throws -> TripDetail {
        try JSONDecoder().decode(TripDetail.self, from: try await Site.call("/api/trips/code/\(code)", token: token))
    }
    private func keep(_ d: TripDetail, _ code: String) {
        details[code] = d; write(d, "trip-\(code).json")
        // the list says what the trip says now: a new date, the cover its build chose
        if let i = trips.firstIndex(where: { $0.shareCode == code }) {
            var t = d.trip; t.isMine = trips[i].isMine
            if t != trips[i] { trips[i] = t; write(trips, "trips.json") }
        }
    }

    func loadTrip(_ code: String) async {
        #if DEBUG
        if isDemo, Demo.screen == "late" { try? await Task.sleep(for: .seconds(1)); details[code] = Demo.cologne; return }
        #endif
        guard !isDemo, let d = try? await Self.fetch(code, token) else { return }
        keep(d, code)
    }

    // MARK: planning, here on the phone

    enum Building: Equatable { case running, failed(String) }
    private(set) var building: [String: Building] = [:]

    /// whoever plans before signing up is a guest, made at the moment there is something to keep
    private func beSomeone() async throws {
        guard token == nil else { return }
        let a = try JSONDecoder().decode(SignIn.Answer.self, from: try await Site.call("/api/auth/guest", method: "POST", body: [:], token: nil))
        setPerson(a.token, a.user)
        bump()
    }
    func create(_ plan: TripPlan, ai: Bool) async throws -> String {
        try await beSomeone()
        if ai, person?.aiOk != true { try await setAI(true) }
        let made = try JSONDecoder().decode(TripSummary.self, from: try await Site.call("/api/trips", method: "POST", body: plan.body(ai: ai), token: token))
        trips.insert(made, at: 0); write(trips, "trips.json")
        keep(TripDetail(trip: made, items: [], canEdit: true), made.shareCode)
        if ai { build(made.shareCode) }
        return made.shareCode
    }

    #if DEBUG
    func pretendBuilding(_ code: String) { building[code] = .running }
    #endif

    /// The site writes the route; the phone asks, waits, and shows it as it lands. More than
    /// ten days arrive a few at a time (routes/plan.js), each asked for when the last is in.
    func build(_ code: String) {
        guard building[code] != .running, !isDemo else { return }
        building[code] = .running
        Task {
            var before = details[code]?.items.count ?? 0
            while true {
                let more = before > 0
                let said = await ask(code, more: more, before: before)
                let now = details[code]?.items.count ?? 0
                guard now > before else {
                    building[code] = .failed(said ?? "הבנייה לא הושלמה. אפשר לנסות שוב")
                    return
                }
                before = now
                guard let d = details[code], d.trip.length > 10, d.firstEmptyDay != nil else { break }
            }
            building[code] = nil
            await Reminders.schedule(Array(details.values))
        }
    }
    /// one build, and the trip read after it; what the site said, when it said no
    private func ask(_ code: String, more: Bool, before: Int) async -> String? {
        do {
            _ = try await Site.call("/api/trips/code/\(code)/plan/build", method: "POST", body: more ? ["fill": true] : ["auto": true], token: token, wait: 240)
        } catch let t as Site.Trouble where t.ours && t.status != 409 {
            await loadTrip(code)
            return t.message
        } catch {
            // Cut off on the way, or already being written: the site carries on by itself,
            // also while the app was in the background, so the route is waited for
            for _ in 0..<48 {
                await loadTrip(code)
                if (details[code]?.items.count ?? 0) > before { return nil }
                if !online { return "אין חיבור לאינטרנט. המסלול יופיע כאן כשתהיה קליטה" }
                try? await Task.sleep(for: .seconds(5))
            }
            return nil
        }
        await loadTrip(code)
        return nil
    }

    // MARK: changing a trip

    private func change(_ path: String, _ method: String, _ body: [String: Any]?, _ code: String) async throws {
        #if DEBUG
        if isDemo { return }
        #endif
        _ = try await Site.call("/api/trips/code/\(code)\(path)", method: method, body: body, token: token)
        await loadTrip(code)
        await Reminders.schedule(Array(details.values))
    }
    func save(_ fields: [String: Any], stop: Int?, in code: String) async throws {
        try await change(stop.map { "/items/\($0)" } ?? "/items", stop == nil ? "POST" : "PATCH", fields, code)
    }
    func remove(stop: Int, from code: String) async throws { try await change("/items/\(stop)", "DELETE", nil, code) }
    func setStart(_ day: Day?, of code: String) async throws { try await change("/dates", "PUT", ["start_date": day?.iso as Any? ?? NSNull()], code) }
    func delete(trip code: String) async throws {
        guard let id = trips.first(where: { $0.shareCode == code })?.id else { return }
        _ = try await Site.call("/api/trips/\(id)", method: "DELETE", token: token)
        trips.removeAll { $0.shareCode == code }; write(trips, "trips.json")
        prune()
        await Reminders.schedule(Array(details.values))
    }
    /// from a plan of one's own to a trip others can open; the site asks for an account first
    func publish(_ code: String) async throws { try await change("/publish", "POST", [:], code) }

    /// trips that are gone from the account go from the phone too, tickets included
    private func prune() {
        let codes = Set(trips.map(\.shareCode))
        for code in details.keys where !codes.contains(code) {
            details[code] = nil
            try? FileManager.default.removeItem(at: home.appending(path: "trip-\(code).json"))
            try? FileManager.default.removeItem(at: folder(code))
        }
    }

    // MARK: tickets

    private func folder(_ code: String) -> URL { home.appending(path: "files/\(code)") }

    /// a ticket the travellers attached on the site, from the phone if it is here
    func ticket(_ t: TicketRef, _ code: String) async -> URL? {
        guard let id = t.file else { return nil }
        let dir = folder(code).appending(path: "site-\(id)")
        if let kept = try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil).first { return kept }
        guard !isDemo, let data = try? await Site.call("/api/trips/code/\(code)/files/\(id)", token: token) else { return nil }
        let file = dir.appending(path: Self.safe(t.name, data))
        do {
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            try data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            return file
        } catch { return nil }
    }
    private static func safe(_ name: String, _ data: Data) -> String {
        let clean = name.components(separatedBy: CharacterSet(charactersIn: "/\\:")).joined(separator: "-")
        if !(clean as NSString).pathExtension.isEmpty { return clean }
        let head = data.prefix(4)
        return clean + (head.starts(with: [0x25, 0x50, 0x44, 0x46]) ? ".pdf" : head.starts(with: [0x89, 0x50]) ? ".png" : ".jpg")
    }

    /// files shared into the app from Mail, Files or Photos: on this phone only
    func files(_ code: String) -> [URL] {
        ((try? FileManager.default.contentsOfDirectory(at: own.mine(code), includingPropertiesForKeys: nil)) ?? []).sorted { $0.lastPathComponent < $1.lastPathComponent }
    }
    @discardableResult func add(_ file: URL, to code: String) -> Bool {
        let scoped = file.startAccessingSecurityScopedResource()
        defer { if scoped { file.stopAccessingSecurityScopedResource() } }
        let dir = own.mine(code)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        do { try FileManager.default.copyItem(at: file, to: own.free(file.lastPathComponent, in: dir)) } catch { return false }
        if file.path.contains("/Inbox/") { try? FileManager.default.removeItem(at: file) }
        return true
    }
    func remove(_ file: URL) { try? FileManager.default.removeItem(at: file) }

    // MARK: who is here

    /// signed in on one of the app's own sheets
    func signIn(_ token: String, _ user: Person) {
        setPerson(token, user)
        bump()
        refresh()
    }
    /// a web page signed somebody in: a guest, on their first trip
    func adopt(_ token: String?, _ user: Person?) {
        guard token != self.token else { return }
        if let token, let user { setPerson(token, user); refresh() } else { forgetDevice() }
    }
    private func setPerson(_ token: String, _ user: Person) {
        // somebody else, with no "יציאה" before: what was here is the other's
        if let was = person, was.id != user.id, !was.guest { own.hold(for: was.id); clearTrips() }
        refreshing?.cancel(); refreshing = nil
        self.token = token; Keychain.token = token
        person = user; write(user, "person.json")
        own.bringBack(for: user.id)
    }
    /// their own choice ("יציאה", or the account was deleted): nothing of theirs stays here
    func signOut() {
        if let person { own.forget(person.id) }
        forgetDevice(); bump()
    }
    /// ended from outside, nobody here asked for it: files that are only on this phone wait,
    /// unseen, for the same person to sign in again (PhoneFiles.swift)
    func ended() {
        if let person { own.hold(for: person.id) }
        forgetDevice(); bump()
    }

    /// whoever took Apple's sign-in back in the phone's settings is signed out here too
    func checkApple() async {
        guard !isDemo, token != nil, let id = UserDefaults.standard.string(forKey: "apple_user") else { return }
        if (try? await ASAuthorizationAppleIDProvider().credentialState(forUserID: id)) == .revoked { ended() }
    }

    private func bump() { epoch += 1; UserDefaults.standard.set(epoch, forKey: "epoch") }
    private func clearTrips() {
        trips = []; details = [:]
        try? FileManager.default.removeItem(at: home)
        try? FileManager.default.createDirectory(at: home, withIntermediateDirectories: true)
    }
    private func forgetDevice() {
        refreshing?.cancel(); refreshing = nil
        token = nil; Keychain.token = nil; person = nil
        UserDefaults.standard.removeObject(forKey: "apple_user")
        clearTrips()
        Reminders.turnOff(); remindersOn = false
        Task { await pictures.forget() }
    }

    func endTour() { touring = false; UserDefaults.standard.set(true, forKey: "toured") }
    func setReminders(_ on: Bool) async {
        if on { remindersOn = await Reminders.turnOn(Array(details.values)) } else { Reminders.turnOff(); remindersOn = false }
    }
    func setAI(_ ok: Bool) async throws {
        _ = try await Site.call("/api/me/ai", method: "POST", body: ["ok": ok], token: token)
        person?.aiOk = ok
        if let person { write(person, "person.json") }
    }

    // MARK: disk

    private func read<T: Decodable>(_ name: String) -> T? {
        (try? Data(contentsOf: home.appending(path: name))).flatMap { try? JSONDecoder().decode(T.self, from: $0) }
    }
    private func write<T: Encodable>(_ value: T, _ name: String) {
        try? JSONEncoder().encode(value).write(to: home.appending(path: name), options: .atomic)
    }
}

/// one trip that cannot be read does not cost the others
struct Lenient<T: Decodable>: Decodable {
    var value: T?
    init(from decoder: Decoder) throws { value = try? T(from: decoder) }
}
