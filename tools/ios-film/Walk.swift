import UIKit
import WebKit

/// Walks through the app by itself for the screen recording made by .github/workflows/ios-film.yml.
/// tools/ios-film/patch.py puts this file into the app on the build machine only.
/// Everything runs `slow` times slower than it should look, and the film is sped up after:
/// a build machine without a graphics card draws too few frames for real time.
@MainActor enum Walk {
    static let day = Notification.Name("film-day")
    static let slow = max(1, UserDefaults.standard.double(forKey: "slow"))
    private static var window: UIWindow? { UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first }

    static func start(_ store: AppStore) {
        guard UserDefaults.standard.bool(forKey: "film") else { return }
        Task {
            await rest(4 / slow) // the first screen settles, at its own speed
            window?.layer.speed = Float(1 / slow)
            mark("today")
            await rest(2.4)
            await glide(340); await rest(1.1)
            await glide(330); await rest(1.3)

            store.tab = .trips
            mark("trips"); await rest(2.2)
            store.opened = "731502"
            mark("trip"); await rest(2.6)
            NotificationCenter.default.post(name: day, object: 3); await rest(1.5)
            await glide(400); await rest(1.6)
            await glide(-400); await rest(0.6)
            NotificationCenter.default.post(name: day, object: 4); await rest(1.6)

            store.tab = .new
            mark("new"); await rest(1.8)
            await write("ארבעה ימים ברומא, אוכל טוב ובלי לרוץ")
            await rest(2.5)
            mark("end")
        }
    }

    private static func mark(_ s: String) { FileHandle.standardError.write(Data("FILM \(s) \(Date().timeIntervalSince1970)\n".utf8)) }
    private static func rest(_ s: Double) async { try? await Task.sleep(for: .seconds(s * slow)) }

    private static func all<T: UIView>(_ kind: T.Type, in v: UIView) -> [T] {
        guard !v.isHidden, v.alpha > 0 else { return [] }
        return (v as? T).map { [$0] } ?? v.subviews.flatMap { all(kind, in: $0) }
    }

    /// scrolls the page on screen, as a finger would
    private static func glide(_ by: CGFloat) async {
        guard let w = window else { return }
        let pages = all(UIScrollView.self, in: w).filter { s in
            let f = s.convert(s.bounds, to: w)
            return f.height > w.bounds.height * 0.6 && f.minX.magnitude < 5 && s.window != nil
        }
        guard let page = pages.last else { return mark("nothing to scroll") }
        let top = -page.adjustedContentInset.top
        let end = max(top, page.contentSize.height + page.adjustedContentInset.bottom - page.bounds.height)
        let from = page.contentOffset.y, to = min(max(from + by, top), end), took = 0.95 * slow, began = CACurrentMediaTime()
        // moved a little at a time, so that rows met on the way are drawn
        while true {
            let t = min(1, (CACurrentMediaTime() - began) / took), ease = 1 - pow(1 - t, 3)
            page.contentOffset.y = from + (to - from) * ease
            if t == 1 { return }
            try? await Task.sleep(for: .milliseconds(16))
        }
    }

    /// written and never sent: nothing here reaches the AI or the live database
    private static func write(_ words: String) async {
        guard let w = window, let page = all(WKWebView.self, in: w).last else { return mark("no page") }
        for n in 1...words.count {
            _ = try? await page.callAsyncJavaScript("const i = document.querySelector('.pc-compose input'); if (i) i.value = words",
                                                    arguments: ["words": String(words.prefix(n))], contentWorld: .page)
            await rest(0.06)
        }
    }
}
