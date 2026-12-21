import SwiftUI

/// Port of `Tema.java`: header + full text, search highlighting, pinch-to-resize, selectable text.
struct TopicView: View {
    @Environment(AppState.self) private var state
    let topicKey: String

    @State private var pinchBase: Double?
    @State private var scaleBadge: Int?
    @State private var badgeTask: Task<Void, Never>?

    var body: some View {
        let topic = ContentStore.shared.topic(key: topicKey, language: state.language)
        let header = topic?.header ?? ""
        let text = topic?.text ?? "Resource not found: \(topicKey)\(state.language.rawValue)"
        let scale = state.textScale

        GreenHeaderPage(headerHeight: 0, keepOnMac: true) {
            ZStack(alignment: .topLeading) {
                Text(highlighted(header, bold: true))
                    .font(AppFont.framd(22 * scale, bold: true))
                    .foregroundStyle(Palette.textColor2)
                    .multilineTextAlignment(.center)
                    .lineSpacing(4)
                    .tracking(0.4)
                    .frame(maxWidth: .infinity)
                    .padding(.horizontal, 44)
                    .padding(.vertical, 25)
                    .textSelection(.enabled)
                BackButton().padding(.leading, 14).padding(.top, 4)
            }
        } content: {
            ScrollView {
                Text(highlighted(text, bold: false))
                    .font(AppFont.framd(18 * scale))
                    .foregroundStyle(Palette.textColor3)
                    .lineSpacing(6)
                    .tracking(0.18)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .textSelection(.enabled)
                    .padding(.horizontal, 20)
                    .padding(.top, 10)
                    .padding(.bottom, 40)
            }
            .scrollBounceBehavior(.basedOnSize)
        }
        .simultaneousGesture(
            MagnifyGesture()
                .onChanged { value in
                    let base = pinchBase ?? state.textScale
                    if pinchBase == nil { pinchBase = base }
                    let s = min(max(base * value.magnification, 0.7), 1.6)
                    state.textScale = s
                    showBadge(Int(s * 100))
                }
                .onEnded { _ in pinchBase = nil }
        )
        .overlay(alignment: .bottom) {
            if let scaleBadge {
                Text("\(scaleBadge)%")
                    .font(.callout.weight(.semibold))
                    .foregroundStyle(Palette.textColor3)
                    .padding(.horizontal, 18)
                    .padding(.vertical, 10)
                    .glassPanel(Capsule())
                    .padding(.bottom, 40)
                    .transition(.opacity)
            }
        }
        #if os(macOS)
        .onKeyPress(characters: ["+", "="]) { _ in zoom(by: 0.1); return .handled }
        .onKeyPress(characters: ["-"]) { _ in zoom(by: -0.1); return .handled }
        #endif
    }

    private func zoom(by delta: Double) {
        let s = min(max(state.textScale + delta, 0.7), 1.6)
        state.textScale = s
        showBadge(Int(s * 100))
    }

    private func showBadge(_ percent: Int) {
        withAnimation(.easeOut(duration: 0.15)) { scaleBadge = percent }
        badgeTask?.cancel()
        badgeTask = Task {
            try? await Task.sleep(for: .seconds(2))
            guard !Task.isCancelled else { return }
            withAnimation { scaleBadge = nil }
        }
    }

    /// highlightText(): underline + bold every accent-insensitive match of the search text.
    private func highlighted(_ text: String, bold: Bool) -> AttributedString {
        var attributed = AttributedString(text)
        let q = state.searchText
        guard !q.trimmingCharacters(in: .whitespaces).isEmpty else { return attributed }
        for range in TextSearch.ranges(of: q, in: text) {
            guard let lower = AttributedString.Index(range.lowerBound, within: attributed),
                  let upper = AttributedString.Index(range.upperBound, within: attributed) else { continue }
            attributed[lower..<upper].underlineStyle = .single
            attributed[lower..<upper].inlinePresentationIntent = .stronglyEmphasized
        }
        return attributed
    }
}
