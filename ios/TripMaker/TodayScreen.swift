import SwiftUI

struct TodayScreen: View {
    @Environment(AppStore.self) private var store
    @State private var path: [String] = []
    @State private var signIn = false
    @State private var lit: Int?

    var body: some View {
        NavigationStack(path: $path) {
            TimelineView(.everyMinute) { clock in
                let now = store.now(clock.date), day = Day(now)
                ScrollViewReader { reader in
                    ScrollView {
                        if let t = store.current(on: day) { underWay(t, day, now) }
                        else if let t = store.next(after: day) ?? store.undated { waiting(t, day) }
                        else { NoTrips(signIn: $signIn).containerRelativeFrame(.vertical) { h, _ in h * 0.9 } }
                    }
                    .refreshable { await store.refreshNow() }
                    // what scrolls away does not pass behind the clock
                    .safeAreaInset(edge: .top, spacing: 0) { Color.clear.frame(height: 0).background(Color.ink.ignoresSafeArea(edges: .top)) }
                    .onChange(of: store.aim, initial: true) {
                        guard let a = store.aim, store.tab == .today, store.current(on: day)?.shareCode == a.code else { return }
                        store.aim = nil; path = []
                        a.show($lit, reader)
                    }
                }
            }
            .page()
            .navigationDestination(for: String.self) { TripScreen(code: $0, home: .today) }
            .toolbar(.hidden, for: .navigationBar)
            .sheet(isPresented: $signIn) { SignInSheet() }
        }
    }

    private func underWay(_ t: TripSummary, _ day: Day, _ now: Date) -> some View {
        let n = t.dayNumber(on: day) ?? 1
        let d = store.details[t.shareCode]
        let stops = d?.stops(day: n) ?? []
        let c = Calendar.current.dateComponents([.hour, .minute], from: now)
        let minute = (c.hour ?? 0) * 60 + (c.minute ?? 0)
        let next = stops.first { ($0.minutes ?? -1) > minute }
        let current = TripDetail.underWay(stops, at: minute)
        return VStack(alignment: .leading, spacing: 18) {
            VStack(alignment: .leading, spacing: 4) {
                Text("התכנון של היום").font(.title3.bold()).foregroundStyle(Color.amber).accessibilityAddTraits(.isHeader)
                Text("\(day.text("EEEEdMMMM")) · יום \(n) מתוך \(t.length)").font(.subheadline).foregroundStyle(Color.dim)
                Text(t.dayName(n) ?? t.name).font(.largeTitle.bold())
            }.padding(.top, 14)
            if let next, let at = next.minutes { NextCard(stop: next, minutes: at - minute) }
            DayMap(stops: stops, title: t.dayName(n) ?? "יום \(n)")
            if d == nil { ProgressView().frame(maxWidth: .infinity) }
            else if stops.isEmpty { Text("יום פנוי").font(.headline).foregroundStyle(Color.dim) }
            VStack(spacing: 0) {
                ForEach(stops) { s in
                    StopRow(stop: s, code: t.shareCode, place: t.destination, isNow: s.id == current?.id, isNext: s.id == next?.id,
                            isPast: next != nil && s.id != current?.id ? (s.minutes ?? 9999) < (next!.minutes ?? 0) && s.minutes != nil && s.minutes! < minute - 60 : false,
                            isLast: s.id == stops.last?.id, isLit: s.id == lit).id(StopRow.mark(s.id))
                }
            }
            if let h = d?.hotel(night: n) { HotelRow(hotel: h) }
            Button("כל הטיול") { path = [t.shareCode] }.buttonStyle(QuietButton())
        }.padding(16)
    }

    private func waiting(_ t: TripSummary, _ day: Day) -> some View {
        let d = store.details[t.shareCode]
        return VStack(alignment: .leading, spacing: 18) {
            Button { path = [t.shareCode] } label: {
                Color.clear.frame(height: 380).overlay { Cover(trip: t) }.clipped()
                    .overlay(LinearGradient(colors: [.clear, .black.opacity(0.85)], startPoint: .center, endPoint: .bottom))
                    .overlay(alignment: .bottomLeading) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(t.start.map { Say.ahead(day.days(to: $0)) } ?? "מתי נוסעים?").font(.system(size: 44, weight: .heavy)).lineLimit(1).minimumScaleFactor(0.6).foregroundStyle(Color.amber)
                            Text(t.name).font(.title2.bold()).lineLimit(2).multilineTextAlignment(.leading)
                            Text(TripCard.line(t)).font(.subheadline).foregroundStyle(.white.opacity(0.85))
                        }.foregroundStyle(.white).padding(20)
                    }
                    .clipShape(.rect(cornerRadius: 28)).contentShape(.rect)
            }.buttonStyle(.plain)
            if let first = d?.stops(day: 1).prefix(3), !first.isEmpty {
                Text("היום הראשון").font(.title3.bold())
                VStack(spacing: 0) { ForEach(first) { s in StopRow(stop: s, code: t.shareCode, place: t.destination, isLast: s.id == first.last?.id) } }
            }
        }.padding(16)
    }
}

struct NextCard: View {
    let stop: Stop
    let minutes: Int
    var body: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 3) {
                Text("הבא בתור").font(.footnote.weight(.semibold)).opacity(0.75)
                Text(stop.title).font(.title3.bold()).lineLimit(3)
                if let l = StopRow.travel(stop) { Text(l).font(.subheadline).opacity(0.85) }
            }
            Spacer(minLength: 0)
            VStack(spacing: 0) {
                Text(stop.hour ?? "").font(.title2.monospacedDigit().bold())
                Text(left).font(.footnote).opacity(0.8)
            }.fixedSize()
        }
        .foregroundStyle(Color.onAmber).padding(18)
        .background(LinearGradient(colors: [.amber, .amberDeep], startPoint: .topLeading, endPoint: .bottomTrailing), in: .rect(cornerRadius: 22))
        .accessibilityElement(children: .combine)
    }
    private var left: String {
        if minutes < 60 { return minutes == 1 ? "עוד דקה" : "עוד \(minutes) דק׳" }
        let h = minutes / 60, m = minutes % 60
        return "עוד " + (h == 1 ? "שעה" : h == 2 ? "שעתיים" : "\(h) שעות") + (m >= 10 && h < 3 ? " ו-\(m) דק׳" : "")
    }
}
