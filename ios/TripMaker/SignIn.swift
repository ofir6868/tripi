import SwiftUI
import AuthenticationServices
import CryptoKit

enum SignIn {
    static func challenge(_ secret: String) -> String {
        Data(SHA256.hash(data: Data(secret.utf8))).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
    static func hex(_ s: String) -> String { SHA256.hash(data: Data(s.utf8)).map { String(format: "%02x", $0) }.joined() }
    static func secret() -> String { SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).base64EncodedString() } }

    struct Answer: Decodable { var token: String; var user: Person }
    struct Doors: Decodable { var google: Bool?; var appleApp: Bool? }
}

struct SignInSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Environment(\.webAuthenticationSession) private var browser
    var joining = false
    var done: (String, Person) -> Void = { _, _ in }

    @State private var doors = SignIn.Doors()
    @State private var isNew = false
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var trouble: String?
    @State private var busy = false
    @State private var nonce = SignIn.secret()

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 14) {
                    // Apple asks for its own button wherever another company's is shown
                    if doors.appleApp == true {
                        SignInWithAppleButton(isNew ? .signUp : .signIn) { r in
                            r.requestedScopes = [.fullName, .email]
                            r.nonce = SignIn.hex(nonce)
                        } onCompletion: { result in Task { await apple(result) } }
                            .signInWithAppleButtonStyle(.white).frame(height: 50).clipShape(.rect(cornerRadius: 14))
                        if doors.google == true {
                            Button("המשך עם Google") { Task { await google() } }.buttonStyle(QuietButton())
                        }
                        HStack { Rectangle().fill(Color.line).frame(height: 1); Text("או במייל").font(.footnote).foregroundStyle(Color.dim).fixedSize(); Rectangle().fill(Color.line).frame(height: 1) }
                            .padding(.vertical, 4)
                    }
                    if isNew { field("שם", text: $name).textContentType(.name) }
                    field("מייל", text: $email).textContentType(.username).keyboardType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled()
                    SecureField("סיסמה", text: $password).textContentType(isNew ? .newPassword : .password).modifier(Boxed())
                    if let trouble { Text(trouble).font(.footnote).foregroundStyle(Color.amber).frame(maxWidth: .infinity, alignment: .leading) }
                    Button { Task { await mail() } } label: { if busy { ProgressView().tint(Color.onAmber) } else { Text(isNew ? "פתיחת חשבון" : "כניסה") } }
                        .buttonStyle(MainButton())
                    Button(isNew ? "כבר יש לי חשבון" : "עוד אין לי חשבון") { withAnimation { isNew.toggle(); trouble = nil } }
                        .font(.subheadline).foregroundStyle(Color.paper).frame(minHeight: 44)
                }
                .padding(20).disabled(busy)
            }
            .page()
            .navigationTitle(isNew ? "חשבון חדש" : "כניסה").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("סגירה") { dismiss() } } }
        }
        .onAppear { isNew = joining }
        .task { if let d = try? await Site.call("/api/auth/providers", token: nil) { doors = (try? JSONDecoder().decode(SignIn.Doors.self, from: d)) ?? doors } }
    }
    private func field(_ label: String, text: Binding<String>) -> some View { TextField(label, text: text).modifier(Boxed()) }

    private func attempt(appleUser: String? = nil, _ work: () async throws -> SignIn.Answer) async {
        busy = true; trouble = nil
        defer { busy = false }
        do {
            let a = try await work()
            store.signIn(a.token, a.user)
            UserDefaults.standard.set(appleUser, forKey: "apple_user")
            done(a.token, a.user)
            dismiss()
        } catch let e as ASWebAuthenticationSessionError where e.code == .canceledLogin {
        } catch { trouble = (error as? Site.Trouble)?.message ?? "הכניסה לא הושלמה. נסו שוב" }
    }
    private func ask(_ path: String, _ body: [String: Any]) async throws -> SignIn.Answer {
        try JSONDecoder().decode(SignIn.Answer.self, from: try await Site.call(path, method: "POST", body: body, token: store.token))
    }
    private func mail() async {
        await attempt {
            if isNew { return try await ask("/api/auth/register", ["name": name, "email": email, "password": password]) }
            return try await ask("/api/auth/login", ["email": email, "password": password])
        }
    }
    private func apple(_ result: Result<ASAuthorization, Error>) async {
        guard case .success(let auth) = result, let c = auth.credential as? ASAuthorizationAppleIDCredential,
              let id = c.identityToken.flatMap({ String(data: $0, encoding: .utf8) }) else {
            if case .failure(let e) = result, (e as? ASAuthorizationError)?.code != .canceled { trouble = "הכניסה עם Apple לא הושלמה. נסו שוב" }
            return
        }
        let used = nonce
        nonce = SignIn.secret()
        await attempt(appleUser: c.user) {
            try await ask("/api/auth/apple/app", [
                "identityToken": id, "nonce": used,
                "code": c.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? "",
                "name": ["firstName": c.fullName?.givenName ?? "", "lastName": c.fullName?.familyName ?? ""],
            ])
        }
    }
    private func google() async {
        await attempt {
            let secret = SignIn.secret()
            var u = URLComponents(url: Site.root.appending(path: "api/auth/google"), resolvingAgainstBaseURL: false)!
            u.queryItems = [URLQueryItem(name: "app", value: SignIn.challenge(secret))]
            if store.person?.guest == true, let t = store.token { u.queryItems?.append(URLQueryItem(name: "guest", value: t)) }
            let back = try await browser.authenticate(using: u.url!, callbackURLScheme: "tripmaker")
            guard let code = URLComponents(url: back, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "code" })?.value else {
                throw Site.Trouble(message: "הכניסה עם Google לא הושלמה. נסו שוב", status: 0)
            }
            return try await ask("/api/auth/app", ["code": code, "secret": secret])
        }
    }
}

struct Boxed: ViewModifier {
    func body(content: Content) -> some View {
        content.padding(.horizontal, 14).frame(minHeight: 50).background(Color.white.opacity(0.06), in: .rect(cornerRadius: 14)).foregroundStyle(Color.paper)
    }
}
