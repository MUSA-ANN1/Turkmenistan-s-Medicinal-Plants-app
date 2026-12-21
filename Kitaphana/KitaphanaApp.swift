import SwiftUI

@main
struct KitaphanaApp: App {
    // The App keeps no state that changes after launch: iOS 26 may re-evaluate the
    // WindowGroup content on a background render thread, and main-actor state read
    // there traps. Everything that changes lives in AppRootView instead.
    @State private var state = AppState()

    init() {
        AppFont.registerBundledFonts()
    }

    var body: some Scene {
        WindowGroup {
            AppRootView(state: state)
        }
        #if os(macOS)
        .defaultSize(width: 992, height: 765)
        .windowResizability(.contentMinSize)
        #endif
    }
}

/// Root of the window: the app's screens with the splash screen on top for the first 3 seconds.
struct AppRootView: View {
    let state: AppState
    @State private var showSplash = true
    @State private var showUpdate = false

    /// Mirrors MainActivity.CURRENT_UPDATE_TEXT: shown once per change of this text.
    private static let updateTitle = "Täze mümkinçilikler"
    private static let updateText = "1. 7-nji kitap goşuldy.\n2. Näsazlyklar düzedildi.\n3. Programma has-da çaltlandyryldy."
    private static let lastSeenKey = "last_seen_update_text"

    var body: some View {
        ZStack {
            #if os(macOS)
            // Mac: build the window (sidebar, toolbar, search) only once the splash is gone.
            if !showSplash { RootView() }
            #else
            RootView()
            #endif
            if showSplash {
                SplashView(seasonal: state.autoSeasonIcon)
                    .transition(.opacity)
                    .zIndex(1)
            }
        }
        .environment(state)
        .tint(Palette.mainGreen)
        .task {
            SeasonIcon.apply(enabled: state.autoSeasonIcon)
            try? await Task.sleep(for: .seconds(3))
            withAnimation(.easeInOut(duration: 0.4)) { showSplash = false }
            if UserDefaults.standard.string(forKey: Self.lastSeenKey) != Self.updateText {
                showUpdate = true
            }
        }
        .alert(Self.updateTitle, isPresented: $showUpdate) {
            Button("OK") { UserDefaults.standard.set(Self.updateText, forKey: Self.lastSeenKey) }
        } message: {
            Text(Self.updateText)
        }
        #if os(macOS)
        .frame(minWidth: 420, idealWidth: 480, minHeight: 640, idealHeight: 860)
        #endif
    }
}
