import SwiftUI
#if os(macOS)
import AppKit
#endif

/// Port of MainActivity: the 16 book covers, with search in the header.
struct HomeView: View {
    @Environment(AppState.self) private var state
    @State private var query = ""
    @State private var visibleBooks: [Int] = Array(1...ContentStore.bookCount)

    var body: some View {
        @Bindable var state = state
        GreenHeaderPage(headerHeight: 70, macTitle: state.t("Kitaplar")) {
            SearchField(placeholder: state.t("Gözle"), text: $query)
                .padding(.horizontal, 16)
                .padding(.bottom, 12)
        } content: {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    #if os(iOS) // the Mac shows it as the window title
                    Text(state.t("Kitaplar"))
                        .font(AppFont.framd(25))
                        .foregroundStyle(Palette.kitaplar)
                        .padding(.leading, 15)
                        .padding(.vertical, 5)
                    #endif
                    LazyVGrid(columns: columns, spacing: gridSpacing) {
                        ForEach(visibleBooks, id: \.self) { n in
                            BookCover(number: n, big: isFullScreen)
                        }
                    }
                    .padding(.top, 8)
                }
                .padding(15)
            }
            .scrollDismissesKeyboard(.immediately)
            #if os(macOS)
            .onGeometryChange(for: CGSize.self) { $0.size } action: { area = $0 }
            .onAppear { fullScreen = NSApp.keyWindow?.styleMask.contains(.fullScreen) ?? false }
            .onReceive(NotificationCenter.default.publisher(for: NSWindow.didEnterFullScreenNotification)) { _ in fullScreen = true }
            .onReceive(NotificationCenter.default.publisher(for: NSWindow.didExitFullScreenNotification)) { _ in fullScreen = false }
            #endif
        }
        .onAppear {
            query = state.searchText
            applyFilter()
        }
        .task(id: query) {
            // 100 ms debounce, as in setupSearchListener()
            try? await Task.sleep(for: .milliseconds(100))
            guard !Task.isCancelled else { return }
            state.searchText = query
            applyFilter()
        }
        .onChange(of: state.language) { applyFilter() }
        .macSearch($query, prompt: state.t("Gözle"))
    }

    #if os(macOS)
    /// Mac: pick the column count that makes all the covers as big as possible
    /// while still fitting the window, so they fill it without scrolling.
    @State private var area: CGSize = CGSize(width: 800, height: 600)
    private var gridSpacing: CGFloat { 20 }
    private var layout: (cols: Int, width: CGFloat) {
        let n = max(visibleBooks.count, 1)
        let w = area.width - 30, h = area.height - 30   // the grid's 15 pt padding
        var best = (cols: 1, width: CGFloat(0))
        for c in 1...n {
            let rows = (n + c - 1) / c
            let byWidth = (w - gridSpacing * CGFloat(c - 1)) / CGFloat(c)
            let byHeight = (h - gridSpacing * CGFloat(rows - 1)) / CGFloat(rows) * 160 / 227
            let cw = min(byWidth, byHeight)
            if cw > best.width { best = (c, cw) }
        }
        return (best.cols, max(best.width, 80))
    }
    /// Normal windows keep the usual cover size; only full screen fits every cover into one screen.
    @State private var fullScreen = false
    private var columns: [GridItem] {
        guard fullScreen else { return [GridItem(.adaptive(minimum: 150, maximum: 170), spacing: 20)] }
        return Array(repeating: GridItem(.fixed(layout.width), spacing: gridSpacing), count: layout.cols)
    }
    #else
    private var columns: [GridItem] { [GridItem(.adaptive(minimum: 150, maximum: 170), spacing: 20)] }
    private var gridSpacing: CGFloat { 10 }
    #endif

    private var isFullScreen: Bool {
        #if os(macOS)
        fullScreen
        #else
        false
        #endif
    }

    private func applyFilter() {
        let q = query
        let lang = state.language
        visibleBooks = (1...ContentStore.bookCount).filter {
            ContentStore.shared.bookMatches($0, query: q, language: lang)
        }
    }
}

private struct BookCover: View {
    @Environment(AppState.self) private var state
    let number: Int
    /// True in Mac full screen, where the cover fills its grid column.
    var big = false

    var body: some View {
        Button {
            state.path.append(.book(number))
        } label: {
            Image(coverName)
                .resizable()
                .scaledToFill()
                .frame(maxWidth: .infinity)
                .aspectRatio(160.0 / 227.0, contentMode: .fit)
                .frame(maxWidth: big ? .infinity : 160)
                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                .shadow(color: .black.opacity(0.2), radius: 3, y: 2)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Book \(number)")
    }

    /// The repo has no kitap13/kitap15 artwork; activity_main.xml shows kitap1 for those slots.
    private var coverName: String {
        number == 13 || number == 15 ? "kitap1" : "kitap\(number)"
    }
}
