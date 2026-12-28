import SwiftUI

struct MainButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline).foregroundStyle(Color.onAmber)
            .frame(maxWidth: .infinity, minHeight: 50)
            .background(LinearGradient(colors: [.amber, .amberDeep], startPoint: .topLeading, endPoint: .bottomTrailing), in: .rect(cornerRadius: 16))
            .opacity(configuration.isPressed ? 0.8 : 1)
    }
}
struct QuietButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.subheadline.weight(.semibold)).foregroundStyle(Color.paper)
            .frame(maxWidth: .infinity, minHeight: 46)
            .background(Color.white.opacity(configuration.isPressed ? 0.12 : 0.07), in: .rect(cornerRadius: 14))
    }
}
extension View {
    func cardBack(_ radius: CGFloat = 20) -> some View {
        background(Color.card, in: .rect(cornerRadius: radius)).overlay(RoundedRectangle(cornerRadius: radius).strokeBorder(Color.line))
    }
    func page() -> some View { background(Color.ink.ignoresSafeArea()) }
}

struct Photo: View {
    @Environment(AppStore.self) private var store
    let url: String?
    @State private var image: UIImage?
    var body: some View {
        ZStack { Color.card; if let image { Image(uiImage: image).resizable().scaledToFill() } }
            .task(id: url) { image = await store.pictures.image(url) }.accessibilityHidden(true)
    }
}

/// A picture that is still there without a signal.
struct Cover: View {
    @Environment(AppStore.self) private var store
    let trip: TripSummary
    @State private var image: UIImage?

    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(red: 0.17, green: 0.19, blue: 0.33), Color.card], startPoint: .top, endPoint: .bottom)
            if let image { Image(uiImage: image).resizable().scaledToFill() }
            else { Text(trip.emoji ?? "").font(.system(size: 46)).padding(.top, 14).frame(maxHeight: .infinity, alignment: .top) } // clear of the title
        }
        .task(id: trip.coverImage) { image = await store.pictures.image(trip.coverImage) }
        .accessibilityHidden(true)
    }
}
