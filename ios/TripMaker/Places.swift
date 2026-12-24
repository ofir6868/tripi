import Foundation

/// Where a trip can go: the site's own index of countries, cities and islands
/// (ios/tools/places.js), on the phone, so the answer is there as the letters are typed.
struct Place: Codable, Hashable, Identifiable {
    var name: String
    var country: String?
    var flag: String?
    var pop: Int?
    var whole: Bool?          // a whole country
    var title: String?
    var keys: [String]?
    var photo: String?
    var lat: Double?
    var lon: Double?
    var id: String { "\(name)|\(country ?? "")" }

    var tripTitle: String { title ?? "טיול ל\(name)" }
    var body: [String: Any] {
        ["name": name, "country": country as Any? ?? NSNull(), "lat": lat as Any? ?? NSNull(), "lon": lon as Any? ?? NSNull()]
    }

    static let all: [Place] = {
        guard let u = Bundle.main.url(forResource: "places", withExtension: "json"), let d = try? Data(contentsOf: u) else { return [] }
        return (try? JSONDecoder().decode([Place].self, from: d)) ?? []
    }()
    static let popular: [Place] = ["רומא", "לונדון", "פריז", "ברצלונה", "אתונה", "תאילנד", "ניו יורק", "פראג", "טוקיו", "ליסבון"]
        .compactMap { n in all.first { $0.name == n && $0.photo != nil } }

    /// the same rule as destinations.js norm(): what is typed and what is stored meet halfway
    static func norm(_ s: String) -> String {
        let finals: [Character: Character] = ["ם": "מ", "ן": "נ", "ץ": "צ", "ף": "פ", "ך": "כ"]
        let kept = s.lowercased().filter { ("א"..."ת").contains($0) || ("a"..."z").contains($0) || ("0"..."9").contains($0) }
        return String(kept.map { finals[$0] ?? $0 }).replacingOccurrences(of: "יי", with: "י").replacingOccurrences(of: "וו", with: "ו")
    }

    static func search(_ text: String, in list: [Place] = all, max: Int = 5) -> [Place] {
        let q = norm(text)
        guard q.count >= 2 else { return [] }
        func score(_ p: Place) -> Int {
            var best = 0
            for k in p.keys ?? [norm(p.name)] {
                if k == q { return 1000 }
                if k.hasPrefix(q) { best = Swift.max(best, 820 - Swift.min(k.count - q.count, 16) * 4) }
                else if k.contains(q) { best = Swift.max(best, 620 - Swift.min(k.count - q.count, 16) * 4) }
                // one slip of the finger, in a word long enough to tell
                else if q.count >= 4, abs(k.count - q.count) <= 1, k.first == q.first, oneOff(k, q) { best = Swift.max(best, 640) }
            }
            return best
        }
        let hits = list.map { ($0, score($0)) }.filter { $0.1 > 0 }.map { ($0.0, $0.1 + ($0.0.pop ?? 1) * 6) }.sorted { $0.1 > $1.1 }
        guard let top = hits.first?.1 else { return [] }
        return hits.filter { $0.1 >= top - 300 }.prefix(max).map(\.0)
    }
    /// at most one letter typed wrong, missing, or too many
    static func oneOff(_ a: String, _ b: String) -> Bool {
        let a = Array(a), b = Array(b)
        var i = 0
        while i < a.count, i < b.count, a[i] == b[i] { i += 1 }
        let ra = a[i...], rb = b[i...]
        return ra.dropFirst().elementsEqual(rb.dropFirst()) || ra.dropFirst().elementsEqual(rb) || ra.elementsEqual(rb.dropFirst())
    }
}
