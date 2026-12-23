import SwiftUI

struct TripsScreen: View {
    @Environment(AppStore.self) private var store
    @State private var path: [String] = []
    @State private var signIn = false

    var body: some View {
        let today = Day.today
        let ahead = store.trips.filter { !$0.isBehind(on: today) }.sorted { ($0.start ?? Day(y: 9999, m: 1, d: 1)) < ($1.start ?? Day(y: 9999, m: 1, d: 1)) }
        let behind = store.trips.filter { $0.isBehind(on: today) }.sorted { $0.start! > $1.start! }
        NavigationStack(path: $path) {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 14) {
                    ForEach(ahead) { t in NavigationLink(value: t.shareCode) { TripCard(trip: t) }.buttonStyle(.plain) }
                    if !behind.isEmpty {
                        Text("היו").font(.title3.bold()).padding(.top, 10)
                        ForEach(behind) { t in NavigationLink(value: t.shareCode) { TripCard(trip: t, small: true) }.buttonStyle(.plain) }
                    }
                    if store.trips.isEmpty {
                        if store.loading { ProgressView().frame(maxWidth: .infinity).padding(.top, 120) }
                        else { NoTrips(signIn: $signIn).containerRelativeFrame(.vertical) { h, _ in h * 0.8 } }
                    }
                }.padding(16)
            }
            .page().navigationTitle("הטיולים שלי")
            .refreshable { await store.refreshNow() }
            .navigationDestination(for: String.self) { TripScreen(code: $0) }
            .onChange(of: store.opened, initial: true) { if let c = store.opened { path = [c]; store.opened = nil } }
            .sheet(isPresented: $signIn) { SignInSheet() }
        }
    }
}

struct NoTrips: View {
    @Environment(AppStore.self) private var store
    @Binding var signIn: Bool
    var body: some View {
        VStack(spacing: 14) {
            Image(systemName: "map.fill").font(.system(size: 44)).foregroundStyle(Color.amber)
            Text("לאן נוסעים?").font(.title2.bold())
            Button("לתכנן טיול") { store.tab = .new }.buttonStyle(MainButton())
            if store.person == nil || store.person?.guest == true {
                Button("יש לי כבר טיולים, כניסה") { signIn = true }.buttonStyle(QuietButton())
            }
        }.padding(20)
    }
}

struct TripCard: View {
    let trip: TripSummary
    var small = false

    var body: some View {
        Color.clear.frame(height: small ? 110 : 190).overlay { Cover(trip: trip) }.clipped()
            .overlay(LinearGradient(colors: [.clear, .black.opacity(0.78)], startPoint: .center, endPoint: .bottom))
            .overlay(alignment: .bottomLeading) {
                VStack(alignment: .leading, spacing: 3) {
                    Text(trip.name).font(small ? .headline : .title3.bold()).lineLimit(2).multilineTextAlignment(.leading)
                    Text(TripCard.line(trip)).font(.subheadline).foregroundStyle(.white.opacity(0.85))
                }.foregroundStyle(.white).padding(14)
            }
            .overlay(alignment: .topLeading) {
                if let tag = tag { Text(tag).font(.footnote.weight(.semibold)).foregroundStyle(Color.onAmber).padding(.horizontal, 10).padding(.vertical, 5).background(Color.amber, in: .capsule).padding(12) }
            }
            .clipShape(.rect(cornerRadius: 22)).contentShape(.rect)
            .accessibilityElement(children: .combine)
    }
    private var tag: String? {
        if trip.isDraft == true { return "בתכנון" }
        let today = Day.today
        if trip.isUnderWay(on: today) { return "עכשיו" }
        guard let n = trip.start.map({ today.days(to: $0) }), n > 0, n <= 60 else { return nil }
        return Say.ahead(n)
    }
    static func line(_ t: TripSummary) -> String {
        guard let a = t.start, let b = t.end else { return Say.days(t.length) }
        if a == b { return a.text("dMMMM") }
        return a.m == b.m && a.y == b.y ? "\u{2066}\(a.d)–\(b.d)\u{2069} ב\(b.text("MMMM"))" : "\(a.text("dMMMM")) – \(b.text("dMMMM"))"
    }
}
