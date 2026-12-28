import UIKit
import CryptoKit

extension UIImage {
    /// no wider or taller than that, in pixels
    func fitted(_ most: CGFloat) async -> UIImage? {
        let w = size.width * scale, h = size.height * scale, by = min(1, most / max(w, h, 1))
        return await byPreparingThumbnail(ofSize: CGSize(width: w * by, height: h * by))
    }
}

/// Trip covers, kept on disk. Fetched once each, at the size a phone shows.
actor Pictures {
    private let dir: URL
    private let memory = NSCache<NSString, UIImage>()
    init(_ dir: URL) { self.dir = dir }

    func image(_ address: String?) async -> UIImage? {
        guard let address, !address.isEmpty, let url = URL(string: address, relativeTo: Site.root) else { return nil }
        if let held = memory.object(forKey: address as NSString) { return held }
        let name = SHA256.hash(data: Data(address.utf8)).prefix(12).map { String(format: "%02x", $0) }.joined()
        let file = dir.appending(path: name + ".jpg")
        if let kept = UIImage(contentsOfFile: file.path) { memory.setObject(kept, forKey: address as NSString); return kept }
        guard let (data, reply) = try? await URLSession.shared.data(from: url), (reply as? HTTPURLResponse)?.statusCode == 200,
              let full = UIImage(data: data) else { return nil }
        let scale = min(1, 1200 / max(full.size.width, full.size.height, 1))
        let fit = await full.byPreparingThumbnail(ofSize: CGSize(width: full.size.width * scale, height: full.size.height * scale)) ?? full
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        try? fit.jpegData(compressionQuality: 0.82)?.write(to: file, options: .atomic)
        memory.setObject(fit, forKey: address as NSString)
        return fit
    }
    func forget() { memory.removeAllObjects(); try? FileManager.default.removeItem(at: dir) }
}
