#if DEBUG
import SwiftUI

/// Every state of the widgets on a few sheets, for us to look at: `-demo YES -screen faces`
/// writes them to the app's documents. How the system itself draws them is seen in WidgetWalk.
enum Gallery {
    @MainActor static func save(_ store: AppStore) async {
        let out = URL.documentsDirectory.appending(path: "faces")
        try? FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
        var covers: [String: UIImage] = [:]
        for m in Demo.moments { if let a = Demo.handoff(for: m).trips.first?.trip.coverImage, covers[a] == nil { covers[a] = await store.pictures.image(a)?.fitted(800) } }
        func up(_ m: String) -> (NextUp, UIImage?) {
            let h = Demo.handoff(for: m)
            let u = NextUp.at(.today, minute: h.pretend ?? 0, Shelf(h.trips))
            return (u, u.trip?.coverImage.flatMap { covers[$0] })
        }
        func write(_ name: String, _ view: some View) {
            let r = ImageRenderer(content: view); r.scale = 2
            try? r.uiImage?.pngData()?.write(to: out.appending(path: "\(name).png"))
        }
        func home(_ scheme: ColorScheme, bare: Bool = false, _ moments: [String]) -> some View {
            VStack(alignment: .leading, spacing: 14) {
                ForEach(moments, id: \.self) { m in
                    let (u, c) = up(m)
                    HStack(spacing: 14) {
                        Text(m).font(.caption.monospaced()).frame(width: 60)
                        ForEach([NextUpView.Size.small, .medium], id: \.self) { s in
                            let v = NextUpView(up: u, size: s, cover: c, bare: bare)
                            v.padding(16).frame(width: s == .small ? 170 : 364, height: 170)
                                .background { if bare { Color.gray.opacity(0.35) } else { NextUpBack(view: v) } }.clipShape(.rect(cornerRadius: 26))
                        }
                    }
                }
            }.padding(16).background(scheme == .dark ? Color(white: 0.25) : Color(white: 0.8)).environment(\.colorScheme, scheme)
        }
        let half = Demo.moments.count / 2 + 1
        for (name, scheme) in [("light", ColorScheme.light), ("dark", .dark)] {
            write("\(name)-1", home(scheme, Array(Demo.moments.prefix(half)))); write("\(name)-2", home(scheme, Array(Demo.moments.dropFirst(half))))
        }
        write("bare", home(.dark, bare: true, ["now", "last", "before", "none"]))
        write("large-text", home(.dark, ["now", "gap", "before", "long"]).environment(\.dynamicTypeSize, .accessibility1))
        write("medium-text", home(.light, ["now", "gap", "last", "long"]).environment(\.dynamicTypeSize, .medium))
        write("lock", VStack(alignment: .leading, spacing: 14) {
            ForEach(Demo.moments, id: \.self) { m in
                HStack(spacing: 18) {
                    Text(m).font(.caption.monospaced()).frame(width: 60)
                    NextUpView(up: up(m).0, size: .rectangular).frame(width: 172, height: 76)
                    NextUpView(up: up(m).0, size: .circular).frame(width: 76, height: 76).background(.white.opacity(0.15), in: .circle)
                    NextUpView(up: up(m).0, size: .inline).font(.headline).frame(width: 300)
                }
            }
        }.padding(16).background(Color(red: 0.2, green: 0.25, blue: 0.4)).foregroundStyle(.white).environment(\.colorScheme, .dark))
        try? Data().write(to: out.appending(path: "done"))
    }
}
#endif
