import SwiftUI
import MapKit

/// the day at a glance; no map at all beats an empty grid when there is no signal. On the
/// page it is a picture: a finger that scrolls past does not drag it out of place. A tap opens
/// it whole, to move and zoom.
struct DayMap: View {
    @Environment(AppStore.self) private var store
    let stops: [Stop]
    let title: String
    @State private var whole = false

    var body: some View {
        let pins = stops.compactMap(MapPin.init)
        if store.online, !pins.isEmpty {
            Button { whole = true } label: {
                PinMap(pins: pins).allowsHitTesting(false).frame(height: 210)
                    .overlay(alignment: .topTrailing) {
                        Image(systemName: "arrow.up.left.and.arrow.down.right").font(.footnote.weight(.semibold)).foregroundStyle(Color.paper)
                            .frame(width: 32, height: 32).background(Color.ink.opacity(0.75), in: .circle).padding(10)
                    }
                    .clipShape(.rect(cornerRadius: 20)).contentShape(.rect)
            }
            .buttonStyle(.plain).accessibilityLabel("מפת היום")
            .sheet(isPresented: $whole) {
                NavigationStack {
                    PinMap(pins: pins, live: true).ignoresSafeArea(edges: .bottom)
                        .navigationTitle(title).navigationBarTitleDisplayMode(.inline)
                        .toolbar { ToolbarItem(placement: .cancellationAction) { Button("סגירה") { whole = false } } }
                        .page()
                }
                .presentationBackground(Color.ink)
            }
            #if DEBUG
            .onAppear { if store.isDemo, ["map", "romemap", "widemap"].contains(Demo.screen) { whole = true } }
            #endif
        }
    }
}

struct MapPin: Equatable {
    let title: String, lat: Double, lon: Double
    var at: CLLocationCoordinate2D { .init(latitude: lat, longitude: lon) }
}
extension MapPin {
    init?(_ s: Stop) {
        guard let a = s.lat, let b = s.lon, abs(a) < 85, abs(b) <= 180, a != 0 || b != 0 else { return nil }
        self.init(title: s.title, lat: a, lon: b)
    }
}

/// Which part of the world a day's map shows.
enum Framing {
    /// all the stops, but for one that is far from where the day happens (a flight's airport
    /// at home, a wrong pin): it stays on the map, and does not shrink the rest to a dot
    static func near(_ c: [CLLocationCoordinate2D]) -> [CLLocationCoordinate2D] {
        guard c.count > 2 else { return c }
        func middle(_ v: [Double]) -> Double { v.sorted()[(v.count - 1) / 2] }
        let heart = CLLocation(latitude: middle(c.map(\.latitude)), longitude: middle(c.map(\.longitude)))
        let away = c.map { heart.distance(from: CLLocation(latitude: $0.latitude, longitude: $0.longitude)) }
        let limit = max(60_000, middle(away) * 8)
        let kept = zip(c, away).filter { $0.1 <= limit }.map(\.0)
        return (c.count - kept.count) * 3 <= c.count ? kept : c
    }
    /// never closer than a kilometre or so, so that one stop has its streets around it
    static func rect(_ all: [CLLocationCoordinate2D]) -> MKMapRect {
        let p = near(all).map(MKMapPoint.init), x = p.map(\.x), y = p.map(\.y)
        guard let x0 = x.min(), let x1 = x.max(), let y0 = y.min(), let y1 = y.max() else { return .world }
        let least = 700 * MKMapPointsPerMeterAtLatitude(MKMapPoint(x: x0, y: (y0 + y1) / 2).coordinate.latitude)
        let w = max(x1 - x0, least), h = max(y1 - y0, least)
        return MKMapRect(x: (x0 + x1 - w) / 2, y: (y0 + y1 - h) / 2, width: w, height: h)
    }
}

struct PinMap: UIViewRepresentable {
    let pins: [MapPin]
    var live = false
    func makeUIView(context: Context) -> FramedMap { FramedMap(live: live) }
    func updateUIView(_ v: FramedMap, context: Context) { v.show(pins) }
}

/// MapKit's own view, for a frame that is ours to set: SwiftUI's Map takes a first region and
/// is then on its own, and a real phone showed a day in Cologne as half of the Rhineland with
/// the stops under its edge (Dec 24). This one is framed when it has its size, again when the
/// size or the stops change, and the bars of the screen around it do not count.
final class FramedMap: UIView, MKMapViewDelegate {
    let map = MKMapView()
    private var pins: [MapPin] = []
    private var framedAt = CGSize.zero
    private let live: Bool

    init(live: Bool = false) {
        self.live = live
        super.init(frame: .zero)
        map.isUserInteractionEnabled = live
        let look = MKStandardMapConfiguration()
        look.pointOfInterestFilter = .excludingAll
        map.preferredConfiguration = look
        map.overrideUserInterfaceStyle = .dark
        map.isRotateEnabled = false; map.isPitchEnabled = false
        map.insetsLayoutMarginsFromSafeArea = false
        map.preservesSuperviewLayoutMargins = false
        map.layoutMargins = .init(top: 8, left: 8, bottom: 8, right: 8)
        map.delegate = self
        addSubview(map)
    }
    required init?(coder: NSCoder) { nil }

    func show(_ new: [MapPin]) {
        guard new != pins else { return }
        let moving = !pins.isEmpty && window != nil
        pins = new
        map.removeAnnotations(map.annotations)
        map.addAnnotations(new.enumerated().map { Numbered($0.offset + 1, $0.element) })
        reframe(animated: moving)
    }
    override func layoutSubviews() {
        super.layoutSubviews()
        map.frame = bounds
        if bounds.size != framedAt { reframe(animated: false) }
    }
    private func reframe(animated: Bool) {
        guard bounds.width > 100, bounds.height > 100, !pins.isEmpty else { return }
        map.frame = bounds
        framedAt = bounds.size
        map.setVisibleMapRect(Framing.rect(pins.map(\.at)), edgePadding: .init(top: 34, left: 34, bottom: live ? 70 : 44, right: 34), animated: animated)
    }

    func mapView(_ m: MKMapView, viewFor a: any MKAnnotation) -> MKAnnotationView? {
        guard let a = a as? Numbered else { return nil }
        let v = m.dequeueReusableAnnotationView(withIdentifier: "stop") as? NumberView ?? NumberView(annotation: a, reuseIdentifier: "stop")
        v.annotation = a
        v.show(a.number)
        v.canShowCallout = live
        return v
    }

    final class Numbered: MKPointAnnotation {
        let number: Int
        init(_ n: Int, _ p: MapPin) { number = n; super.init(); coordinate = p.at; title = p.title }
    }
    final class NumberView: MKAnnotationView {
        private let label = UILabel(frame: CGRect(x: 0, y: 0, width: 28, height: 28))
        override init(annotation: (any MKAnnotation)?, reuseIdentifier: String?) {
            super.init(annotation: annotation, reuseIdentifier: reuseIdentifier)
            bounds = label.bounds
            label.font = .systemFont(ofSize: 13, weight: .bold)
            label.textAlignment = .center
            label.textColor = UIColor(Color.onAmber)
            label.backgroundColor = UIColor(Color.amber)
            label.layer.cornerRadius = 14; label.layer.borderWidth = 2; label.clipsToBounds = true
            label.layer.borderColor = UIColor.white.withAlphaComponent(0.9).cgColor
            addSubview(label)
            displayPriority = .required
        }
        required init?(coder: NSCoder) { nil }
        func show(_ n: Int) { label.text = "\(n)"; zPriority = .init(rawValue: Float(900 - min(n, 400))); accessibilityLabel = annotation?.title ?? nil }
    }
}
