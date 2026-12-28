import SwiftUI
import StoreKit
import EventKitUI

struct TripScreen: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Environment(\.requestReview) private var requestReview
    let code: String
    var home = AppStore.Tab.trips // the tab it was opened in
    @State private var day = 1
    @State private var placed = false
    @State private var editing = false
    @State private var looked = false
    @State private var shown: URL?
    @State private var files: [URL] = []
    @State private var stop: Stop?
    @State private var adding = false
    @State private var dating = false
    @State private var calendar = false
    @State private var signIn = false
    @State private var sharing: URL?
    @State private var trouble: String?
    @State private var asking = false
    @State private var leaving = false
    @State private var reporting = false
    @State private var lit: Int?

    var body: some View {
        Group {
            if let d = store.details[code] { content(d) }
            else if looked {
                VStack(spacing: 14) {
                    Text(store.online ? "הטיול לא נמצא" : "הטיול הזה עוד לא נשמר בטלפון").font(.headline)
                    if store.online { Button("לפתוח באתר") { editing = true }.buttonStyle(QuietButton()).frame(width: 200) }
                }.frame(maxWidth: .infinity, maxHeight: .infinity)
            } else { ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity) }
        }
        .page()
        .task { await store.loadTrip(code); looked = true; await rate() }
        .onAppear {
            files = store.files(code)
            #if DEBUG
            if store.isDemo, Demo.screen == "edit", !placed { editing = true }
            if store.isDemo, code == Demo.undated { day = Demo.day }
            if store.isDemo, Demo.screen == "stop", !placed { stop = store.details[code]?.items.first { $0.id == 5 } }
            if store.isDemo, Demo.screen == "add", !placed { adding = true }
            if store.isDemo, Demo.screen == "dates", !placed { dating = true }
            #endif
        }
        .toolbar {
            ToolbarItemGroup(placement: .topBarTrailing) {
                if let d = store.details[code], !d.items.isEmpty || d.trip.isDraft != true {
                    Button { share(d.trip) } label: { Image(systemName: "square.and.arrow.up") }.accessibilityLabel("שיתוף הטיול")
                    Menu {
                            if d.canEdit == true { Button("תאריכים", systemImage: "calendar") { dating = true } }
                            if d.trip.start != nil { Button("הוספה ליומן", systemImage: "calendar.badge.plus") { calendar = true } }
                            Button("דיווח על תוכן", systemImage: "flag") { reporting = true }
                            if mine(d) { Button("מחיקת הטיול", systemImage: "trash", role: .destructive) { leaving = true } }
                        } label: { Image(systemName: "ellipsis.circle") }.accessibilityLabel("עוד")
                }
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .navigationDestination(isPresented: $editing) {
            WebScreen(url: Site.trip(code)).navigationTitle(store.details[code]?.trip.name ?? "").navigationBarTitleDisplayMode(.inline)
                .toolbar(.hidden, for: .tabBar)
                .onDisappear { Task { await store.loadTrip(code) } }
        }
        .sheet(item: $shown) { FilePreview(url: $0).ignoresSafeArea() }
        .sheet(item: $stop) { StopSheet(code: code, stop: $0) }
        .sheet(isPresented: $asking) { AIPermission { ok in asking = false; if ok { Task { await doing { try await store.setAI(true); store.build(code) } } } }.presentationDetents([.medium]) }
        .sheet(isPresented: $adding) { StopSheet(code: code, day: day) }
        .sheet(isPresented: $dating) {
            let t = store.details[code]?.trip
            DateSheet(start: t?.start, days: t?.length ?? 1) { d in Task { await doing { try await store.setStart(d, of: code) } } }
        }
        .sheet(isPresented: $reporting) { SupportSheet(kind: "ai", code: code) }
        .sheet(isPresented: $calendar) { if let t = store.details[code]?.trip { CalendarSheet(trip: t).ignoresSafeArea() } }
        .sheet(isPresented: $signIn) { SignInSheet(joining: true) { _, _ in Task { await opened() } } }
        .sheet(item: $sharing) { ShareSheet(items: [$0]).presentationDetents([.medium, .large]) }
        .confirmationDialog("למחוק את הטיול? אי אפשר לשחזר", isPresented: $leaving, titleVisibility: .visible) {
            Button("מחיקה", role: .destructive) { Task { await doing { try await store.delete(trip: code); dismiss() } } }
            Button("ביטול", role: .cancel) {}
        }
        .alert(trouble ?? "", isPresented: Binding(get: { trouble != nil }, set: { if !$0 { trouble = nil } })) { Button("אישור") {} }
    }

    // MARK: sharing, and what else is asked of the site

    private func mine(_ d: TripDetail) -> Bool { store.trips.first { $0.shareCode == code }?.isMine ?? (d.trip.isDraft == true && d.canEdit == true) }

    /// a plan of one's own opens to others once it belongs to an account
    private func share(_ t: TripSummary) {
        if t.isDraft != true { sharing = Site.trip(code) }
        else if store.person?.guest ?? true { signIn = true }
        else { Task { await opened() } }
    }
    private func opened() async { await doing { try await store.publish(code); sharing = Site.trip(code) } }
    private func doing(_ work: () async throws -> Void) async {
        do { try await work() } catch { trouble = error.localizedDescription }
    }

    /// Apple's own question, once: after a trip was looked at on three different days
    private func rate() async {
        guard !store.isDemo, let d = store.details[code], !d.items.isEmpty, !UserDefaults.standard.bool(forKey: "rated") else { return }
        var seen = Set(UserDefaults.standard.stringArray(forKey: "days_seen") ?? [])
        seen.insert(Day.today.iso)
        UserDefaults.standard.set(Array(seen), forKey: "days_seen")
        guard seen.count >= 3, trouble == nil, store.building.isEmpty else { return }
        try? await Task.sleep(for: .seconds(4))
        guard !Task.isCancelled, stop == nil, !adding, !dating, !editing, sharing == nil else { return }
        UserDefaults.standard.set(true, forKey: "rated")
        requestReview()
    }

    private func content(_ d: TripDetail) -> some View {
        let t = d.trip
        return ScrollViewReader { reader in ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Color.clear.frame(height: 210).overlay { Cover(trip: t) }.clipped()
                    .overlay(LinearGradient(colors: [.clear, .black.opacity(0.8)], startPoint: .center, endPoint: .bottom))
                    .overlay(alignment: .bottomLeading) {
                        VStack(alignment: .leading, spacing: 3) {
                            Text(t.name).font(.title2.bold()).lineLimit(2).multilineTextAlignment(.leading)
                            Text(TripCard.line(t)).font(.subheadline).foregroundStyle(.white.opacity(0.85))
                        }.foregroundStyle(.white).padding(16)
                    }
                    .clipShape(.rect(cornerRadius: 24))
                if d.items.isEmpty, d.canEdit == true, t.isDraft == true { BuildCard(trip: t, state: store.building[code]) { if store.person?.aiOk == true { store.build(code) } else { asking = true } } }
                if !d.items.isEmpty { Button { editing = true } label: { Label("צ'אט, מלונות והמלצות", systemImage: "wand.and.stars") }.buttonStyle(QuietButton()) }
                if store.building[code] != .running || !d.items.isEmpty { route(d) }
            }.padding(16)
        }
        .onAppear {
            guard !placed else { return }
            placed = true
            if let n = t.dayNumber(on: .today), (1...t.length).contains(n) { day = n }
        }
        .onChange(of: store.aim, initial: true) {
            guard let a = store.aim, a.code == code, home == .trips, store.tab == .trips else { return }
            store.aim = nil; editing = false; placed = true
            day = min(max(a.day, 1), t.length)
            a.show($lit, reader)
        } }
    }

    @ViewBuilder private func route(_ d: TripDetail) -> some View {
        let t = d.trip, stops = d.stops(day: day)
        if t.length > 1 { days(t) }
        VStack(alignment: .leading, spacing: 3) {
            if let s = t.start { Text(s.adding(day - 1).text("EEEEdMMMM")).font(.subheadline).foregroundStyle(Color.dim) }
            Text(t.dayName(day) ?? "יום \(day)").font(.title3.bold())
        }
        DayMap(stops: stops, title: t.dayName(day) ?? "יום \(day)")
        if stops.isEmpty {
            if store.building[code] == .running { HStack(spacing: 10) { ProgressView(); Text("היום הזה עוד נבנה").foregroundStyle(Color.dim) } }
            else {
                if case .failed(let why) = store.building[code], !d.items.isEmpty { Text(why) }
                Text("עוד אין תחנות ביום הזה").foregroundStyle(Color.dim)
                if d.canEdit == true, t.isDraft == true, t.length > 10, !d.items.isEmpty { Button("לבנות את שאר הימים") { store.build(code) }.buttonStyle(QuietButton()) }
            }
        }
        VStack(spacing: 0) { ForEach(stops) { s in StopRow(stop: s, code: code, place: t.destination, isLast: s.id == stops.last?.id, isLit: s.id == lit, edit: d.canEdit == true ? { stop = s } : nil).id(StopRow.mark(s.id)) } }
        if d.canEdit == true { Button { adding = true } label: { Label("תחנה חדשה", systemImage: "plus") }.buttonStyle(QuietButton()) }
        if let h = d.hotel(night: day) { HotelRow(hotel: h) }
        if !files.isEmpty { kept }
    }

    private func days(_ t: TripSummary) -> some View {
        ScrollViewReader { reader in
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(1...t.length, id: \.self) { n in
                        Button { withAnimation(.snappy) { day = n } } label: {
                            VStack(spacing: 1) {
                                Text(t.start.map { $0.adding(n - 1).text("EEE") } ?? "יום").font(.caption)
                                Text(t.start.map { "\($0.adding(n - 1).d)" } ?? "\(n)").font(.headline.monospacedDigit())
                            }
                            .foregroundStyle(day == n ? Color.onAmber : Color.paper)
                            .frame(minWidth: 52, minHeight: 54)
                            .background(day == n ? Color.amber : Color.card, in: .rect(cornerRadius: 16))
                        }.buttonStyle(.plain).id(n)
                            .accessibilityLabel("יום \(n)").accessibilityAddTraits(day == n ? .isSelected : [])
                    }
                }
            }
            .onAppear { reader.scrollTo(day, anchor: .center) }
            .onChange(of: day) { withAnimation { reader.scrollTo(day, anchor: .center) } }
        }
        .sensoryFeedback(.selection, trigger: day)
    }

    private var kept: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("שמור בטלפון הזה").font(.title3.bold())
            ForEach(files, id: \.self) { f in
                Button { shown = f } label: {
                    HStack { Image(systemName: "doc.fill").foregroundStyle(Color.amber); Text(f.lastPathComponent).lineLimit(1); Spacer() }
                        .padding(14).frame(minHeight: 50).cardBack(16)
                }.buttonStyle(.plain)
                    .contextMenu { Button("מחיקה", systemImage: "trash", role: .destructive) { store.remove(f); files = store.files(code) } }
            }
        }
    }
}

/// The route on its way, or the button that starts it.
struct BuildCard: View {
    let trip: TripSummary
    let state: AppStore.Building?
    var start: () -> Void
    @State private var at = 0
    private static let steps = ["בוחרים אזורים לכל יום", "מחפשים מקומות", "בודקים מיקומים ושעות", "מסדרים את הימים"]

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            if state == .running {
                HStack(spacing: 12) { ProgressView().tint(Color.amber); Text("בונים את המסלול").font(.title3.bold()) }
                ForEach(Array(Self.steps.enumerated()), id: \.offset) { i, s in
                    HStack(spacing: 10) {
                        Image(systemName: i < at ? "checkmark.circle.fill" : i == at ? "circle.dotted" : "circle").foregroundStyle(i <= at ? Color.amber : Color.dim.opacity(0.5))
                        Text(s).foregroundStyle(i <= at ? Color.paper : Color.dim)
                    }
                }
            } else {
                if case .failed(let why) = state { Text(why).foregroundStyle(Color.paper) }
                Button { start() } label: { Label("לבנות מסלול עם AI", systemImage: "sparkles") }.buttonStyle(MainButton())
            }
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).cardBack()
        .task(id: state) {
            guard state == .running else { return }
            at = 0
            // the last one stays open until the route is really here
            for pause in [6, 12, 16] { try? await Task.sleep(for: .seconds(pause)); if Task.isCancelled { return }; withAnimation { at += 1 } }
        }
    }
}

struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: items, applicationActivities: nil) }
    func updateUIViewController(_ c: UIActivityViewController, context: Context) {}
}

/// The trip's days in the phone's own calendar. The system's sheet adds it, so the app never
/// sees the calendar and asks for nothing.
struct CalendarSheet: UIViewControllerRepresentable {
    @Environment(\.dismiss) private var dismiss
    let trip: TripSummary
    func makeUIViewController(context: Context) -> EKEventEditViewController {
        let shop = EKEventStore(), e = EKEvent(eventStore: shop)
        e.title = trip.name; e.isAllDay = true; e.url = Site.trip(trip.shareCode)
        if let a = trip.start, let b = trip.end { e.startDate = Calendar.current.date(from: a.components); e.endDate = Calendar.current.date(from: b.components) }
        let c = EKEventEditViewController()
        c.eventStore = shop; c.event = e; c.editViewDelegate = context.coordinator
        return c
    }
    func updateUIViewController(_ c: EKEventEditViewController, context: Context) {}
    func makeCoordinator() -> Done { Done { dismiss() } }
    final class Done: NSObject, EKEventEditViewDelegate {
        let close: () -> Void
        init(_ close: @escaping () -> Void) { self.close = close }
        func eventEditViewController(_ c: EKEventEditViewController, didCompleteWith a: EKEventEditViewAction) { close() }
    }
}

struct HotelRow: View {
    let hotel: Hotel
    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "bed.double.fill").foregroundStyle(Color.amber)
            VStack(alignment: .leading, spacing: 1) { Text("ישנים ב").font(.footnote).foregroundStyle(Color.dim); Text(hotel.name).font(.headline) }
            Spacer()
        }.padding(14).cardBack(16)
    }
}

extension AppStore.Aim {
    /// brings the stop to the middle of the screen and lights it for a moment
    @MainActor func show(_ lit: Binding<Int?>, _ reader: ScrollViewProxy) {
        Task {
            try? await Task.sleep(for: .milliseconds(350)) // the day it is on is laid out first
            withAnimation(.snappy) { lit.wrappedValue = id; reader.scrollTo(StopRow.mark(id), anchor: .center) }
            try? await Task.sleep(for: .seconds(1.6))
            withAnimation(.easeOut(duration: 0.6)) { if lit.wrappedValue == id { lit.wrappedValue = nil } }
        }
    }
}
