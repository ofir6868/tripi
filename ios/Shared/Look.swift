import SwiftUI

extension Color {
    static let ink = Color(red: 0.047, green: 0.055, blue: 0.110)      // #0c0e1c, the site's night
    static let card = Color(red: 0.094, green: 0.106, blue: 0.176)
    static let line = Color.white.opacity(0.09)
    static let paper = Color(red: 0.96, green: 0.95, blue: 0.93)
    static let dim = Color(red: 0.70, green: 0.71, blue: 0.78)
    static let amber = Color(red: 1.0, green: 0.588, blue: 0.290)      // #ff964a
    static let amberDeep = Color(red: 1.0, green: 0.408, blue: 0.251)  // #ff6840
    static let onAmber = Color(red: 0.13, green: 0.06, blue: 0.03)
}

extension Stop {
    /// the SF Symbol of what is done there
    var icon: String {
        switch transit?.mode ?? "" {
        case "flight", "plane": return "airplane"
        case "train", "rail": return "tram.fill"
        case "bus": return "bus.fill"
        case "ferry", "boat": return "ferry.fill"
        case "car", "drive": return "car.fill"
        default: break
        }
        switch category ?? "" {
        case "אוכל": return "fork.knife"
        case "היסטוריה", "תרבות": return "building.columns.fill"
        case "אמנות": return "paintpalette.fill"
        case "טבע": return "leaf.fill"
        case "נוף": return "mountain.2.fill"
        case "ים": return "beach.umbrella.fill"
        case "חיי לילה": return "moon.stars.fill"
        case "קניות": return "bag.fill"
        case "לינה": return "bed.double.fill"
        case "נסיעה": return "arrow.left.arrow.right"
        default: return "mappin"
        }
    }
}
