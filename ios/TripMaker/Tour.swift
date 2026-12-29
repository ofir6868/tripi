import SwiftUI

/// What the app can do, in five pages: once by itself on a phone that has just installed it
/// (AppStore.touring), and again whenever it is asked for in the account tab. Every page names the
/// tab where its subject lives, and is drawn with the app's own rows and cards, so a change in
/// them reaches the tour too.
struct Tour: View {
    @Environment(AppStore.self) private var store
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.dynamicTypeSize) private var size
    @State private var at: Int? = 0
    @AccessibilityFocusState private var read: Int?

    struct Page { var tab: String; var icon: String; var title: String; var text: String }
    static let pages = [
        Page(tab: "טיול חדש", icon: "plus.circle.fill", title: "מסלול מוכן, יום אחרי יום", text: "בוחרים יעד, מספר ימים ומה אוהבים, וה-AI בונה את המסלול."),
        Page(tab: "הטיולים שלי", icon: "suitcase.fill", title: "משנים כל תחנה", text: "נוגעים בתחנה כדי לערוך אותה. צפי, עוזר ה-AI, עוזר עם שינויים, מלונות והמלצות."),
        Page(tab: "היום", icon: "sun.max.fill", title: "בטיול, רואים מה הלאה", text: "התחנה הבאה, מפה וניווט. המסלול נשמר בטלפון ונפתח גם בלי קליטה."),
        Page(tab: "הטיולים שלי", icon: "suitcase.fill", title: "מתכננים יחד", text: "שולחים קישור לטיול, ומי שמצטרף עורך איתכם. אפשר גם לחלק הוצאות."),
        Page(tab: "חשבון", icon: "person.crop.circle.fill", title: "תזכורות וכרטיסים", text: "מפעילים כאן תזכורות לטיול. כרטיס מהמייל משתפים לטריפ מייקר, והוא נשמר בטיול."),
    ]

    var body: some View {
        let n = at ?? 0, last = n == Self.pages.count - 1
        VStack(spacing: 0) {
            Button("דילוג") { store.endTour() }.font(.headline).foregroundStyle(Color.dim)
                .frame(minWidth: 60, minHeight: 44).opacity(last ? 0 : 1).disabled(last).accessibilityHidden(last)
                .frame(maxWidth: .infinity, alignment: .trailing).padding(.horizontal, 16)
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 0) {
                    ForEach(Self.pages.indices, id: \.self) { i in page(i).containerRelativeFrame(.horizontal).id(i).accessibilityHidden(i != n) }
                }.scrollTargetLayout()
            }
            .scrollTargetBehavior(.paging).scrollPosition(id: $at)
            HStack(spacing: 7) {
                ForEach(Self.pages.indices, id: \.self) { i in Capsule().fill(i == n ? Color.amber : Color.white.opacity(0.2)).frame(width: i == n ? 22 : 7, height: 7) }
            }
            .padding(.vertical, 18).accessibilityElement().accessibilityLabel("\(n + 1) מתוך \(Self.pages.count)")
            Button(!last ? "הבא" : store.trips.isEmpty ? "לתכנן טיול" : "סיום") {
                if !last { withAnimation(still ? nil : .snappy) { at = n + 1 }; read = n + 1; return }
                if store.trips.isEmpty { store.tab = .new }
                store.endTour()
            }.buttonStyle(MainButton()).accessibilityIdentifier("tour-next").frame(maxWidth: 560).padding(.horizontal, 20).padding(.bottom, 12)
        }
        .page().sensoryFeedback(.selection, trigger: at)
        #if DEBUG
        .onAppear { if store.isDemo, let i = Int(Demo.screen.dropFirst(4)) { at = i - 1 } }
        #endif
    }

    @ViewBuilder private func page(_ i: Int) -> some View {
        // the largest letters get the whole page, and it scrolls
        if size.isAccessibilitySize { ScrollView { words(i).padding(.vertical, 20) } }
        else {
            VStack(spacing: 24) {
                // a picture of the screen: nothing in it answers a finger or is read aloud
                Color.clear.overlay(alignment: .top) { picture(i).padding(18).dynamicTypeSize(...DynamicTypeSize.large) }
                    .background(Color.card.opacity(0.45)).clipShape(.rect(cornerRadius: 28))
                    .overlay(RoundedRectangle(cornerRadius: 28).strokeBorder(Color.line))
                    .frame(maxWidth: 520, maxHeight: 440).allowsHitTesting(false).accessibilityHidden(true)
                    .padding(.horizontal, 20)
                words(i).layoutPriority(1)
            }.frame(maxHeight: .infinity)
        }
    }

    private func words(_ i: Int) -> some View {
        let p = Self.pages[i]
        return VStack(spacing: 10) {
            Label(p.tab, systemImage: p.icon).font(.subheadline.weight(.semibold)).foregroundStyle(Color.amber).accessibilityLabel("בלשונית \(p.tab)")
            Text(p.title).font(.title.bold()).accessibilityAddTraits(.isHeader).accessibilityFocused($read, equals: i)
            Text(p.text).font(.body).foregroundStyle(Color.dim)
        }
        .multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: 520).padding(.horizontal, 24)
    }

    // MARK: the pictures

    @ViewBuilder private func picture(_ i: Int) -> some View {
        switch i {
        case 0: asked
        case 1: planned
        case 2: today
        case 3: together
        default: ready
        }
    }

    private var asked: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("לאן?").font(.title3.bold())
            HStack(spacing: 10) {
                ForEach(Place.popular.prefix(3)) { p in
                    Color.clear.frame(height: 130).overlay { Photo(url: p.photo) }.clipped()
                        .overlay(LinearGradient(colors: [.clear, .black.opacity(0.75)], startPoint: .center, endPoint: .bottom))
                        .overlay(alignment: .bottomLeading) { Text(p.name).font(.headline).foregroundStyle(.white).padding(10) }
                        .clipShape(.rect(cornerRadius: 18))
                        .overlay { if p.name == "רומא" { RoundedRectangle(cornerRadius: 18).strokeBorder(Color.amber, lineWidth: 3) } }
                }
            }
            Text("מי נוסע?").font(.title3.bold())
            chips(["זוג", "חברים", "עם ילדים"], on: ["זוג"])
            Text("מה אוהבים?").font(.title3.bold())
            chips(["אוכל ומסעדות", "טבע והליכות", "קניות", "היסטוריה ותרבות"], on: ["אוכל ומסעדות", "היסטוריה ותרבות"])
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    private func chips(_ all: [String], on: Set<String>) -> some View {
        Wrap(spacing: 8) {
            ForEach(all, id: \.self) { s in
                Text(s).font(.subheadline.weight(.semibold)).foregroundStyle(on.contains(s) ? Color.onAmber : Color.paper)
                    .padding(.horizontal, 14).frame(minHeight: 38).background(on.contains(s) ? Color.amber : Color.card, in: .capsule)
            }
        }
    }

    private static func stop(_ id: Int, _ time: String, _ title: String, _ note: String?, _ cat: String) -> Stop {
        Stop(id: id, dayNumber: 1, timeLabel: time, title: title, note: note, category: cat)
    }
    private static let day = [
        stop(1, "09:00", "מוזיאוני הוותיקן", "להזמין כרטיסים מראש", "אמנות"),
        stop(2, "12:30", "בזיליקת פטרוס הקדוש", nil, "תרבות"),
        stop(3, "15:00", "טירת סנט אנג'לו", nil, "נוף"),
        stop(4, "19:30", "ארוחת ערב בטרסטוורה", nil, "אוכל"),
    ]

    private var planned: some View {
        VStack(alignment: .leading, spacing: 18) {
            HStack(spacing: 8) {
                ForEach(1...4, id: \.self) { n in
                    VStack(spacing: 1) { Text("יום").font(.caption); Text("\(n)").font(.headline) }
                        .foregroundStyle(n == 2 ? Color.onAmber : Color.paper).frame(width: 52, height: 54)
                        .background(n == 2 ? Color.amber : Color.card, in: .rect(cornerRadius: 16))
                }
            }
            HStack { Image(systemName: "wand.and.stars"); Text("צ'אט, מלונות והמלצות") }.font(.subheadline.weight(.semibold))
                .frame(maxWidth: .infinity, minHeight: 46).background(Color.white.opacity(0.07), in: .rect(cornerRadius: 14))
            rows(Self.day, editable: true)
        }
    }
    private func rows(_ all: [Stop], next: Int? = nil, editable: Bool = false) -> some View {
        VStack(spacing: 0) { ForEach(all) { s in StopRow(stop: s, code: "", isNext: s.id == next, isLast: s.id == all.last?.id, edit: editable ? {} : nil) } }
    }

    private var today: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("התכנון של היום").font(.title3.bold()).foregroundStyle(Color.amber)
            NextCard(stop: Self.day[1], minutes: 25)
            rows(Array(Self.day.dropFirst()), next: 2)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }

    private var together: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("רומא עם החברים").font(.title3.bold())
            HStack(spacing: -10) {
                ForEach(["נ", "ד", "י", "ר"], id: \.self) { c in
                    Text(c).font(.headline).foregroundStyle(Color.onAmber).frame(width: 46, height: 46)
                        .background(Color.amber, in: .circle).overlay(Circle().strokeBorder(Color.ink, lineWidth: 3))
                }
            }
            line("square.and.arrow.up", "קישור לטיול", "tripmaker.co.il")
            line("fork.knife", "ארוחת ערב", "120 € · מתחלק בין 4")
            line("ticket.fill", "כרטיסים לוותיקן", "80 € · מתחלק בין 4")
        }.frame(maxWidth: .infinity, alignment: .leading)
    }

    private var ready: some View {
        VStack(alignment: .leading, spacing: 14) {
            line("bell.fill", "מחר יוצאים: רומא", "06:10 טיסה לרומא")
            line("bell.fill", "יום 2 · הוותיקן וטרסטוורה", "09:00 מוזיאוני הוותיקן ועוד 3")
            Text("שמור בטלפון הזה").font(.title3.bold()).padding(.top, 8)
            line("doc.fill", "כרטיס טיסה.pdf")
            line("doc.fill", "אישור מלון.pdf")
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    private func line(_ icon: String, _ title: String, _ more: String? = nil) -> some View {
        HStack(spacing: 12) {
            Image(systemName: icon).foregroundStyle(Color.amber).frame(width: 24)
            VStack(alignment: .leading, spacing: 1) {
                Text(title).font(.headline).lineLimit(1)
                if let more { Text(more).font(.subheadline).foregroundStyle(Color.dim).lineLimit(1) }
            }
            Spacer(minLength: 0)
        }.padding(14).cardBack(16)
    }
}
