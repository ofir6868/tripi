import SwiftUI
import CoreLocation

/// What the traveller asked for, on its way to the site.
struct TripPlan {
    var places: [Place] = []
    var days = 4
    var start: Day?
    var who: String?
    var likes: Set<String> = []
    var notes = ""

    static let longest = 30
    static let whos = ["לבד", "זוג", "חברים", "עם ילדים", "קבוצה"]
    static let tastes = ["אוכל ומסעדות", "טבע והליכות", "היסטוריה ותרבות", "אמנות ומוזיאונים", "חופים וים", "חיי לילה", "קניות", "נקודות צילום", "אקסטרים וספורט", "בתי קפה", "תקציב נמוך", "יוקרתי ומפנק"]

    var title: String {
        guard let first = places.first else { return "טיול" }
        return places.count == 1 ? first.tripTitle : places.prefix(3).map(\.name).joined(separator: " · ")
    }
    /// what POST /api/trips takes (routes/trips.js); `ai` leaves the route to the site's planner
    func body(ai: Bool) -> [String: Any] {
        var b: [String: Any] = ["title": title, "destinations": places.map(\.body), "days": days, "emoji": "🧭", "items": [], "draft": true]
        if let start { b["start_date"] = start.iso }
        if let p = places.first(where: { $0.photo != nil })?.photo { b["cover_image"] = p.replacingOccurrences(of: "w=800", with: "w=1200") }
        if ai {
            b["plan_state"] = ["interests": TripPlan.tastes.filter(likes.contains), "notes": notes.trimmingCharacters(in: .whitespacesAndNewlines),
                               "facts": who.map { ["מי נוסע: \($0)"] } ?? [], "autobuild": true] as [String: Any]
        }
        return b
    }
}

struct NewTripScreen: View {
    @Environment(AppStore.self) private var store
    @State private var plan = TripPlan()
    @State private var typed = ""
    @State private var found: Place?     // a place outside the index, from the phone's own geocoder
    @State private var asking = false
    @State private var dating = false
    @State private var busy = false
    @State private var trouble: String?
    @State private var chatting = false
    @FocusState private var writing: Bool

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 28) {
                    destination
                    length
                    choice("מי נוסע?", TripPlan.whos, isOn: { plan.who == $0 }) { plan.who = plan.who == $0 ? nil : $0 }
                    choice("מה אוהבים?", TripPlan.tastes, isOn: plan.likes.contains) { if plan.likes.remove($0) == nil { plan.likes.insert($0) } }
                    TextField("עוד משהו שחשוב לדעת", text: $plan.notes, axis: .vertical).lineLimit(1...4).padding(.vertical, 12).modifier(Boxed()).focused($writing)
                    Button { chatting = true } label: { Label("לתכנן בשיחה עם צפי, עוזר ה-AI", systemImage: "bubble.left.and.text.bubble.right.fill") }.buttonStyle(QuietButton())
                }.padding(16).padding(.bottom, 8)
            }
            .scrollDismissesKeyboard(.interactively)
            .page().navigationTitle("טיול חדש")
            .safeAreaInset(edge: .bottom) {
                VStack(spacing: 8) {
                    if let trouble { Text(trouble).font(.footnote).foregroundStyle(Color.amber).multilineTextAlignment(.center) }
                    Button { go() } label: { if busy { ProgressView().tint(Color.onAmber) } else { Text("לבנות מסלול") } }
                        .buttonStyle(MainButton()).disabled(plan.places.isEmpty || busy).opacity(plan.places.isEmpty ? 0.45 : 1)
                }.padding(.horizontal, 16).padding(.vertical, 10).background(LinearGradient(colors: [Color.ink.opacity(0), Color.ink], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.25)))
            }
            .navigationDestination(isPresented: $chatting) { WebScreen(url: Site.root.appending(path: "plan"), planning: true).navigationTitle("שיחה עם צפי") }
            .sheet(isPresented: $asking) { AIPermission { ai in asking = false; Task { await create(ai: ai) } }.presentationDetents([.medium]) }
            .sheet(isPresented: $dating) { DateSheet(start: plan.start, days: plan.days) { plan.start = $0 }.presentationDetents([.large]) }
            .sensoryFeedback(.selection, trigger: plan.likes).sensoryFeedback(.selection, trigger: plan.days)
            #if DEBUG
            .onAppear {
                guard store.isDemo, plan.places.isEmpty else { return }
                if ["newfull", "consent"].contains(Demo.screen) {
                    plan.places = Place.popular.filter { $0.name == "רומא" }
                    plan.who = "זוג"; plan.likes = ["אוכל ומסעדות", "היסטוריה ותרבות"]; plan.start = Day.today.adding(30)
                }
                asking = Demo.screen == "consent"; chatting = ["chat", "late"].contains(Demo.screen)
            }
            #endif
        }
    }

    // MARK: where

    private var destination: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("לאן?").font(.title3.bold())
            if !plan.places.isEmpty {
                Wrap(spacing: 8) {
                    ForEach(plan.places) { p in
                        Button { withAnimation(.snappy) { plan.places.removeAll { $0 == p } } } label: {
                            HStack(spacing: 6) { Text(p.flag ?? "📍"); Text(p.name); Image(systemName: "xmark").font(.caption2.bold()).opacity(0.6) }
                                .font(.headline).foregroundStyle(Color.onAmber).padding(.horizontal, 14).frame(minHeight: 44).background(Color.amber, in: .capsule)
                        }.buttonStyle(.plain).accessibilityLabel("להסיר את \(p.name)")
                    }
                }
            }
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").foregroundStyle(Color.dim)
                TextField(plan.places.isEmpty ? "עיר או מדינה" : "עוד יעד", text: $typed).focused($writing).submitLabel(.search).autocorrectionDisabled()
                    .onSubmit { if let p = hits.first { add(p) } }
            }.modifier(Boxed())
            if !typed.isEmpty {
                let list = hits
                VStack(spacing: 0) {
                    ForEach(list) { p in
                        Button { add(p) } label: {
                            HStack(spacing: 12) {
                                Text(p.flag ?? "📍").font(.title3)
                                Text(p.name).font(.headline).foregroundStyle(Color.paper)
                                if p.whole != true, let c = p.country, c != p.name { Text(c).font(.subheadline).foregroundStyle(Color.dim) }
                                Spacer()
                            }.frame(minHeight: 50).padding(.horizontal, 14).contentShape(.rect)
                        }.buttonStyle(.plain)
                        if p != list.last { Divider().overlay(Color.line) }
                    }
                }.cardBack(14)
            } else if plan.places.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 12) {
                        ForEach(Place.popular) { p in
                            Button { add(p) } label: {
                                Color.clear.frame(width: 130, height: 150).overlay { Photo(url: p.photo) }.clipped()
                                    .overlay(LinearGradient(colors: [.clear, .black.opacity(0.75)], startPoint: .center, endPoint: .bottom))
                                    .overlay(alignment: .bottomLeading) { Text(p.name).font(.headline).foregroundStyle(.white).padding(12) }
                                    .clipShape(.rect(cornerRadius: 18)).contentShape(.rect)
                            }.buttonStyle(.plain)
                        }
                    }.padding(.horizontal, 16)
                }.padding(.horizontal, -16)
            }
        }
        .task(id: typed) { await lookUp() }
    }
    private var hits: [Place] {
        let known = Place.search(typed)
        if !known.isEmpty { return known }
        return found.map { [$0] } ?? []
    }
    private func add(_ p: Place) {
        withAnimation(.snappy) { if !plan.places.contains(p), plan.places.count < 6 { plan.places.append(p) } }
        typed = ""; found = nil; writing = false; trouble = nil
    }
    private func lookUp() async {
        found = nil
        let q = typed.trimmingCharacters(in: .whitespaces)
        guard q.count >= 3, Place.search(q).isEmpty else { return }
        try? await Task.sleep(for: .milliseconds(450))
        guard !Task.isCancelled else { return }
        let marks = try? await CLGeocoder().geocodeAddressString(q, in: nil, preferredLocale: Locale(identifier: "he_IL"))
        guard !Task.isCancelled, let m = marks?.first, let name = m.locality ?? m.administrativeArea ?? m.name else { return }
        found = Place(name: name, country: m.country, lat: m.location?.coordinate.latitude, lon: m.location?.coordinate.longitude)
    }

    // MARK: how long, and when

    private var length: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("לכמה זמן?").font(.title3.bold())
            HStack(spacing: 0) {
                step("minus", "פחות ימים", plan.days > 1) { plan.days -= 1 }
                // the number is a list as well: a long trip is one choice, not twenty taps
                Menu {
                    Picker("מספר ימים", selection: $plan.days.animation(.snappy)) { ForEach(1...TripPlan.longest, id: \.self) { Text(Say.days($0)).tag($0) } }
                } label: {
                    HStack(spacing: 6) {
                        Text(Say.days(plan.days)).font(.title3.bold().monospacedDigit()).contentTransition(.numericText())
                        Image(systemName: "chevron.up.chevron.down").font(.footnote.bold()).foregroundStyle(Color.dim)
                    }.frame(maxWidth: .infinity, minHeight: 44).contentShape(.rect)
                }.buttonStyle(.plain).accessibilityLabel("מספר ימים").accessibilityValue(Say.days(plan.days))
                step("plus", "עוד ימים", plan.days < TripPlan.longest) { plan.days += 1 }
            }.padding(6).cardBack(16)
            Button { writing = false; dating = true } label: {
                HStack { Image(systemName: "calendar").foregroundStyle(Color.amber); Text(plan.start.map { "יוצאים ב\($0.text("EEEEdMMMM"))" } ?? "תאריך יציאה, אם יש כבר"); Spacer(); Image(systemName: "chevron.forward").font(.footnote.bold()).foregroundStyle(Color.dim) }
                    .padding(.horizontal, 14).frame(minHeight: 50).cardBack(16).contentShape(.rect)
            }.buttonStyle(.plain)
        }
    }
    private func step(_ icon: String, _ label: String, _ can: Bool, _ act: @escaping () -> Void) -> some View {
        Button { withAnimation(.snappy) { act() } } label: { Image(systemName: icon).font(.headline).frame(width: 52, height: 44).background(Color.white.opacity(0.08), in: .rect(cornerRadius: 12)).contentShape(.rect) }
            .buttonStyle(.plain).disabled(!can).opacity(can ? 1 : 0.3).accessibilityLabel(label)
    }

    private func choice(_ title: String, _ all: [String], isOn: @escaping (String) -> Bool, tap: @escaping (String) -> Void) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(title).font(.title3.bold())
            Wrap(spacing: 8) {
                ForEach(all, id: \.self) { s in
                    let on = isOn(s)
                    Button { tap(s) } label: {
                        Text(s).font(.subheadline.weight(.semibold)).foregroundStyle(on ? Color.onAmber : Color.paper)
                            .padding(.horizontal, 14).frame(minHeight: 42).background(on ? Color.amber : Color.card, in: .capsule).contentShape(.capsule)
                    }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : [])
                }
            }
        }
    }

    // MARK: off it goes

    private func go() {
        writing = false; trouble = nil
        if store.person?.aiOk == true { Task { await create(ai: true) } } else { asking = true }
    }
    private func create(ai: Bool) async {
        busy = true
        defer { busy = false }
        do {
            let code = try await store.create(plan, ai: ai)
            plan = TripPlan()
            store.tab = .trips; store.opened = code
        } catch { trouble = error.localizedDescription }
    }
}

/// Asked once, before anything is sent: who gets it and what (lib/ai-consent.js holds the answer).
struct AIPermission: View {
    var answer: (Bool) -> Void
    var body: some View {
        VStack(spacing: 14) {
            Image(systemName: "sparkles").font(.system(size: 34)).foregroundStyle(Color.amber).padding(.top, 26)
            Text("לתכנן עם AI?").font(.title2.bold())
            Text("היעד, הימים וכל מה שכתבתם על הטיול יישלחו ל-\u{2060}OpenAI, שמפעילה את ה-AI.").multilineTextAlignment(.center).foregroundStyle(Color.dim).fixedSize(horizontal: false, vertical: true)
            Link("מדיניות הפרטיות", destination: Site.root.appending(path: "privacy")).font(.subheadline).foregroundStyle(Color.amber)
            Spacer(minLength: 0)
            Button("מאשרים וממשיכים") { answer(true) }.buttonStyle(MainButton())
            Button("להמשיך בלי AI") { answer(false) }.buttonStyle(QuietButton())
        }.padding(20).frame(maxWidth: .infinity, maxHeight: .infinity).page()
    }
}

/// The day the trip leaves, for a new one and for one that is already planned.
struct DateSheet: View {
    @Environment(\.dismiss) private var dismiss
    var start: Day?
    var days: Int
    var done: (Day?) -> Void
    @State private var picked = Date.now

    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                DatePicker("יציאה", selection: $picked, in: Calendar.current.startOfDay(for: .now)..., displayedComponents: .date).datePickerStyle(.graphical).labelsHidden()
                Text("חוזרים ב\(Day(picked).adding(days - 1).text("EEEEdMMMM"))").foregroundStyle(Color.dim)
                Spacer(minLength: 0)
                Button("שמירה") { done(Day(picked)); dismiss() }.buttonStyle(MainButton())
                if start != nil { Button("בלי תאריך") { done(nil); dismiss() }.buttonStyle(QuietButton()) }
            }
            .padding(16).page().navigationTitle("מתי יוצאים?").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("סגירה") { dismiss() } } }
        }
        .onAppear { if let start, start >= .today { picked = Calendar.current.date(from: start.components) ?? .now } }
    }
}

/// Chips, as many to a line as fit.
struct Wrap: Layout {
    var spacing: CGFloat = 8
    private func lay(_ width: CGFloat, _ views: Subviews) -> (CGSize, [CGPoint]) {
        var at = CGPoint.zero, line: CGFloat = 0, widest: CGFloat = 0, out: [CGPoint] = []
        for v in views {
            let s = v.sizeThatFits(ProposedViewSize(width: width, height: nil))
            if at.x > 0, at.x + s.width > width { at = CGPoint(x: 0, y: at.y + line + spacing); line = 0 }
            out.append(at)
            at.x += s.width + spacing; line = max(line, s.height); widest = max(widest, at.x - spacing)
        }
        return (CGSize(width: widest, height: at.y + line), out)
    }
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let (size, _) = lay(proposal.width ?? .infinity, subviews)
        return CGSize(width: proposal.width ?? size.width, height: size.height)
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (v, p) in zip(subviews, lay(bounds.width, subviews).1) {
            v.place(at: CGPoint(x: bounds.minX + p.x, y: bounds.minY + p.y), proposal: ProposedViewSize(width: bounds.width, height: nil))
        }
    }
}
