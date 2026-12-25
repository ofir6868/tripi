import SwiftUI

struct StopRow: View {
    @Environment(AppStore.self) private var store
    @Environment(\.openURL) private var openURL
    let stop: Stop
    let code: String
    var place: String?
    var isNow = false
    var isNext = false
    var isPast = false
    var isLast = false
    var edit: (() -> Void)?
    @State private var shown: URL?

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            VStack(spacing: 0) {
                Image(systemName: Self.icon(stop)).font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(isFramed ? Color.onAmber : Color.amber).frame(width: 34, height: 34)
                    .background(isFramed ? Color.amber : Color.amber.opacity(0.14), in: .circle)
                if !isLast { Rectangle().fill(Color.line).frame(width: 2).frame(maxHeight: .infinity) }
            }
            VStack(alignment: .leading, spacing: 5) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    if let h = stop.hour { Text(h).font(.subheadline.monospacedDigit().weight(.semibold)).foregroundStyle(isFramed ? Color.amber : Color.dim) }
                    Text(stop.title).font(.headline).multilineTextAlignment(.leading)
                        .accessibilityValue(isNow ? "עכשיו" : isNext ? "הבא בתור" : "")
                    Spacer(minLength: 0)
                    if edit != nil { Image(systemName: "chevron.forward").font(.caption.bold()).foregroundStyle(Color.dim.opacity(0.7)) }
                }
                if let line = Self.travel(stop) { Text(line).font(.subheadline).foregroundStyle(Color.paper) }
                if !isPast, let n = stop.note, !n.isEmpty { Text(n).font(.subheadline).foregroundStyle(Color.dim).lineLimit(4) }
                // side by side when they fit, one under the other when they do not
                ViewThatFits(in: .horizontal) { HStack(spacing: 8) { pills }; VStack(alignment: .leading, spacing: 8) { pills } }
                    .padding(.top, 2)
            }
            .padding(isFramed ? 12 : 0)
            .background { if isFramed { frame } }
            .padding(.bottom, isLast ? 0 : 20)
        }
        .opacity(isPast ? 0.5 : 1)
        .contentShape(.rect).onTapGesture { edit?() }
        .accessibilityAction(named: "עריכה") { edit?() }
        .sheet(item: $shown) { FilePreview(url: $0).ignoresSafeArea() }
    }

    private var isFramed: Bool { isNow || isNext }
    /// an amber frame around the stop that comes next, and a heavier, lit one around the one under way
    private var frame: some View {
        RoundedRectangle(cornerRadius: 18).fill(Color.amber.opacity(isNow ? 0.14 : 0))
            .strokeBorder(Color.amber.opacity(isNow ? 1 : 0.6), lineWidth: isNow ? 3 : 1.5)
            .shadow(color: Color.amber.opacity(isNow ? 0.45 : 0), radius: 10)
    }

    @ViewBuilder private var pills: some View {
        ForEach(stop.transit?.tickets ?? [], id: \.self) { t in
            if t.file != nil {
                Button { Task { shown = await store.ticket(t, code) } } label: { Label(t.name, systemImage: "ticket.fill").lineLimit(1) }.buttonStyle(Pill())
            }
        }
        if !isPast, !stop.isTravel, let u = directions { Button { openURL(u) } label: { Label("ניווט", systemImage: "arrow.triangle.turn.up.right.diamond.fill") }.buttonStyle(Pill()) }
    }

    private var directions: URL? {
        let q = [stop.placeQuery ?? stop.title, place].compactMap { $0 }.joined(separator: " ")
        var to = q
        if let a = stop.lat, let b = stop.lon { to = "\(a),\(b)" }
        if UIApplication.shared.canOpenURL(URL(string: "comgooglemaps://")!) {
            var c = URLComponents(string: "https://www.google.com/maps/dir/")!
            c.queryItems = [.init(name: "api", value: "1"), .init(name: "destination", value: to)]
            return c.url
        }
        var c = URLComponents(string: "https://maps.apple.com/")!
        c.queryItems = [.init(name: "daddr", value: to)]
        return c.url
    }
    static func travel(_ s: Stop) -> String? {
        guard let t = s.transit else { return nil }
        let way = [t.from, t.to].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " ← ")
        let bits = [way, [t.carrier, t.number].compactMap { $0 }.joined(separator: " "), t.seat.map { "מושב \($0)" } ?? "", t.booking.map { "הזמנה \($0)" } ?? "", t.arr.map { "הגעה \($0)" } ?? ""].filter { !$0.isEmpty }
        return bits.isEmpty ? nil : bits.joined(separator: " · ")
    }
    static func icon(_ s: Stop) -> String {
        switch s.transit?.mode ?? "" {
        case "flight", "plane": return "airplane"
        case "train", "rail": return "tram.fill"
        case "bus": return "bus.fill"
        case "ferry", "boat": return "ferry.fill"
        case "car", "drive": return "car.fill"
        default: break
        }
        switch s.category ?? "" {
        case "אוכל": return "fork.knife"
        case "היסטוריה", "תרבות": return "building.columns.fill"
        case "אמנות": return "paintpalette.fill"
        case "טבע": return "leaf.fill"
        case "נוף": return "mountain.2.fill"
        case "ים": return "beach.umbrella.fill"
        case "חיי לילה": return "moon.stars.fill"
        case "קניות": return "bag.fill"
        case "לינה": return "bed.double.fill"
        case "נסיעה": return "arrow.left.arrow.right"
        default: return "mappin"
        }
    }
}

struct Pill: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.font(.footnote.weight(.semibold)).foregroundStyle(Color.paper)
            .padding(.horizontal, 12).frame(minHeight: 34)
            .background(Color.white.opacity(configuration.isPressed ? 0.16 : 0.08), in: .capsule).contentShape(.capsule)
    }
}
extension URL: @retroactive Identifiable { public var id: String { absoluteString } }
