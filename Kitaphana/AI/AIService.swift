import Foundation

struct ChatMessage: Codable, Identifiable, Equatable, Sendable {
    var id = UUID()
    let text: String
    let isUser: Bool

    enum CodingKeys: String, CodingKey { case text, isUser }
    init(text: String, isUser: Bool) { self.text = text; self.isUser = isUser }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        text = try c.decode(String.self, forKey: .text)
        isUser = try c.decode(Bool.self, forKey: .isUser)
    }
}

/// Port of the Gemini / Qamar calls in AI_activity.java.
enum AIService {
    static let geminiModel = "gemini-2.5-flash-lite"
    static let qamarModel = "Qamar2"
    static let qamarURL = URL(string: "http://api.qamar.asia:7777/v1/chat/completions")!
    static let failureText = "❌ Haýyş edýäs, internediňizi barlaň, modeli çalşyp görüň ýa-da soňrak täzeden synanyşyň"

    static let appInfo = """
    Türkmenistanyň Dermanlyk Ösümlikleri goşundysy barada maglumat:
    Bu goşundy Türkmenistanyň dermanlyk ösümlikleri atly 16 jiltden ybarat gollanmadyr.
    Diller: türkmen, iňlis, rus, ýapon, ispan.
    Aýratynlyklary: internet bolmasa-da işleýär, gözleg, süzgüç, sahypa belgisi, garaňky tema, köp dilli goldaw, AI kömekçi.
    Ulanylyşy: 17 jilt bar, her kitapda ösümligiň ady, beýany, ylmy ady we bejeriş ulanylşy görkezilýär.
    Talyplara, mugallymlara we tebigy lukmançylyk bilen gyzyklanýanlara niýetlenendir.
    Mazmuny Türkmenistanyň Milli Lideri, Gahryman Arkadag Gurbanguly Berdimuhamedowyň eserinden alyndy.
    """

    static let developerInfo = """
    Bu programmany Musa Annagulyýew döretdi.
    GitHub: MUSA-ANN1 (https://github.com/MUSA-ANN1)
    Başga şahsy maglumat berme.
    """

    static let systemPrompt = """
    Seniň adyň TakykAI 🌿
    Sen peýdaly we dostlukly AI kömekçi.
    Ulanyjy haýsy dilde ýazsa şol dilde jogap ber.
    Jogaplaryňy Markdown formatda we emojiler bilen ýaz.
    Gysgaça we anyk jogap ber.
    ÜNS BER: Eger ulanyja salgy bermeli bolsa, hemişe Gysga (Inline) görnüşünde ber!!! Ulgamly (Reference) görnüşde hiç haçan berme (Ulanyjy soramadyk bolsa salgyň görnüşini aýtma)!!!

    Eger ulanyjy bu goşundy ýa-da programma barada sorasa şu maglumaty ulan:
    \(appInfo)

    Eger ulanyjy developer ýa-da Musa barada sorasa şu maglumaty ulan (diňe soralanyny ber):
    \(developerInfo)
    """

    /// Sends `query` with the recent conversation `history` (which does not include `query`).
    static func send(_ query: String, history: [ChatMessage], model: AIModel, geminiKey: String, qamarKey: String) async -> String {
        do {
            switch model {
            case .gemini: return try await gemini(query, history: history, key: geminiKey)
            case .qamar: return try await qamar(query, history: history, key: qamarKey)
            }
        } catch {
            return failureText
        }
    }

    private static func gemini(_ query: String, history: [ChatMessage], key: String) async throws -> String {
        guard !key.isEmpty else { return "❌ Gemini API key is not set (Config/Secrets.xcconfig)." }
        let url = URL(string: "https://generativelanguage.googleapis.com/v1beta/models/\(geminiModel):generateContent")!
        var contents: [[String: Any]] = history.suffix(20).map {
            ["role": $0.isUser ? "user" : "model", "parts": [["text": $0.text]]]
        }
        contents.append(["role": "user", "parts": [["text": query]]])
        let body: [String: Any] = [
            "systemInstruction": ["parts": [["text": systemPrompt]]],
            "contents": contents,
            "generationConfig": ["maxOutputTokens": 500, "temperature": 0.7],
        ]
        var request = URLRequest(url: url, timeoutInterval: 30)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(key, forHTTPHeaderField: "x-goog-api-key")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { return failureText }
        guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let candidates = json["candidates"] as? [[String: Any]],
              let content = candidates.first?["content"] as? [String: Any],
              let parts = content["parts"] as? [[String: Any]] else { return "❌ Jogap boş geldi." }
        let text = parts.compactMap { $0["text"] as? String }.joined()
        return text.isEmpty ? "❌ Jogap boş geldi." : text
    }

    private static func qamar(_ query: String, history: [ChatMessage], key: String) async throws -> String {
        var messages: [[String: String]] = [["role": "system", "content": systemPrompt]]
        for m in history.suffix(20) {
            messages.append(["role": m.isUser ? "user" : "assistant", "content": m.text])
        }
        messages.append(["role": "user", "content": query])
        let body: [String: Any] = [
            "model": qamarModel, "messages": messages,
            "max_tokens": 500, "temperature": 0.7, "stream": false,
        ]
        var request = URLRequest(url: qamarURL, timeoutInterval: 30)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let choices = json["choices"] as? [[String: Any]],
              let message = choices.first?["message"] as? [String: Any],
              let content = message["content"] as? String else { return failureText }
        return content.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
