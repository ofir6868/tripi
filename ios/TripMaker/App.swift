import SwiftUI
import UserNotifications
import AuthenticationServices

@main
struct TripMakerApp: App {
    @UIApplicationDelegateAdaptor(Delegate.self) private var delegate
    @State private var store: AppStore

    init() {
        var demo = false
        #if DEBUG
        demo = Demo.wanted
        #endif
        let s = AppStore(demo: demo)
        #if DEBUG
        Demo.open(s)
        #endif
        _store = State(initialValue: s)
        Delegate.store = s
        // numerals and tabs in the app's own colours
        let bar = UITabBarAppearance(); bar.configureWithDefaultBackground()
        UITabBar.appearance().scrollEdgeAppearance = bar
    }
    var body: some Scene {
        WindowGroup {
            Root().environment(store).environment(\.layoutDirection, .rightToLeft).environment(\.locale, Locale(identifier: "he_IL"))
                .tint(Color.amber).preferredColorScheme(.dark).foregroundStyle(Color.paper)
        }
        .backgroundTask(.appRefresh(AppStore.errand)) { await store.runErrand() }
    }
}

final class Delegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    @MainActor static weak var store: AppStore?
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        guard let code = r.notification.request.content.userInfo["code"] as? String else { return }
        await MainActor.run { Self.store?.tab = .trips; Self.store?.opened = code }
    }
}

struct Root: View {
    @Environment(AppStore.self) private var store
    @Environment(\.scenePhase) private var phase

    var body: some View {
        @Bindable var store = store
        TabView(selection: $store.tab) {
            TodayScreen().tabItem { Label("היום", systemImage: "sun.max.fill") }.tag(AppStore.Tab.today)
            TripsScreen().tabItem { Label("הטיולים שלי", systemImage: "suitcase.fill") }.tag(AppStore.Tab.trips)
            NewTripScreen().tabItem { Label("טיול חדש", systemImage: "plus.circle.fill") }.tag(AppStore.Tab.new)
            AccountScreen().tabItem { Label("חשבון", systemImage: "person.crop.circle.fill") }.tag(AppStore.Tab.account)
        }
        .onChange(of: phase, initial: true) { if phase == .active { store.refresh(); store.tellWidgets(); Task { await store.checkApple() } } else if phase == .background { store.planErrand() } }
        .onOpenURL { u in if u.isFileURL { store.incoming = u } else if let door = Door(u) { store.go(door) } }
        .onReceive(NotificationCenter.default.publisher(for: ASAuthorizationAppleIDProvider.credentialRevokedNotification)) { _ in Task { await store.checkApple() } }
        // a file shared into the app comes first; the tour is back when it is put away
        .fullScreenCover(isPresented: Binding(get: { store.touring && store.incoming == nil }, set: { _ in })) { Tour() }
        .sheet(isPresented: Binding(get: { store.incoming != nil }, set: { if !$0 { store.incoming = nil } })) { IncomingFile().presentationDetents([.medium, .large]) }
    }
}

/// a ticket shared from Mail or Files: which trip is it for?
struct IncomingFile: View {
    @Environment(AppStore.self) private var store
    @State private var trouble = false

    var body: some View {
        NavigationStack {
            List {
                if store.trips.isEmpty { Text("עוד אין טיולים לשמור בהם").foregroundStyle(Color.dim).listRowBackground(Color.card) }
                ForEach(store.trips.filter { !$0.isBehind(on: .today) }) { t in
                    Button {
                        guard let f = store.incoming else { return }
                        if store.add(f, to: t.shareCode) { store.incoming = nil; store.tab = .trips; store.opened = t.shareCode } else { trouble = true }
                    } label: {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(t.name).font(.headline).foregroundStyle(Color.paper)
                            if let s = t.start { Text(s.text("dMMMM")).font(.subheadline).foregroundStyle(Color.dim) }
                        }
                    }.listRowBackground(Color.card)
                }
            }
            .scrollContentBackground(.hidden).page()
            .navigationTitle("לאיזה טיול?").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("ביטול") { store.incoming = nil } } }
            .alert("לא הצלחנו לשמור את הקובץ", isPresented: $trouble) { Button("אישור") {} }
        }
    }
}
