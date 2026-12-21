import SwiftUI

/// Port of `ici.java`: the topics of one book, with search and the filter popup.
struct BookView: View {
    @Environment(AppState.self) private var state
    let book: Int

    @State private var query = ""
    @State private var allItems: [Topic] = []
    @State private var items: [Topic] = []

    var body: some View {
        ZStack {
            GreenHeaderPage(headerHeight: 70, macTitle: state.t("Kitaplar")) {
                HStack(spacing: 10) {
                    BackButton()
                    SearchField(placeholder: state.t("Gözle"), text: $query)
                    filterMenu
                }
                .padding(.horizontal, 14)
                .padding(.bottom, 12)
            } content: {
                TopicList(items: items)
            }
        }
        .onAppear {
            allItems = ContentStore.shared.topics(book: book, language: state.language)
            query = state.searchText
            applyFilters()
        }
        .onChange(of: [state.filterHeader, state.filterTopic, state.filterKey]) { applyFilters() }
        .macSearch($query, prompt: state.t("Gözle"))
        #if os(macOS)
        .toolbar {
            // Search first, then the filter to its right.
            if #available(macOS 26, *) {
                DefaultToolbarItem(kind: .search, placement: .primaryAction)
            }
            ToolbarItem(placement: .primaryAction) {
                filterMenu
                    .menuIndicator(.hidden)
                    .tint(Color.primary) // black in light mode, white in dark mode, not the app green
            }
        }
        #endif
        .task(id: query) {
            try? await Task.sleep(for: .milliseconds(120))
            guard !Task.isCancelled else { return }
            state.searchText = query
            applyFilters()
        }
    }

    /// Native iOS menu (like Photos' "…" menu): opens from the button with the system animation.
    private var filterMenu: some View {
        @Bindable var state = state
        return Menu {
            Section(state.t("Boýunça_süzüň")) {
                Toggle(state.t("Temaň_ady"), systemImage: "textformat", isOn: $state.filterHeader)
                Toggle(state.t("Tema"), systemImage: "leaf", isOn: $state.filterTopic)
                Toggle(state.t("Temaň_belgisi"), systemImage: "number", isOn: $state.filterKey)
            }
            // Icons in the default text colour: black in light mode, white in dark mode.
            .tint(.primary)
        } label: {
            #if os(macOS)
            Image(systemName: "line.3.horizontal.decrease")
                .foregroundStyle(.primary) // black in light mode, white in dark mode
            #else
            Image(systemName: "line.3.horizontal.decrease")
                .font(.system(size: 20, weight: .semibold))
                .foregroundStyle(Color.white)
                .frame(width: 44, height: 44)
                .contentShape(Circle())
                .glassControl(Circle(), tint: Palette.bluredMainGreen.opacity(0.3))
            #endif
        }
        #if os(iOS)
        .menuActionDismissBehavior(.disabled) // keep the menu open while toggling options
        .buttonStyle(.plain)
        #endif
        .accessibilityLabel(state.t("Boýunça_süzüň"))
    }

    private func applyFilters() {
        let q = TextSearch.normalize(query)
        guard !q.isEmpty else { items = allItems; return }
        items = allItems.filter {
            (state.filterHeader && $0.nHeader.contains(q))
                || (state.filterTopic && $0.nText.contains(q))
                || (state.filterKey && $0.nKey.contains(q))
        }
    }
}

/// RecyclerView of `item_card` cards.
struct TopicList: View {
    let items: [Topic]
    var body: some View {
        ScrollView {
            LazyVStack(spacing: 12) {
                ForEach(items) { TopicCard(topic: $0) }
            }
            .padding(.horizontal, 14)
            .padding(.top, 14)
            .padding(.bottom, 24)
        }
            .scrollDismissesKeyboard(.immediately)
    }
}

struct TopicCard: View {
    @Environment(AppState.self) private var state
    let topic: Topic

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(topic.header)
                .font(AppFont.framd(18, bold: true))
                .foregroundStyle(Palette.textColor)
                .frame(maxWidth: .infinity, alignment: .leading)
            Text(topic.text)
                .font(AppFont.framd(15))
                .foregroundStyle(Palette.textColor)
                .lineLimit(2)
                .truncationMode(.tail)
            HStack {
                Spacer()
                Button { state.toggleSaved(topic.key) } label: {
                    Image(systemName: state.isSaved(topic.key) ? "bookmark.fill" : "bookmark")
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundStyle(Palette.textColor)
                        .frame(width: 38, height: 38)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(state.t("saved"))
            }
            .padding(.vertical, 4)
        }
        .padding(.horizontal, 12)
        .padding(.top, 12)
        .background(Palette.mainGreen, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
        .contentShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
        .onTapGesture { state.path.append(.topic(topic.key)) }
    }
}

struct CheckRow: View {
    let title: String
    @Binding var isOn: Bool
    var body: some View {
        Button { isOn.toggle() } label: {
            HStack(spacing: 10) {
                Image(systemName: isOn ? "checkmark.square.fill" : "square")
                    .font(.system(size: 20))
                    .foregroundStyle(Palette.mainGreen)
                Text(title)
                    .font(AppFont.framd(16))
                    .foregroundStyle(Palette.textColor3)
                Spacer(minLength: 0)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
