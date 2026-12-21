import SwiftUI

/// Port of AI_activity.java (TakykAI chat).
struct AIChatView: View {
    @Environment(AppState.self) private var state

    @State private var messages: [ChatMessage] = []
    @State private var input = ""
    @State private var loading = false
    @State private var sloganVisible = true
    @State private var showModelPicker = false
    @State private var typingID: UUID?
    @State private var typedCount = 0
    /// The request + typing animation of the latest reply; cancelled when a new message is sent.
    @State private var replyTask: Task<Void, Never>?
    @FocusState private var inputFocused: Bool

    private static let cacheKey = "chat_cache_messages"

    var body: some View {
        GreenHeaderPage(headerHeight: 70, macTitle: "TakykAI") {
            Text("TakykAI 🌿")
                .font(AppFont.framd(18, bold: true))
                .foregroundStyle(Color.white)
                .frame(maxWidth: .infinity)
                .frame(height: 44)
                .padding(.bottom, 12)
        } content: {
            VStack(spacing: 0) {
                ZStack {
                    if sloganVisible {
                        SloganView()
                            .padding(24)
                            .transition(.opacity)
                    } else {
                        chatList
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                // Tapping anywhere above the input bar puts the keyboard away.
                .contentShape(Rectangle())
                .simultaneousGesture(TapGesture().onEnded { inputFocused = false })
            }
            .safeAreaInset(edge: .bottom, spacing: 0) {
                VStack(spacing: 6) {
                    if loading {
                        ProgressView().tint(Palette.mainGreen)
                            .padding(8)
                            .glassPanel(Circle())
                    }
                    inputBar
                }
            }
        }
        .onChange(of: inputFocused) { _, focused in if focused { hideSlogan() } }
        .confirmationDialog("AI Model saýla", isPresented: $showModelPicker, titleVisibility: .visible) {
            Button("🤖 Gemini (Google)") { state.aiModel = .gemini }
            Button("🌙 Qamar AI") { state.aiModel = .qamar }
            Button("Ýap", role: .cancel) {}
        }
    }

    private var chatList: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(spacing: 8) {
                    ForEach(messages) { msg in
                        bubble(msg).id(msg.id)
                    }
                    Color.clear.frame(height: 1).id("bottom")
                }
                .padding(12)
            }
            .defaultScrollAnchor(.bottom)
            // Drag the messages down, or tap them, to put the keyboard away.
            .scrollDismissesKeyboard(.interactively)
            .onChange(of: messages.count) { proxy.scrollTo("bottom", anchor: .bottom) }
            .onChange(of: typedCount) { proxy.scrollTo("bottom", anchor: .bottom) }
        }
    }

    @ViewBuilder private func bubble(_ msg: ChatMessage) -> some View {
        if msg.isUser {
            HStack {
                Spacer(minLength: 50)
                Text(msg.text)
                    .font(AppFont.framd(16))
                    .foregroundStyle(Palette.kitaplar)
                    .textSelection(.enabled)
                    .padding(12)
                    .background(Palette.userBubble, in: RoundedRectangle(cornerRadius: 16))
            }
        } else {
            HStack {
                let shown = msg.id == typingID ? String(msg.text.prefix(typedCount)) : msg.text
                MarkdownView(markdown: shown)
                    .textSelection(.enabled)
                    .padding(12)
                    .background(Palette.aiBubble, in: RoundedRectangle(cornerRadius: 16))
                Spacer(minLength: 30)
            }
        }
    }

    private var inputBar: some View {
        GlassGroup(spacing: 10) {
        HStack(spacing: 8) {
            HStack(spacing: 4) {
                Button { showModelPicker = true } label: {
                    Text(state.aiModel == .qamar ? "🌙" : "🤖").font(.system(size: 22))
                        .frame(width: 40, height: 40)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("AI Model")
                TextField("", text: $input, prompt: Text("Sorag ýaz...").foregroundStyle(Color.primary.opacity(0.6)), axis: .vertical)
                    .textFieldStyle(.plain)
                    .font(AppFont.framd(16))
                    .foregroundStyle(Color.primary)
                    .lineLimit(1...5)
                    .focused($inputFocused)
                    .onSubmit(send)
                    // Return in an empty box: drop the blank line and close the keyboard.
                    .onChange(of: input) { _, new in
                        if new.contains("\n") && new.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                            input = ""
                            inputFocused = false
                        }
                    }
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .frame(minHeight: 50)
            .glassControl(.rect(cornerRadius: 25))

            Button(action: send) {
                Image(systemName: "paperplane.fill")
                    .font(.system(size: 18))
                    .foregroundStyle(Color.white)
                    .frame(width: 50, height: 50)
                    .contentShape(Circle())
                    .glassControl(Circle(), tint: Palette.mainGreen.opacity(0.9))
            }
            .buttonStyle(.plain)
            .disabled(loading)
            .accessibilityLabel("Send")
        }
        }
        .padding(.horizontal, 12)
        .padding(.bottom, 12)
        .padding(.top, 6)
    }

    private func hideSlogan() {
        guard sloganVisible else { return }
        withAnimation(.easeOut(duration: 0.4)) { sloganVisible = false }
        // Restore cached messages, as the Android app does once the slogan fades out.
        if messages.isEmpty, let data = UserDefaults.standard.data(forKey: Self.cacheKey),
           let cached = try? JSONDecoder().decode([ChatMessage].self, from: data) {
            messages = cached
        }
    }

    private func send() {
        let query = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !query.isEmpty, !loading else { return }
        hideSlogan()
        let history = messages
        messages.append(ChatMessage(text: query, isUser: true))
        input = ""
        saveCache()
        loading = true
        let model = state.aiModel, gKey = state.geminiKey, qKey = state.qamarKey
        // A previous reply may still be typing out: stop it (it then shows in full)
        // so two animations never share typingID / typedCount.
        replyTask?.cancel()
        replyTask = Task {
            let reply = await AIService.send(query, history: history, model: model, geminiKey: gKey, qamarKey: qKey)
            loading = false
            let msg = ChatMessage(text: reply, isUser: false)
            messages.append(msg)
            saveCache()
            await typeOut(msg)
        }
    }

    /// Typing animation (15 ms per character), then the full Markdown render.
    /// Stops early, showing the whole message, if the task is cancelled.
    private func typeOut(_ msg: ChatMessage) async {
        typingID = msg.id
        typedCount = 0
        let total = msg.text.count
        let step = max(1, total / 400) // keep long answers from taking minutes
        while typedCount < total, !Task.isCancelled {
            try? await Task.sleep(for: .milliseconds(15))
            guard !Task.isCancelled, typingID == msg.id else { break }
            typedCount = min(total, typedCount + step)
        }
        if typingID == msg.id { typingID = nil }
    }

    private func saveCache() {
        let recent = Array(messages.suffix(50))
        if let data = try? JSONEncoder().encode(recent) {
            UserDefaults.standard.set(data, forKey: Self.cacheKey)
        }
    }
}

/// Rotating typewriter slogans with a blinking final dot.
private struct SloganView: View {
    private static let slogans = [
        "TakykAI 🌿,\nTiz, Takyk, Düşnükli jogaplar berýär.",
        "TakykAI 🌿,\nAkylly kömekçiňiz, hemişe taýyn.",
        "TakykAI 🌿,\nMaglumaty çalt tapyň, wagt ýitirmäň.",
        "TakykAI 🌿,\nSoragyňyz bar bolsa, TakykAI şu ýerde.",
        "TakykAI 🌿,\nBilim bilen güýçlendirilen kömekçi.",
        "TakykAI 🌿,\nHer soraga dogry jogap.",
    ]
    @State private var shown = ""

    var body: some View {
        Text(shown)
            .font(AppFont.framd(40))
            .foregroundStyle(Palette.mainGreen)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .task { await loop() }
    }

    private func loop() async {
        var index = 0
        while !Task.isCancelled {
            let full = Self.slogans[index]
            let hasDot = full.hasSuffix(".")
            let body = hasDot ? String(full.dropLast()) : full
            for n in 0...body.count {
                shown = String(body.prefix(n))
                try? await Task.sleep(for: .milliseconds(40))
                if Task.isCancelled { return }
            }
            if hasDot {
                for _ in 0..<3 {
                    shown = body
                    try? await Task.sleep(for: .milliseconds(600))
                    shown = body + "."
                    try? await Task.sleep(for: .milliseconds(600))
                    if Task.isCancelled { return }
                }
            }
            try? await Task.sleep(for: .milliseconds(800))
            index = (index + 1) % Self.slogans.count
        }
    }
}
