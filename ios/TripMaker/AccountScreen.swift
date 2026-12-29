import SwiftUI

struct AccountScreen: View {
    @Environment(AppStore.self) private var store
    @Environment(\.openURL) private var openURL
    @State private var signIn = false
    @State private var leaving = false
    @State private var deleting = false
    @State private var coding = false
    @State private var writing = false
    @State private var blocked = false
    @State private var appleLeft = false
    @State private var trouble: String?

    var body: some View {
        let guest = store.person?.guest ?? true
        NavigationStack {
            List {
                Section {
                    if guest {
                        Button("כניסה או פתיחת חשבון") { signIn = true }.font(.headline)
                    } else if let p = store.person {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(p.name).font(.headline)
                            if let e = p.email, !e.hasSuffix("privaterelay.appleid.com") { Text(e).font(.subheadline).foregroundStyle(Color.dim) }
                        }
                    }
                }.listRowBackground(Color.card)
                if !guest {
                    Section { Button("כניסה לאתר במחשב") { coding = true }.foregroundStyle(Color.paper) }.listRowBackground(Color.card)
                }
                Section {
                    Toggle("תזכורות לפני הטיול ובמהלכו", isOn: Binding(get: { store.remindersOn }, set: { on in
                        Task { await store.setReminders(on); if on && !store.remindersOn { blocked = true } }
                    }))
                    if store.person != nil {
                        Toggle("תכנון עם AI (OpenAI)", isOn: Binding(get: { store.person?.aiOk ?? false }, set: { ok in
                            Task { do { try await store.setAI(ok) } catch { trouble = error.localizedDescription } }
                        }))
                    }
                }.tint(Color.amberDeep).listRowBackground(Color.card)
                Section {
                    Button("הדרכה על האפליקציה") { store.touring = true }
                    Button("עזרה ודיווח") { writing = true }
                    Link("מדיניות פרטיות", destination: Site.root.appending(path: "privacy"))
                    Link("תנאי שימוש", destination: Site.root.appending(path: "terms"))
                }.foregroundStyle(Color.paper).listRowBackground(Color.card)
                if store.person != nil {
                    Section {
                        if !guest { Button("יציאה") { leaving = true }.foregroundStyle(Color.paper) }
                        Button(guest ? "מחיקת כל הנתונים שלי" : "מחיקת החשבון", role: .destructive) { deleting = true }.foregroundStyle(.red)
                    }.listRowBackground(Color.card)
                }
            }
            .scrollContentBackground(.hidden).page().navigationTitle("חשבון")
            .sheet(isPresented: $signIn) { SignInSheet() }
            .sheet(isPresented: $deleting) { DeleteSheet { appleLeft = true } }
            .sheet(isPresented: $writing) { SupportSheet() }
            .sheet(isPresented: $coding) { CodeSheet().presentationDetents([.medium]) }
            .alert("החשבון נמחק", isPresented: $appleLeft) { Button("אישור") {} } message: { Text("כדי לנתק גם את Apple: הגדרות, השם שלכם, כניסה עם Apple, טריפ מייקר") }
            #if DEBUG
            .onAppear { if store.isDemo { signIn = Demo.screen == "signin"; deleting = Demo.screen == "delete"; coding = Demo.screen == "code"; writing = Demo.screen == "support" } }
            #endif
            .confirmationDialog("לצאת מהחשבון? הטיולים יישארו באתר", isPresented: $leaving, titleVisibility: .visible) { Button("יציאה", role: .destructive) { store.signOut() }; Button("ביטול", role: .cancel) {} }
            .alert("ההתראות כבויות בהגדרות האייפון", isPresented: $blocked) {
                Button("להגדרות") { openURL(URL(string: UIApplication.openNotificationSettingsURLString)!) }
                Button("לא עכשיו", role: .cancel) {}
            }
            .alert(trouble ?? "", isPresented: Binding(get: { trouble != nil }, set: { if !$0 { trouble = nil } })) { Button("אישור") {} }
        }
    }
}

/// A question, a fault, or something the AI wrote that it should not have: straight to the
/// people who run the site (routes/reports.js /api/support), from any screen that opens it.
struct SupportSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    var kind = "help"
    var code: String?
    @State private var about = "help"
    @State private var text = ""
    @State private var email = ""
    @State private var busy = false
    @State private var sent = false
    @State private var trouble: String?

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Picker("על מה?", selection: $about) {
                        Text("שאלה או תקלה").tag("help"); Text("תוכן שה-AI כתב").tag("ai"); Text("תוכן של מישהו אחר").tag("content")
                    }
                    TextField("מה קרה?", text: $text, axis: .vertical).lineLimit(4...10)
                }.listRowBackground(Color.card)
                Section {
                    TextField("מייל לתשובה", text: $email).keyboardType(.emailAddress).textContentType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled()
                }.listRowBackground(Color.card)
                if let trouble { Text(trouble).font(.footnote).foregroundStyle(Color.amber).listRowBackground(Color.clear) }
            }
            .tint(Color.amber).scrollContentBackground(.hidden).page()
            .navigationTitle("עזרה ודיווח").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("סגירה") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    if busy { ProgressView() } else { Button("שליחה") { Task { await send() } }.disabled(text.trimmingCharacters(in: .whitespacesAndNewlines).count < 3) }
                }
            }
            .alert("קיבלנו, תודה", isPresented: $sent) { Button("אישור") { dismiss() } }
        }
        .onAppear { about = kind; if let e = store.person?.email, !e.hasSuffix("privaterelay.appleid.com") { email = e } }
    }
    private func send() async {
        busy = true; trouble = nil
        defer { busy = false }
        do {
            _ = try await Site.call("/api/support", method: "POST", body: ["kind": about, "text": text, "email": email, "code": code ?? ""], token: store.token)
            sent = true
        } catch { trouble = error.localizedDescription }
    }
}

/// The way to the same trips on a computer, whatever this person signed in with: a phone
/// sign-in with Apple leaves no password to type there (routes/auth.js /api/auth/code).
struct CodeSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var code: String?
    @State private var trouble: String?

    var body: some View {
        NavigationStack {
            VStack(spacing: 18) {
                if let code {
                    Text(code).font(.system(size: 44, weight: .bold, design: .monospaced)).minimumScaleFactor(0.6).lineLimit(1)
                        .foregroundStyle(Color.amber).textSelection(.enabled).environment(\.layoutDirection, .leftToRight)
                        .accessibilityLabel(code.map(String.init).joined(separator: " "))
                    Text("ב-tripmaker.co.il לוחצים על התחברות, ואז על \"כניסה עם קוד מהאפליקציה\"").multilineTextAlignment(.center)
                    Text("הקוד טוב לעשר דקות").font(.subheadline).foregroundStyle(Color.dim)
                } else if let trouble { Text(trouble).multilineTextAlignment(.center) } else { ProgressView() }
            }
            .padding(24).frame(maxWidth: .infinity, maxHeight: .infinity).page()
            .navigationTitle("כניסה לאתר במחשב").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("סגירה") { dismiss() } } }
        }
        .task {
            #if DEBUG
            if store.isDemo { code = "K7MR-4WXD"; return }
            #endif
            struct Answer: Decodable { var code: String }
            do { code = try JSONDecoder().decode(Answer.self, from: try await Site.call("/api/auth/code", method: "POST", token: store.token)).code }
            catch { trouble = error.localizedDescription }
        }
    }
}

/// The same deletion as on the site (lib/delete-account.js): first what will go, then gone.
struct DeleteSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    var appleLeft: () -> Void = {}
    struct Preview: Decodable {
        struct Passed: Decodable { var title: String?; var to: String? }
        var trips: Int; var title: String?; var passed: [Passed]; var joined: Int; var has_password: Bool
    }
    @State private var preview: Preview?
    @State private var password = ""
    @State private var trouble: String?
    @State private var busy = false

    var body: some View {
        let guest = store.person?.guest ?? false
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if let p = preview {
                        Text("אי אפשר לשחזר אחרי המחיקה").font(.headline)
                        ForEach(lines(p), id: \.self) { l in Label(l, systemImage: "circle.fill").labelStyle(Dotted()).foregroundStyle(Color.dim) }
                        if p.has_password { SecureField("סיסמה", text: $password).textContentType(.password).modifier(Boxed()) }
                        if let trouble { Text(trouble).font(.footnote).foregroundStyle(Color.amber) }
                        Button { Task { await go() } } label: { if busy { ProgressView() } else { Text("מחיקה לתמיד") } }
                            .font(.headline).foregroundStyle(.white).frame(maxWidth: .infinity, minHeight: 50)
                            .background(Color.red.opacity(0.85), in: .rect(cornerRadius: 16)).buttonStyle(.plain)
                            .disabled(busy || (p.has_password && password.isEmpty)).opacity(p.has_password && password.isEmpty ? 0.45 : 1)
                    } else if let trouble { Text(trouble) } else { ProgressView().frame(maxWidth: .infinity).padding(.top, 60) }
                }.padding(20)
            }
            .page().navigationTitle(guest ? "למחוק את כל הנתונים?" : "למחוק את החשבון?").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("ביטול") { dismiss() } } }
        }
        .interactiveDismissDisabled(busy)
        .task {
            #if DEBUG
            if store.isDemo { preview = Preview(trips: 3, title: nil, passed: [.init(title: "יוון עם החברים", to: "דנה")], joined: 1, has_password: true); return }
            #endif
            do { preview = try JSONDecoder().decode(Preview.self, from: try await Site.call("/api/me/delete", token: store.token)) }
            catch { trouble = error.localizedDescription }
        }
    }
    private func lines(_ p: Preview) -> [String] {
        var out: [String] = []
        if p.trips == 1 { out.append("\"\(p.title ?? "הטיול")\" יימחק") } else if p.trips > 1 { out.append("\(p.trips) הטיולים שלכם יימחקו") }
        for t in p.passed.prefix(4) { out.append("\"\(t.title ?? "")\" יעבור ל\(t.to ?? "משתתף אחר")") }
        if p.passed.count > 4 { out.append("ועוד \(p.passed.count - 4) טיולים משותפים יעברו למשתתפים שלהם") }
        if p.joined > 0 { out.append(p.joined == 1 ? "תצאו מהטיול שהצטרפתם אליו" : "תצאו מ-\(p.joined) טיולים שהצטרפתם אליהם") }
        if !p.passed.isEmpty || p.joined > 0 { out.append("בהוצאות המשותפות יופיע \"משתתף שעזב\" במקום השם שלכם") }
        return out
    }
    private func go() async {
        busy = true; trouble = nil
        defer { busy = false }
        do {
            let said = try await Site.call("/api/me/delete", method: "POST", body: ["confirm": true, "password": password], token: store.token)
            let left = (try? JSONSerialization.jsonObject(with: said) as? [String: Any])?["apple_left"] as? Bool ?? false
            store.signOut()
            dismiss()
            if left { try? await Task.sleep(for: .milliseconds(600)); appleLeft() }
        } catch { trouble = error.localizedDescription }
    }
}
private struct Dotted: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) { configuration.icon.font(.system(size: 5)).foregroundStyle(Color.amber); configuration.title }
    }
}
