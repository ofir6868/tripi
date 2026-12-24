import SwiftUI
import MapKit
// temporary: the map as it was in build 1, to see it fail
/// the day at a glance; no map at all beats an empty grid when there is no signal
struct OldMap: View {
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
