import SwiftUI

/// Native tab bar: Home, Chat, Saved, Settings — each tab with its own navigation stack.
struct RootView: View {
    @Environment(AppState.self) private var state

    var body: some View {
        @Bindable var state = state
        #if os(macOS)
        // Mac: native sidebar with the pages on the left, the page on the right.
        NavigationSplitView {
            List(selection: Binding<Screen?>(get: { state.screen }, set: { if let s = $0 { state.screen = s } })) {
                sidebarRow(.home, "home", "house")
                sidebarRow(.chat, "TakykAI", "bubble.left.and.text.bubble.right")
                sidebarRow(.saved, "saved", "bookmark")
                sidebarRow(.settings, "settings", "gearshape")
            }
            .navigationSplitViewColumnWidth(min: 180, ideal: 220)
        } detail: {
            switch state.screen {
            case .home: TabStack(screen: .home) { HomeView() }.id(Screen.home)
            case .chat: TabStack(screen: .chat) { AIChatView() }.id(Screen.chat)
            case .saved: TabStack(screen: .saved) { SavedView() }.id(Screen.saved)
            case .settings: TabStack(screen: .settings) { SettingsView() }.id(Screen.settings)
            }
        }
        .tint(Palette.mainGreen)
        #else
        TabView(selection: $state.screen) {
            tab(.home, "home", "house.fill") { HomeView() }
            tab(.chat, "TakykAI", "bubble.left.and.text.bubble.right.fill") { AIChatView() }
            tab(.saved, "saved", "bookmark.fill") { SavedView() }
            tab(.settings, "settings", "gearshape.fill") { SettingsView() }
        }
        .tint(Palette.mainGreen)
        #endif
    }

    #if os(macOS)
    private func sidebarRow(_ screen: Screen, _ key: String, _ icon: String) -> some View {
        Label(key == "TakykAI" ? "TakykAI" : state.t(key), systemImage: icon).tag(screen)
    }
    #endif

    private func tab<C: View>(_ screen: Screen, _ key: String, _ icon: String,
                              @ViewBuilder _ root: () -> C) -> some View {
        TabStack(screen: screen) { root() }
            .tabItem {
                Label {
                    Text(key == "TakykAI" ? "TakykAI" : state.t(key))
                } icon: {
                    Image(systemName: icon)
                }
                .environment(\.symbolVariants, .fill)
            }
            .tag(screen)
    }
}

private struct TabStack<Root: View>: View {
    @Environment(AppState.self) private var state
    let screen: Screen
    @ViewBuilder var root: Root

    var body: some View {
        NavigationStack(path: Binding(
            get: { state.paths[screen] ?? [] },
            set: { state.paths[screen] = $0 }
        )) {
            root.navigationDestination(for: Route.self) { route in
                switch route {
                case .book(let n): BookView(book: n)
                case .topic(let key): TopicView(topicKey: key)
                case .aboutApp: AboutAppView()
                case .aboutUs: AboutUsView()
                }
            }
        }
    }
}

/// A round Liquid Glass icon button used in headers.
struct GlassIconButton: View {
    let systemImage: String
    var size: CGFloat = 20
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: systemImage)
                .font(.system(size: size, weight: .semibold))
                .foregroundStyle(Color.white)
                .frame(width: 44, height: 44)
                .contentShape(Circle())
                .glassControl(Circle(), tint: Palette.bluredMainGreen.opacity(0.3))
        }
        .buttonStyle(.plain)
    }
}

/// Back button used on pushed screens (the Android app relied on the system back button).
struct BackButton: View {
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        #if os(macOS)
        EmptyView() // the Mac toolbar has its own native back button
        #else
        GlassIconButton(systemImage: "chevron.left") { dismiss() }
            .accessibilityLabel("Back")
        #endif
    }
}

/// The search field, as a Liquid Glass capsule.
struct SearchField: View {
    let placeholder: String
    @Binding var text: String
    var tint: Color = Palette.bluredMainGreen.opacity(0.3)

    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: "magnifyingglass")
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(Color.white.opacity(0.8))
                .frame(width: 28)
            TextField("", text: $text, prompt: Text(placeholder).foregroundStyle(Color.white.opacity(0.85)))
                .textFieldStyle(.plain)
                .font(AppFont.framd(20))
                .foregroundStyle(Color.white)
                .autocorrectionDisabled()
                #if os(iOS)
                .textInputAutocapitalization(.never)
                #endif
            if !text.isEmpty {
                Button { text = "" } label: {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 18))
                        .foregroundStyle(Color.white.opacity(0.8))
                        .frame(width: 36, height: 44)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.borderless)
            }
        }
        .padding(.horizontal, 12)
        .frame(height: 50)
        // Not interactive: the field holds its own clear button, which must get its taps.
        .glassControl(.rect(cornerRadius: 25), tint: tint, interactive: false)
    }
}

/// Compact header row: one glass button on the left.
struct HeaderButtonRow<Leading: View>: View {
    @ViewBuilder var leading: Leading
    var body: some View {
        HStack { leading; Spacer() }
            .padding(.leading, 14)
            .padding(.bottom, 12)
    }
}

/// Common page scaffold: a rounded, green-tinted Liquid Glass header floating over the page.
/// Scrolling content passes underneath the header.
struct GreenHeaderPage<Header: View, Content: View>: View {
    var headerHeight: CGFloat = 125
    /// On the Mac the green header is replaced by the native toolbar, unless the page keeps it.
    var keepOnMac = false
    /// Native window title on the Mac.
    var macTitle: String? = nil
    @ViewBuilder var header: Header
    @ViewBuilder var content: Content

    var body: some View {
        #if os(macOS)
        Group {
            if keepOnMac { page } else {
                content
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                    .background(Palette.page.ignoresSafeArea())
            }
        }
        .navigationTitle(macTitle ?? "")
        // No grey toolbar band (it showed in full screen): the page colour runs to the top.
        .toolbarBackground(.hidden, for: .windowToolbar)
        #else
        page
        #endif
    }

    private var page: some View {
        content
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .safeAreaInset(edge: .top, spacing: 0) {
                header
                    .frame(maxWidth: .infinity)
                    .frame(minHeight: headerHeight, alignment: .bottom)
                    .background {
                        #if os(macOS)
                        // Mac: a card rounded on all four corners, set in from the window edges.
                        Color.clear
                            .glassPanel(RoundedRectangle(cornerRadius: 28, style: .continuous),
                                        tint: Palette.mainGreen.opacity(0.75))
                        #else
                        Color.clear
                            .glassPanel(Tegelek(radius: 28), tint: Palette.mainGreen.opacity(0.75))
                            .ignoresSafeArea(edges: .top)
                        #endif
                    }
                    #if os(macOS)
                    .padding(.horizontal, 16)
                    .padding(.top, 8)
                    #endif
            }
            .background(Palette.page.ignoresSafeArea())
            #if os(iOS)
            .toolbar(.hidden, for: .navigationBar)
            .navigationBarBackButtonHidden(true)
            #endif
    }
}


extension View {
    /// Native window title on the Mac; nothing on iPhone (the green header shows it there).
    @ViewBuilder func macTitle(_ title: String) -> some View {
        #if os(macOS)
        navigationTitle(title)
        #else
        self
        #endif
    }

    /// Native toolbar search field on the Mac; the iPhone uses the header's SearchField.
    @ViewBuilder func macSearch(_ text: Binding<String>, prompt: String) -> some View {
        #if os(macOS)
        searchable(text: text, placement: .toolbar, prompt: prompt)
        #else
        self
        #endif
    }
}
