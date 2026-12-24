import SwiftUI
import MapKit

struct TripScreen: View {
    @Environment(AppStore.self) private var store
    let code: String
    @State private var day = 1
    @State private var placed = false
    @State private var editing = false
    @State private var looked = false
    @State private var shown: URL?
    @State private var files: [URL] = []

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
        .task { await store.loadTrip(code); looked = true }
        .onAppear {
            files = store.files(code)
            #if DEBUG
            if store.isDemo, Demo.screen == "edit", !placed { editing = true }
            if store.isDemo, code == Demo.undated { day = Demo.day }
            #endif
        }
        .toolbar {
            ToolbarItemGroup(placement: .topBarTrailing) {
                ShareLink(item: Site.trip(code)) { Image(systemName: "square.and.arrow.up") }.accessibilityLabel("שיתוף הטיול")
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .navigationDestination(isPresented: $editing) {
            WebScreen(url: Site.trip(code)).navigationTitle(store.details[code]?.trip.name ?? "").navigationBarTitleDisplayMode(.inline)
                .toolbar(.hidden, for: .tabBar)
                .onDisappear { Task { await store.loadTrip(code) } }
        }
        .sheet(item: $shown) { FilePreview(url: $0).ignoresSafeArea() }
    }

    private func content(_ d: TripDetail) -> some View {
        let t = d.trip, stops = d.stops(day: day)
        return ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Color.clear.frame(height: 210).overlay { Cover(trip: t) }.clipped()
                    .overlay(LinearGradient(colors: [.clear, .black.opacity(0.8)], startPoint: .center, endPoint: .bottom))
                    .overlay(alignment: .bottomLeading) {
                        VStack(alignment: .leading, spacing: 3) {
                            Text(t.name).font(.title2.bold())
                            Text(TripCard.line(t)).font(.subheadline).foregroundStyle(.white.opacity(0.85))
                        }.foregroundStyle(.white).padding(16)
                    }
                    .clipShape(.rect(cornerRadius: 24))
                Button { editing = true } label: { Label("עריכה, צ'אט והמלצות", systemImage: "wand.and.stars") }.buttonStyle(QuietButton())
                if t.length > 1 { days(t) }
                VStack(alignment: .leading, spacing: 3) {
                    if let s = t.start { Text(s.adding(day - 1).text("EEEEdMMMM")).font(.subheadline).foregroundStyle(Color.dim) }
                    Text(t.dayName(day) ?? "יום \(day)").font(.title3.bold())
                }
                DayMap(stops: stops).id(day)
                if stops.isEmpty { Text("עוד אין תחנות ביום הזה").foregroundStyle(Color.dim) }
                VStack(spacing: 0) { ForEach(stops) { s in StopRow(stop: s, code: code, place: t.destination, isLast: s.id == stops.last?.id) } }
                if let h = d.hotel(night: day) { HotelRow(hotel: h) }
                if !files.isEmpty { mine }
            }.padding(16)
        }
        .onAppear {
            guard !placed else { return }
            placed = true
            if let n = t.dayNumber(on: .today), (1...t.length).contains(n) { day = n }
        }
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

    private var mine: some View {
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

/// the day at a glance; no map at all beats an empty grid when there is no signal
struct DayMap: View {
    @Environment(AppStore.self) private var store
    let stops: [Stop]
    var body: some View {
        let pins = stops.filter { $0.lat != nil && $0.lon != nil }
        if store.online, !pins.isEmpty {
            Map(initialPosition: region(pins), interactionModes: [.pan, .zoom]) {
                ForEach(Array(pins.enumerated()), id: \.element.id) { i, s in
                    Annotation(s.title, coordinate: CLLocationCoordinate2D(latitude: s.lat!, longitude: s.lon!)) {
                        Text("\(i + 1)").font(.footnote.bold()).foregroundStyle(Color.onAmber).frame(width: 28, height: 28)
                            .background(Color.amber, in: .circle).overlay(Circle().strokeBorder(.white.opacity(0.9), lineWidth: 2))
                    }.annotationTitles(.hidden)
                }
            }
            .mapStyle(.standard(pointsOfInterest: .excludingAll))
            .frame(height: 210).clipShape(.rect(cornerRadius: 20))
        }
    }
    private func region(_ pins: [Stop]) -> MapCameraPosition {
        let a = pins.map { $0.lat! }, o = pins.map { $0.lon! }
        return .region(MKCoordinateRegion(center: .init(latitude: (a.min()! + a.max()!) / 2, longitude: (o.min()! + o.max()!) / 2),
                                          span: .init(latitudeDelta: max((a.max()! - a.min()!) * 1.9, 0.01), longitudeDelta: max((o.max()! - o.min()!) * 1.7, 0.01))))
    }
}
