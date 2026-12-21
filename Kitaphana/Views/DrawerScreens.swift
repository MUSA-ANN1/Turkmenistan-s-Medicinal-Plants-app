import SwiftUI

/// Header for tab root screens: the page title on the green band.
private struct TabHeader: View {
    let title: String
    var body: some View {
        Text(title)
            .font(AppFont.framd(20, bold: true))
            .foregroundStyle(Color.white)
            .frame(maxWidth: .infinity)
            .frame(height: 44)
            .padding(.bottom, 12)
    }
}

/// Header for pushed screens: a back button.
private struct PushedHeader: View {
    var body: some View { HeaderButtonRow { BackButton() } }
}

// MARK: - Saved (Saved.java)

struct SavedView: View {
    @Environment(AppState.self) private var state

    var body: some View {
        let saved = ContentStore.shared.allTopics(language: state.language)
            .filter { state.savedKeys.contains($0.key) }
        GreenHeaderPage(headerHeight: 70, macTitle: state.t("saved")) {
            TabHeader(title: state.t("saved"))
        } content: {
            VStack(spacing: 0) {
                if saved.isEmpty {
                    Image(systemName: "bookmark")
                        .font(.system(size: 44))
                        .foregroundStyle(Palette.kitaplar.opacity(0.5))
                        .padding(.top, 60)
                    Spacer()
                } else {
                    TopicList(items: saved)
                }
            }
        }
    }
}

// MARK: - Settings (Settings.java)

struct SettingsView: View {
    @Environment(AppState.self) private var state
    @State private var showLanguages = false

    var body: some View {
        @Bindable var state = state
        ZStack {
            GreenHeaderPage(headerHeight: 70, macTitle: state.t("settings")) {
                TabHeader(title: state.t("settings"))
            } content: {
                ScrollView {
                    VStack(alignment: .leading, spacing: 14) {

                        settingsCard {
                            HStack {
                                Text("General management")
                                    .font(AppFont.framd(15))
                                    .foregroundStyle(Color.white)
                                Spacer()
                                Button { withAnimation(.easeOut(duration: 0.2)) { showLanguages = true } } label: {
                                    Image(systemName: "globe")
                                        .font(.system(size: 22))
                                        .foregroundStyle(Color.white)
                                        .frame(width: 46, height: 46)
                                        .contentShape(Rectangle())
                                }
                                .buttonStyle(.plain)
                                .accessibilityLabel(state.t("Diller"))
                            }
                        }

                        #if os(iOS) // app icons can't change on the Mac
                        settingsCard {
                            Toggle(isOn: $state.autoSeasonIcon) {
                                Text("Season Icon")
                                    .font(AppFont.framd(16))
                                    .foregroundStyle(Color.white)
                            }
                            .toggleStyle(.switch)
                            .tint(Palette.switchOn)
                        }
                        #endif

                        settingsCard {
                            VStack(spacing: 0) {
                                linkRow(state.t("about_app"), "info.circle", .aboutApp)
                                Divider().overlay(Color.white.opacity(0.3)).padding(.vertical, 10)
                                linkRow(state.t("about_us"), "person.2", .aboutUs)
                            }
                        }
                    }
                    .padding(15)
                }
            }

            if showLanguages {
                LanguagePopup(isPresented: $showLanguages).transition(.opacity)
            }
        }
    }

    private func linkRow(_ title: String, _ icon: String, _ route: Route) -> some View {
        Button { state.path.append(route) } label: {
            HStack(spacing: 12) {
                Image(systemName: icon).frame(width: 24)
                Text(title).font(AppFont.framd(16))
                Spacer()
                Image(systemName: "chevron.right").font(.system(size: 14, weight: .semibold))
                    .opacity(0.7)
            }
            .foregroundStyle(Color.white)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }

    private func settingsCard<C: View>(@ViewBuilder _ content: () -> C) -> some View {
        content()
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Palette.mainGreen, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
    }
}

/// popup_language.xml
struct LanguagePopup: View {
    @Environment(AppState.self) private var state
    @Binding var isPresented: Bool

    var body: some View {
        ZStack {
            Color.black.opacity(0.25).ignoresSafeArea()
                .onTapGesture { close() }
            VStack(alignment: .leading, spacing: 10) {
                Text(state.t("Diller"))
                    .font(AppFont.framd(18, bold: true))
                    .foregroundStyle(Palette.textColor3)
                ForEach(AppLanguage.allCases) { lang in
                    CheckRow(title: state.t(lang.nameKey), isOn: Binding(
                        get: { state.language == lang },
                        set: { _ in state.language = lang; close() }
                    ))
                }
            }
            .padding(18)
            .frame(width: 250)
            .glassPanel(.rect(cornerRadius: 28), tint: Palette.backgroundPopup.opacity(0.6))
        }
    }

    private func close() { withAnimation(.easeOut(duration: 0.2)) { isPresented = false } }
}

// MARK: - About app (AboutApp.java)

struct AboutAppView: View {
    @Environment(AppState.self) private var state
    var body: some View {
        GreenHeaderPage(headerHeight: 70, macTitle: state.t("about_app")) {
            PushedHeader()
        } content: {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    HStack(spacing: 10) {
                        Image("baydak").resizable().scaledToFit().frame(height: 70)
                        Image("awtor").resizable().scaledToFill().frame(width: 90, height: 110)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                        Image("gerp").resizable().scaledToFit().frame(height: 70)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.top, 10)
                    Text(state.t("about_app"))
                        .font(AppFont.framd(25))
                        .foregroundStyle(Palette.kitaplar)
                    Text(state.t("about_app_ex"))
                        .font(AppFont.framd(20))
                        .foregroundStyle(Palette.kitaplar)
                        .textSelection(.enabled)
                }
                .padding(15)
                .padding(.bottom, 30)
            }
        }
    }
}

// MARK: - About us (AboutUs.java)

struct AboutUsView: View {
    @Environment(AppState.self) private var state
    @Environment(\.openURL) private var openURL

    var body: some View {
        GreenHeaderPage(headerHeight: 70, macTitle: state.t("about_us")) {
            PushedHeader()
        } content: {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text(state.t("about_us"))
                        .font(AppFont.framd(25))
                        .foregroundStyle(Palette.kitaplar)
                    Text(state.t("about_us_ex"))
                        .font(AppFont.framd(20))
                        .foregroundStyle(Palette.kitaplar)
                        .textSelection(.enabled)

                    VStack(spacing: 16) {
                        DeveloperCard(image: "moses",
                                      info: "Musa Annagulyýew\n\n\n◦ Android Software Engineer\n\n◦ UI/UX designer",
                                      github: "MUSA-ANN1")
                        DeveloperCard(image: "surai",
                                      info: "Suraý Annagulyýewa\n\n\n◦ Creative UI / UX Designer\n\n◦ Visual Design Architect",
                                      github: nil)
                        DeveloperCard(image: "smile",
                                      info: "Ysmaýyl Mämmetgeldiýew\n\n\n◦ Network & Systems Engineer\n\n◦ Infrastructure Specialist",
                                      github: "smile-web-tech")
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.top, 8)
                }
                .padding(15)
                .padding(.bottom, 30)
            }
        }
    }
}

/// A developer card on the About Us page, with an optional GitHub link underneath.
private struct DeveloperCard: View {
    @Environment(\.openURL) private var openURL
    let image: String
    let info: String
    let github: String?

    var body: some View {
        VStack(spacing: 8) {
            VStack(spacing: 10) {
                Image(image).resizable().scaledToFill()
                    .frame(width: 100, height: 100).clipShape(Circle())
                Text(info)
                    .font(AppFont.framd(11))
                    .foregroundStyle(Palette.whitishGreen)
                    .multilineTextAlignment(.center)
            }
            .frame(width: 160, height: 227)
            .background(Palette.mainGreen, in: RoundedRectangle(cornerRadius: 28, style: .continuous))

            if let github {
                Button { openURL(URL(string: "https://github.com/\(github)")!) } label: {
                    HStack(spacing: 6) {
                        Image("github").resizable().renderingMode(.template).scaledToFit()
                            .frame(width: 25, height: 25)
                        Text(github).font(AppFont.framd(11))
                    }
                    .foregroundStyle(Palette.textColor)
                    .frame(width: 160, height: 44)
                    .contentShape(Capsule())
                    .glassControl(Capsule(), tint: Palette.mainGreen.opacity(0.85))
                }
                .buttonStyle(.plain)
            }
        }
    }
}
