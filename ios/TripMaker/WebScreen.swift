import SwiftUI
import WebKit
import SafariServices

/// Planning and editing are the site's own pages. The site knows it is here (common.js
/// TM_APP): it drops its header, and hands sign-in and reminders to the app.
struct WebScreen: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let url: URL
    var planning = false
    @State private var model = WebModel()
    @State private var signIn: WebModel.Ask?
    @State private var stale = false

    /// the trip the planner has just opened: it has a bar of its own, so the app's steps aside
    private var made: String? {
        guard planning, let p = model.at?.pathComponents, p.count >= 3, p[1] == "trip" else { return nil }
        return p[2]
    }

    var body: some View {
        site.navigationBarTitleDisplayMode(.inline).toolbar(.hidden, for: .tabBar)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { if let made { Button("הטיולים שלי") { open(made) } } } }
    }

    private func open(_ made: String) { dismiss(); store.tab = .trips; store.opened = made }

    private var site: some View {
        ZStack {
            WebPage(model: model)
                .ignoresSafeArea(.container, edges: .bottom)
                .opacity(model.shown ? 1 : 0)
            if model.failed {
                VStack(spacing: 14) {
                    Image(systemName: "wifi.slash").font(.largeTitle).foregroundStyle(Color.dim)
                    Text("אין חיבור לאינטרנט").font(.headline)
                    Text("הטיולים שלכם פתוחים גם בלי קליטה, ב\"הטיולים שלי\"").font(.subheadline).foregroundStyle(Color.dim).multilineTextAlignment(.center)
                    Button("ניסיון נוסף") { model.load(url) }.buttonStyle(QuietButton()).frame(width: 180)
                }.padding(30)
            } else if !model.shown { ProgressView().tint(Color.amber) }
        }
        .page()
        .onAppear {
            model.attach(store) { signIn = $0 }
            if !model.started || stale { stale = false; model.load(url) }
            #if DEBUG
            if let step = Shoot.step, let js = Shoot.script[step] {
                if step == "card" { model.view.pageZoom = 1.5 }
                Task { try? await Task.sleep(for: .seconds(12)); _ = try? await model.view.evaluateJavaScript(js) }
            }
            if planning, store.isDemo, Demo.screen == "late" {
                model.load(Site.trip(Demo.undated))
                Task { try? await Task.sleep(for: .seconds(9)); open(Demo.undated) }
            }
            #endif
        }
        .onDisappear { store.refresh() }
        .onChange(of: store.epoch) { model.carry(); if signIn == nil { stale = true } } // a page opened as somebody else opens anew
        .onChange(of: store.online) { if store.online, model.failed { model.load(url) } }
        .sheet(item: $signIn) { ask in
            SignInSheet(joining: ask.joining) { token, person in model.signedIn(token, person) }.presentationDetents([.large])
        }
    }
}

private struct WebPage: UIViewRepresentable {
    let model: WebModel
    func makeUIView(context: Context) -> WKWebView { model.view }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

@MainActor @Observable
final class WebModel: NSObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    struct Ask: Identifiable { let id = UUID(); var joining: Bool }

    private(set) var shown = false
    private(set) var failed = false
    private(set) var started = false
    private(set) var at: URL?
    @ObservationIgnored private weak var store: AppStore?
    @ObservationIgnored private var ask: (Ask) -> Void = { _ in }
    @ObservationIgnored private var saved: [ObjectIdentifier: URL] = [:]
    @ObservationIgnored private var watch: NSKeyValueObservation?

    @ObservationIgnored lazy var view: WKWebView = {
        let c = WKWebViewConfiguration()
        c.applicationNameForUserAgent = Site.agent
        c.allowsInlineMediaPlayback = true
        c.userContentController.add(Relay(self), name: "tripmaker")
        let v = WKWebView(frame: .zero, configuration: c)
        v.navigationDelegate = self
        v.uiDelegate = self
        v.allowsBackForwardNavigationGestures = true
        v.isOpaque = false
        v.backgroundColor = UIColor(Color.ink)
        v.scrollView.backgroundColor = UIColor(Color.ink)
        #if DEBUG
        v.isInspectable = true
        #endif
        watch = v.observe(\.url) { [weak self] v, _ in MainActor.assumeIsolated { self?.at = v.url } }
        return v
    }()

    func attach(_ store: AppStore, ask: @escaping (Ask) -> Void) { self.store = store; self.ask = ask; carry() }

    func load(_ url: URL) {
        started = true; failed = false
        view.load(URLRequest(url: url))
    }

    /// The app's sign-in for the site's own pages, written before the page's code runs. Each
    /// change made in the app is carried once (epoch), so it never undoes one the page made.
    func carry() {
        guard let store else { return }
        let who = store.person.flatMap { try? JSONEncoder().encode($0) }.flatMap { String(data: $0, encoding: .utf8) }
        let js = """
        (() => {
          if (location.hostname !== \(Self.quoted(Site.host))) return;
          window.tmAppRings = \(store.remindersOn);
          if (localStorage.getItem('tm_app_epoch') === '\(store.epoch)') return;
          localStorage.setItem('tm_app_epoch', '\(store.epoch)');
          const token = \(Self.quoted(store.token)), user = \(Self.quoted(who));
          if (token) { localStorage.setItem('tripmaker_token', token); if (user) localStorage.setItem('tripmaker_user', user); }
          else { localStorage.removeItem('tripmaker_token'); localStorage.removeItem('tripmaker_user'); }
        })();
        """
        let scripts = view.configuration.userContentController
        scripts.removeAllUserScripts()
        scripts.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
    private static func quoted(_ s: String?) -> String {
        guard let s, let d = try? JSONEncoder().encode(s), let q = String(data: d, encoding: .utf8) else { return "null" }
        return q
    }

    func signedIn(_ token: String, _ person: Person) {
        guard let user = try? JSONSerialization.jsonObject(with: JSONEncoder().encode(person)) else { return }
        view.callAsyncJavaScript("if (window.tmAppSignedIn) window.tmAppSignedIn(token, user); else location.reload();",
                                 arguments: ["token": token, "user": user], in: nil, in: .page)
    }

    fileprivate func heard(_ m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == Site.host, let b = m.body as? [String: Any], let store else { return }
        if let mode = b["signIn"] as? String { ask(Ask(joining: mode == "register")) }
        if let token = b["token"] as? String, let u = b["user"], let d = try? JSONSerialization.data(withJSONObject: u), let p = try? JSONDecoder().decode(Person.self, from: d) {
            store.adopt(token, p)
        }
        if b["reminders"] as? Bool == true {
            Task {
                await store.setReminders(true)
                carry()
                view.callAsyncJavaScript("window.tmAppReminders?.(ok)", arguments: ["ok": store.remindersOn], in: nil, in: .page)
            }
        }
    }

    // MARK: where links go

    private func isOurs(_ u: URL) -> Bool { u.host() == Site.host }
    /// the page a link is for, without the partner's counter on the way: nobody is followed from here
    nonisolated static func plain(_ u: URL) -> URL {
        guard var c = URLComponents(url: u, resolvingAgainstBaseURL: false) else { return u }
        if c.host == "tp.media", let to = c.queryItems?.first(where: { $0.name == "u" })?.value, let there = URL(string: to), there.scheme == "https" { return there }
        if let q = c.queryItems, q.contains(where: { $0.name == "marker" }) { c.queryItems = q.filter { $0.name != "marker" }; return c.url ?? u }
        return u
    }
    private func outside(_ link: URL) {
        let u = Self.plain(link)
        if ["http", "https"].contains(u.scheme ?? "") {
            // a link another app on the phone owns (WhatsApp, Maps) opens there; the rest, beside the trip
            UIApplication.shared.open(u, options: [.universalLinksOnly: true]) { opened in
                if !opened { Self.top?.present(SFSafariViewController(url: u), animated: true) }
            }
        } else if ["tel", "mailto", "sms", "maps", "whatsapp", "waze", "comgooglemaps"].contains(u.scheme ?? "") { UIApplication.shared.open(u) }
    }
    static var top: UIViewController? {
        var vc = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow?.rootViewController }.first
        while let up = vc?.presentedViewController { vc = up }
        return vc
    }

    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url else { return decisionHandler(.cancel) }
        if a.shouldPerformDownload { return decisionHandler(.download) }
        guard a.targetFrame?.isMainFrame != false, !["about", "blob"].contains(u.scheme ?? "") else { return decisionHandler(.allow) }
        if isOurs(u) { return decisionHandler(.allow) }
        outside(u)
        decisionHandler(.cancel)
    }
    func webView(_ v: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping @MainActor (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(r.canShowMIMEType ? .allow : .download)
    }
    func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { if isOurs(u) { v.load(a.request) } else { outside(u) } }
        return nil
    }
    func webView(_ v: WKWebView, didCommit n: WKNavigation!) { shown = true; failed = false }
    func webView(_ v: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        let code = (e as NSError).code
        // 102: we sent the link elsewhere; cancelled: another load took its place
        if code != 102, code != NSURLErrorCancelled { failed = true; shown = false }
    }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.reload() }

    // MARK: the page's own questions

    func webView(_ v: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping @MainActor () -> Void) {
        ask(m, [("אישור", .default, done)])
    }
    func webView(_ v: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping @MainActor (Bool) -> Void) {
        ask(m, [("אישור", .default, { done(true) }), ("ביטול", .cancel, { done(false) })])
    }
    private func ask(_ text: String, _ answers: [(String, UIAlertAction.Style, @MainActor () -> Void)]) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        for (label, style, act) in answers { a.addAction(UIAlertAction(title: label, style: style) { _ in act() }) }
        guard let top = Self.top else { answers.last?.2(); return }
        top.present(a, animated: true)
    }

    // MARK: files the page hands over

    func webView(_ v: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ v: WKWebView, navigationResponse r: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename name: String, completionHandler done: @escaping @MainActor (URL?) -> Void) {
        let dir = URL.temporaryDirectory.appending(path: UUID().uuidString)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let to = dir.appending(path: name)
        saved[ObjectIdentifier(d)] = to
        done(to)
    }
    func downloadDidFinish(_ d: WKDownload) {
        guard let file = saved.removeValue(forKey: ObjectIdentifier(d)) else { return }
        Self.top?.present(UIActivityViewController(activityItems: [file], applicationActivities: nil), animated: true)
    }
    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) { saved[ObjectIdentifier(d)] = nil }

    /// the page's message box would otherwise keep the page, and this, alive for good
    private final class Relay: NSObject, WKScriptMessageHandler {
        weak var model: WebModel?
        init(_ m: WebModel) { model = m }
        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { model?.heard(m) }
    }
}
