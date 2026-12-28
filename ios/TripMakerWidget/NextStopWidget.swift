import WidgetKit
import SwiftUI

/// "התחנה הבאה": the stop under way and the next one, on the Home Screen and the Lock Screen,
/// from the trips the app left on the phone (Shared/Handoff.swift). Nothing here asks the network.
@main
struct NextStopWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: Handoff.kind, provider: Provider()) { Face(entry: $0) }
            .configurationDisplayName("התחנה הבאה")
            .description("מה עכשיו, מה אחר כך ומתי.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
}

struct Entry: TimelineEntry {
    let date: Date
    let up: NextUp
    /// in a Smart Stack it rises during the trip, most of all when a stop has just changed
    var relevance: TimelineEntryRelevance? {
        switch up.state {
        case .underWay(_, let now, _): return TimelineEntryRelevance(score: now == nil ? 80 : 100)
        case .waiting(let days, _): return TimelineEntryRelevance(score: days <= 2 ? 50 : 10)
        default: return TimelineEntryRelevance(score: 0)
        }
    }
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: .now, up: Sample.up) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        let up = line().first?.up
        // in the gallery, whoever has no trip yet sees what it is for
        completion(Entry(date: .now, up: context.isPreview && (up?.trip == nil) ? Sample.up : up ?? Sample.none))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let line = line(), now = Date.now
        // a phone that restarted and was not unlocked: the trips are there and cannot be read yet
        guard !line.isEmpty else { return completion(Timeline(entries: [Entry(date: now, up: Sample.none)], policy: .after(now.addingTimeInterval(300)))) }
        completion(Timeline(entries: line.map { Entry(date: $0.date, up: $0.up) }, policy: .after(NextUp.again(line, from: now))))
    }
    private func line() -> [(date: Date, up: NextUp)] {
        guard let held = Handoff.read() else { return [] }
        let shelf = Shelf(held.trips)
        #if DEBUG
        if let minute = held.pretend { return [(.now, NextUp.at(.today, minute: minute, shelf))] }
        #endif
        return NextUp.timeline(shelf, from: .now)
    }
}

enum Sample {
    static let none = NextUp(trip: nil, state: .none)
    static var up: NextUp {
        let trip = TripSummary(id: 0, shareCode: "", title: "רומא", days: 4)
        func stop(_ id: Int, _ time: String, _ title: String, _ cat: String) -> Stop { Stop(id: id, dayNumber: 2, timeLabel: time, title: title, category: cat) }
        return NextUp(trip: trip, state: .underWay(day: 2, now: stop(1, "13:00", "הקולוסיאום", "היסטוריה"),
                                                   ahead: [.init(stop: stop(2, "15:30", "מזרקת טרווי", "נוף"), away: 0, date: .today)]))
    }
}

struct Face: View {
    let entry: Entry
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.showsWidgetContainerBackground) private var backed

    var body: some View {
        let view = NextUpView(up: entry.up, size: size, cover: cover, bare: !backed || mode != .fullColor)
        view.containerBackground(for: .widget) { NextUpBack(view: view) }
            .widgetURL(entry.up.trip?.shareCode == "" ? Door.today.url : entry.up.door.url)
    }
    private var size: NextUpView.Size {
        switch family {
        case .systemMedium: return .medium
        case .accessoryRectangular: return .rectangular
        case .accessoryCircular: return .circular
        case .accessoryInline: return .inline
        default: return .small
        }
    }
    private var cover: UIImage? {
        guard family == .systemSmall || family == .systemMedium else { return nil }
        return Handoff.cover(entry.up.trip?.coverImage).flatMap { UIImage(contentsOfFile: $0.path) }
    }
}
