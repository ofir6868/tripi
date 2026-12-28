import Foundation

/// The trips on this phone, and which of them matters on a given day. The app's Today screen and
/// the widgets ask the same shelf, so they never speak of two different trips.
struct Shelf {
    var trips: [TripSummary] = []
    var details: [String: TripDetail] = [:]

    // a trip still being planned counts once it has a route, after the ones that are settled
    private var ready: [TripSummary] {
        let settled = trips.filter { !($0.isDraft ?? false) }
        return settled + trips.filter { ($0.isDraft ?? false) && !(details[$0.shareCode]?.items.isEmpty ?? true) }
    }
    func current(on day: Day) -> TripSummary? { ready.first { $0.isUnderWay(on: day) } }
    func next(after day: Day) -> TripSummary? { ready.filter { $0.isAhead(on: day) }.min { $0.start! < $1.start! } }
    /// planned, with no dates yet: the newest, when nothing with a date is coming
    var undated: TripSummary? { ready.filter { $0.start == nil }.max { $0.id < $1.id } }

    /// what a widget needs of it: the few trips it may still come to, and of each stop only what
    /// it shows. Seats, bookings and notes stay in the app, off the Lock Screen.
    func forWidgets(on day: Day) -> [TripDetail] {
        let dated = ready.filter { $0.start != nil && !$0.isBehind(on: day) }
        // the order among trips on the same days is the shelf's own: the first one wins there too
        let near = Set(dated.sorted { $0.start! < $1.start! }.prefix(4).map(\.shareCode))
        return (dated.filter { near.contains($0.shareCode) } + [undated].compactMap { $0 }).map { t in
            var d = details[t.shareCode] ?? TripDetail(trip: t, items: [])
            d.trip = t; d.hotels = nil; d.moments = nil; d.canEdit = nil
            d.items = d.items.map { s in
                Stop(id: s.id, dayNumber: s.dayNumber, timeLabel: s.timeLabel, title: s.title, category: s.category,
                     transit: s.transit.map { Transit(mode: $0.mode, arr: $0.arr) })
            }
            return d
        }
    }
    init(trips: [TripSummary] = [], details: [String: TripDetail] = [:]) { self.trips = trips; self.details = details }
    init(_ all: [TripDetail]) {
        trips = all.map(\.trip)
        details = Dictionary(all.map { ($0.trip.shareCode, $0) }, uniquingKeysWith: { a, _ in a })
    }
}
