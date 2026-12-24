import SwiftUI
import MapKit

/// A stop, new or already on the route: what, when, which day. A real place is offered as the
/// name is typed, so that it lands on the map.
struct StopSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let code: String
    var stop: Stop?
    var day = 1
    @State private var title = ""
    @State private var note = ""
    @State private var on = 1
    @State private var timed = false
    @State private var time = Date.now
    @State private var spot: MKMapItem?
    @State private var finder = PlaceFinder()
    @State private var busy = false
    @State private var trouble: String?
    @FocusState private var naming: Bool

    var body: some View {
        let trip = store.details[code]?.trip
        NavigationStack {
            Form {
                Section {
                    TextField("מה בתוכנית?", text: $title, axis: .vertical).font(.headline).focused($naming)
                    if naming, spot == nil {
                        ForEach(finder.found, id: \.self) { f in
                            Button { Task { await take(f) } } label: {
                                VStack(alignment: .leading, spacing: 1) {
                                    Text(f.title).foregroundStyle(Color.paper)
                                    if !f.subtitle.isEmpty { Text(f.subtitle).font(.footnote).foregroundStyle(Color.dim).lineLimit(1) }
                                }
                            }
                        }
                    }
                }.listRowBackground(Color.card)
                Section {
                    if let t = trip, t.length > 1 {
                        Picker("יום", selection: $on) {
                            ForEach(1...t.length, id: \.self) { n in Text(t.start.map { "יום \(n), \($0.adding(n - 1).text("EEEdMMM"))" } ?? "יום \(n)").tag(n) }
                        }
                    }
                    Toggle("שעה", isOn: $timed.animation())
                    if timed { DatePicker("מתי", selection: $time, displayedComponents: .hourAndMinute) }
                }.tint(Color.amberDeep).listRowBackground(Color.card)
                Section { TextField("הערה", text: $note, axis: .vertical).lineLimit(2...6) }.listRowBackground(Color.card)
                if let trouble { Text(trouble).font(.footnote).foregroundStyle(Color.amber).listRowBackground(Color.clear) }
                if stop != nil {
                    Section { Button("להסיר מהמסלול", role: .destructive) { Task { await go { try await store.remove(stop: stop!.id, from: code) } } }.foregroundStyle(.red) }.listRowBackground(Color.card)
                }
            }
            .scrollContentBackground(.hidden).page()
            .navigationTitle(stop == nil ? "תחנה חדשה" : "עריכת תחנה").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("ביטול") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    if busy { ProgressView() } else { Button("שמירה") { Task { await go { try await store.save(fields, stop: stop?.id, in: code) } } }.disabled(title.trimmingCharacters(in: .whitespaces).isEmpty) }
                }
            }
        }
        .interactiveDismissDisabled(busy)
        .onAppear {
            on = stop?.dayNumber ?? day
            title = stop?.title ?? ""; note = stop?.note ?? ""
            let m = stop?.minutes
            timed = m != nil
            time = Calendar.current.date(bySettingHour: (m ?? 600) / 60, minute: (m ?? 600) % 60, second: 0, of: .now) ?? .now
            finder.around(store.details[code]?.items ?? [])
            if stop == nil { naming = true }
        }
        .onChange(of: title) { if title != spot?.name { spot = nil; if naming { finder.look(title) } } }
    }

    private var fields: [String: Any] {
        let c = Calendar.current.dateComponents([.hour, .minute], from: time)
        var f: [String: Any] = ["title": title.trimmingCharacters(in: .whitespacesAndNewlines), "note": note.trimmingCharacters(in: .whitespacesAndNewlines), "day_number": on,
                                "time_label": timed ? String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0) as Any : NSNull()]
        if let spot {
            f["lat"] = spot.placemark.coordinate.latitude; f["lon"] = spot.placemark.coordinate.longitude
            f["place_query"] = [spot.name, spot.placemark.locality].compactMap { $0 }.joined(separator: " ")
        }
        return f
    }
    private func take(_ f: MKLocalSearchCompletion) async {
        naming = false
        title = f.title
        guard let item = try? await MKLocalSearch(request: .init(completion: f)).start().mapItems.first else { return }
        spot = item
        if let n = item.name { title = n }
    }
    private func go(_ work: () async throws -> Void) async {
        busy = true; trouble = nil
        defer { busy = false }
        do { try await work(); dismiss() } catch { trouble = error.localizedDescription }
    }
}

/// Apple's own place search, near the trip.
@MainActor @Observable
final class PlaceFinder: NSObject, MKLocalSearchCompleterDelegate {
    private(set) var found: [MKLocalSearchCompletion] = []
    @ObservationIgnored private let completer = MKLocalSearchCompleter()

    override init() { super.init(); completer.delegate = self; completer.resultTypes = [.pointOfInterest, .address] }
    func around(_ stops: [Stop]) {
        let pins = stops.compactMap(MapPin.init).map { CLLocationCoordinate2D(latitude: $0.lat, longitude: $0.lon) }
        if !pins.isEmpty { completer.region = MKCoordinateRegion(Framing.rect(pins).insetBy(dx: -200_000, dy: -200_000)) }
    }
    func look(_ text: String) {
        let t = text.trimmingCharacters(in: .whitespaces)
        if t.count < 2 { found = []; completer.cancel() } else { completer.queryFragment = t }
    }
    nonisolated func completerDidUpdateResults(_ c: MKLocalSearchCompleter) { MainActor.assumeIsolated { found = Array(completer.results.prefix(4)) } }
    nonisolated func completer(_ c: MKLocalSearchCompleter, didFailWithError e: Error) { MainActor.assumeIsolated { found = [] } }
}
