import SwiftUI
import WidgetKit

/// The widgets' faces. They stand apart from the widget itself so that the app can lay every
/// state of them side by side for us to look at (Gallery.swift, debug builds).
struct NextUpView: View {
    enum Size { case small, medium, rectangular, circular, inline }
    let up: NextUp
    let size: Size
    var cover: UIImage?
    /// no background of our own behind the words: a tinted or clear Home Screen, StandBy
    var bare = false
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        Group {
            switch size {
            case .small: small
            case .medium: medium
            case .rectangular: rectangular
            case .circular: circular
            case .inline: inline
            }
        }
        .multilineTextAlignment(.leading)
        .dynamicTypeSize(...DynamicTypeSize.xLarge) // the frame does not grow with the words
        .environment(\.layoutDirection, .rightToLeft).environment(\.locale, Locale(identifier: "he_IL"))
        .accessibilityElement(children: size == .medium && rows != nil ? .contain : .ignore)
        .accessibilityLabel(size == .medium && rows != nil ? "" : spoken)
    }

    // MARK: colours

    private var onPhoto: Bool { cover != nil && !bare && photographed }
    /// a photograph belongs where there is no hour to read
    var photographed: Bool {
        switch up.state {
        case .waiting(let days, let first): return days > 1 || first == nil
        case .undated: return true
        case .underWay(_, let now, let ahead): return now == nil && ahead.isEmpty
        case .none: return false
        }
    }
    private var text: Color { onPhoto ? .white : scheme == .dark ? .paper : Color(red: 0.09, green: 0.09, blue: 0.15) }
    private var quiet: Color { onPhoto ? .white.opacity(0.88) : scheme == .dark ? .dim : Color(red: 0.36, green: 0.36, blue: 0.43) }
    private var accent: Color { onPhoto || scheme == .dark ? .amber : Color(red: 0.72, green: 0.27, blue: 0.05) }

    // MARK: the words

    /// the one thing to read when there is no stop to show
    private var headline: (big: String, under: String) {
        let name = up.trip?.name ?? ""
        switch up.state {
        case .none: return ("לאן נוסעים?", "")
        case .undated: return ("מתי נוסעים?", name)
        case .waiting(let days, _): return (Say.ahead(days), name)
        case .underWay(let day, _, _):
            let length = up.trip?.length ?? day
            return (length > 1 && day == length ? "היום האחרון" : length > 1 ? "יום \(day) מתוך \(length)" : "היום", up.trip?.dayName(day) ?? name)
        }
    }
    private struct Shown { var stop: Stop; var when: String?; var isNow: Bool }
    /// the stop the eye should land on: the next one, or the one under way when it is the last
    private var hero: Shown? {
        switch up.state {
        case .underWay(_, let now, let ahead):
            if let a = ahead.first { return Shown(stop: a.stop, when: a.when, isNow: false) }
            return now.map { Shown(stop: $0, when: nil, isNow: true) }
        case .waiting(1, let first?): return Shown(stop: first, when: "מחר", isNow: false)
        default: return nil
        }
    }
    private var now: Stop? { if case .underWay(_, let now, let ahead) = up.state, !ahead.isEmpty { return now }; return nil }
    /// two stops one under the other, where there is room for them
    private var rows: [Shown]? {
        switch up.state {
        case .underWay(_, let now, let ahead):
            let all = (now.map { [Shown(stop: $0, when: nil, isNow: true)] } ?? []) + ahead.map { Shown(stop: $0.stop, when: $0.when, isNow: false) }
            return all.count > 1 ? [all[0], then(all[1], after: all[0])] : nil
        default: return nil
        }
    }

    /// the second of two on the same day is not "next" once more
    private func then(_ s: Shown, after first: Shown) -> Shown {
        var s = s
        if !first.isNow, s.when == first.when { s.when = "אחר כך" }
        return s
    }

    private var spoken: String {
        guard let h = hero else { return [headline.big, headline.under].filter { !$0.isEmpty }.joined(separator: ", ") }
        return (now.map { "עכשיו: \($0.title). " } ?? "") + Self.say(h)
    }
    private static func say(_ s: Shown) -> String {
        if s.isNow { return "עכשיו: \(s.stop.title)" + (s.stop.transit?.arr.map { ", הגעה ב-\($0)" } ?? "") }
        if s.when == "אחר כך" { return "אחר כך: \(s.stop.title)" + (s.stop.hour.map { ", בשעה \($0)" } ?? "") }
        return "הבא בתור: \(s.stop.title)" + ([s.when, s.stop.hour.map { "בשעה \($0)" }].compactMap { $0 }.map { ", \($0)" }.joined())
    }

    // MARK: Home Screen

    @ViewBuilder private var small: some View {
        if let h = hero {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 6) {
                    Image(systemName: h.stop.icon).font(.system(size: 13, weight: .semibold))
                    Text(h.isNow ? "עכשיו" : h.when ?? "הבא בתור").font(.footnote.weight(.semibold)).lineLimit(1)
                }.foregroundStyle(accent).widgetAccentable()
                if let big = h.isNow ? h.stop.transit?.arr.map({ "עד \($0)" }) : h.stop.hour {
                    Text(big).font(.system(size: 34, weight: .heavy, design: .rounded).monospacedDigit()).foregroundStyle(text).lineLimit(1).minimumScaleFactor(0.7).layoutPriority(1).padding(.top, 2)
                }
                Text(h.stop.title).font(h.stop.hour == nil ? .title2.bold() : .headline).foregroundStyle(text).lineLimit(now == nil ? 3 : 2).minimumScaleFactor(0.8).padding(.top, h.stop.hour == nil ? 4 : 0)
                Spacer(minLength: 4)
                if let now {
                    Text("עכשיו: \(now.title)").font(.caption).foregroundStyle(quiet).lineLimit(1).minimumScaleFactor(0.8)
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        } else { poster(34) }
    }

    @ViewBuilder private var medium: some View {
        if let rows {
            VStack(spacing: 0) {
                ForEach(Array(rows.enumerated()), id: \.offset) { i, r in
                    Link(destination: door(r)) { row(r, last: i == rows.count - 1) }
                        .accessibilityElement(children: .ignore).accessibilityLabel(Self.say(r)).accessibilityAddTraits(.isLink)
                }
            }.frame(maxHeight: .infinity)
        } else if let h = hero {
            HStack(spacing: 16) {
                Image(systemName: h.stop.icon).font(.system(size: 22, weight: .semibold)).foregroundStyle(accent).frame(width: 56, height: 56).background(accent.opacity(0.16), in: .circle).widgetAccentable()
                VStack(alignment: .leading, spacing: 2) {
                    Text(h.isNow ? "עכשיו" : h.when ?? "הבא בתור").font(.subheadline.weight(.semibold)).foregroundStyle(accent).widgetAccentable()
                    if let big = h.isNow ? h.stop.transit?.arr.map({ "עד \($0)" }) : h.stop.hour {
                        Text(big).font(.system(size: 38, weight: .heavy, design: .rounded).monospacedDigit()).foregroundStyle(text)
                    }
                    Text(h.stop.title).font(.headline).foregroundStyle(text).lineLimit(2).minimumScaleFactor(0.8)
                }
                Spacer(minLength: 0)
            }.frame(maxHeight: .infinity)
        } else { poster(42) }
    }

    private func row(_ r: Shown, last: Bool) -> some View {
        HStack(alignment: .top, spacing: 12) {
            VStack(spacing: 0) {
                Image(systemName: r.stop.icon).font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(r.isNow && !bare ? Color.onAmber : accent).frame(width: 34, height: 34)
                    .background(r.isNow && !bare ? AnyShapeStyle(Color.amber) : AnyShapeStyle(accent.opacity(r.isNow ? 0.34 : 0.16)), in: .circle)
                if !last { Rectangle().fill(quiet.opacity(0.35)).frame(width: 2).frame(maxHeight: .infinity) }
            }.widgetAccentable()
            VStack(alignment: .leading, spacing: 1) {
                Text(r.isNow ? "עכשיו" : r.when ?? "הבא בתור").font(.caption.weight(.semibold)).foregroundStyle(accent).widgetAccentable()
                Text(r.stop.title).font(.headline).foregroundStyle(text).lineLimit(2).minimumScaleFactor(0.8)
            }
            Spacer(minLength: 0)
            if let at = r.isNow ? r.stop.transit?.arr.map({ "עד \($0)" }) : r.stop.hour {
                Text(at).font(r.isNow ? .subheadline.monospacedDigit().weight(.semibold) : .system(size: 24, weight: .heavy, design: .rounded).monospacedDigit())
                    .foregroundStyle(r.isNow ? quiet : text).fixedSize().padding(.top, r.isNow ? 8 : 3)
            }
        }
        .multilineTextAlignment(.leading) // a link centres its words
        .contentShape(.rect)
    }
    private func door(_ r: Shown) -> URL { Door.stop(code: up.trip?.shareCode ?? "", day: r.stop.dayNumber, id: r.stop.id).url }

    /// a line or two over the trip's own picture
    private func poster(_ points: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            if up.trip == nil { Image(systemName: "map.fill").font(.system(size: 26)).foregroundStyle(accent).widgetAccentable() }
            Spacer(minLength: 0)
            Text(headline.big).font(.system(size: points, weight: .heavy)).foregroundStyle(onPhoto ? .white : accent).lineLimit(2).minimumScaleFactor(0.55).widgetAccentable()
            if !headline.under.isEmpty { Text(headline.under).font(.subheadline.weight(.semibold)).foregroundStyle(text).lineLimit(2).minimumScaleFactor(0.85) }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    // MARK: Lock Screen

    @ViewBuilder private var rectangular: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let h = hero {
                HStack(spacing: 5) {
                    Image(systemName: h.stop.icon).font(.footnote.weight(.semibold))
                    Text(line(h)).font(.headline.monospacedDigit()).lineLimit(1)
                }.widgetAccentable()
                // both stops when each fits its line, otherwise the next one in full
                ViewThatFits(in: .horizontal) {
                    if let now {
                        VStack(alignment: .leading, spacing: 0) {
                            Text(h.stop.title).font(.headline)
                            Text("עכשיו: \(now.title)").font(.footnote).foregroundStyle(.secondary)
                        }.lineLimit(1)
                    }
                    Text(h.stop.title).font(.headline).lineLimit(2).minimumScaleFactor(0.85)
                }
            } else {
                Text(headline.big).font(.title3.bold()).lineLimit(1).minimumScaleFactor(0.7).widgetAccentable()
                if !headline.under.isEmpty { Text(headline.under).font(.subheadline).lineLimit(2).minimumScaleFactor(0.85) }
            }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
    /// "15:30", "מחר 09:30", "עכשיו", "עד 09:05"
    private func line(_ s: Shown) -> String {
        if s.isNow { return s.stop.transit?.arr.map { "עכשיו, עד \($0)" } ?? "עכשיו" }
        let bits = [s.when, s.stop.hour].compactMap { $0 }
        return bits.isEmpty ? "הבא בתור" : bits.joined(separator: " ")
    }

    private var circular: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 0) {
                if let h = hero {
                    if let when = h.when, h.stop.hour != nil { Text(when.replacingOccurrences(of: "יום ", with: "")).font(.system(size: 12, weight: .semibold)) }
                    else { Image(systemName: h.stop.icon).font(.system(size: 14, weight: .semibold)) }
                    Text(h.isNow ? "עכשיו" : h.stop.hour ?? h.when ?? "היום").font(.system(size: 17, weight: .bold, design: .rounded).monospacedDigit()).minimumScaleFactor(0.7).widgetAccentable()
                } else if case .waiting(let days, _) = up.state, days > 2 {
                    Text("\(days)").font(.system(size: 24, weight: .bold, design: .rounded)).minimumScaleFactor(0.6).widgetAccentable()
                    Text("ימים").font(.system(size: 12, weight: .semibold))
                } else {
                    Image(systemName: up.trip == nil ? "map.fill" : "suitcase.fill").font(.system(size: 18, weight: .semibold))
                    if let word = short { Text(word).font(.system(size: 13, weight: .bold)).minimumScaleFactor(0.7).widgetAccentable() }
                }
            }.lineLimit(1).padding(4)
        }
    }
    private var short: String? {
        switch up.state {
        case .waiting(let days, _): return days == 1 ? "מחר" : "יומיים"
        case .underWay(let day, _, _): return "יום \(day)"
        default: return nil
        }
    }

    private var inline: some View {
        // one line, beside the date: the mark keeps the hour on the right of the name
        if let h = hero { return Label("\u{200F}\(line(h)) \(h.stop.title)", systemImage: h.stop.icon) }
        let place = up.trip.map { ($0.destination ?? "").isEmpty ? $0.name : $0.destination! }
        return Label("\u{200F}" + [headline.big, place].compactMap { $0 }.joined(separator: " · "), systemImage: up.trip == nil ? "map.fill" : "suitcase.fill")
    }
}

/// what lies behind the words on the Home Screen
struct NextUpBack: View {
    let view: NextUpView
    @Environment(\.colorScheme) private var scheme
    var body: some View {
        if view.photographed, let c = view.cover {
            Color.black.overlay { Image(uiImage: c).resizable().scaledToFill() }.clipped()
                .overlay(LinearGradient(colors: [.black.opacity(0.05), .black.opacity(0.45), .black.opacity(0.85)], startPoint: .top, endPoint: .bottom))
        } else if scheme == .dark {
            LinearGradient(colors: [Color(red: 0.13, green: 0.145, blue: 0.25), .ink], startPoint: .top, endPoint: .bottom)
        } else {
            LinearGradient(colors: [.white, Color(red: 0.985, green: 0.955, blue: 0.925)], startPoint: .top, endPoint: .bottom)
        }
    }
}
