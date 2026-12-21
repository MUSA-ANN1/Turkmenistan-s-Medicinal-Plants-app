import Foundation

enum AppLanguage: String, CaseIterable, Identifiable, Codable {
    case tm = "TM", en = "EN", ru = "RU", jp = "JP", es = "ES"
    var id: String { rawValue }

    /// Key of the language's own name in the UI string table.
    var nameKey: String {
        switch self {
        case .tm: "Türkmen_dili"
        case .en: "Iňlis_dili"
        case .ru: "Rus_dili"
        case .jp: "Ýapon_dili"
        case .es: "Ispan_dili"
        }
    }
}

/// One plant topic (a card in a book). Mirrors `CardItem.java`.
struct Topic: Identifiable, Hashable, Sendable {
    let key: String        // e.g. "K3T12"
    let book: Int
    let index: Int
    let header: String
    let text: String
    let nKey: String
    let nHeader: String
    let nText: String

    var id: String { key }
}

private struct TopicRecord: Decodable {
    let k: String
    let b: Int
    let i: Int
    let h: String
    let t: String
}

/// Loads the book content and UI strings that the Android app kept in strings.xml.
@MainActor
final class ContentStore {
    static let shared = ContentStore()
    static let bookCount = 16

    private var ui: [String: [String: String]] = [:]
    private var topicsByLanguage: [AppLanguage: [Int: [Topic]]] = [:]
    private var topicByKey: [AppLanguage: [String: Topic]] = [:]
    private var strictIndex: [AppLanguage: [Int: [String]]] = [:]

    private init() {
        if let url = Bundle.main.url(forResource: "ui_strings", withExtension: "json"),
           let data = try? Data(contentsOf: url),
           let table = try? JSONDecoder().decode([String: [String: String]].self, from: data) {
            ui = table
        }
    }

    /// Looks up a UI string the way `getIdentifier(name + currentLanguage)` did.
    func string(_ name: String, _ language: AppLanguage) -> String {
        ui[name]?[language.rawValue] ?? ui[name]?["TM"] ?? name
    }

    func topics(book: Int, language: AppLanguage) -> [Topic] {
        load(language)
        return topicsByLanguage[language]?[book] ?? []
    }

    func topic(key: String, language: AppLanguage) -> Topic? {
        load(language)
        return topicByKey[language]?[key]
    }

    func allTopics(language: AppLanguage) -> [Topic] {
        load(language)
        return (1...Self.bookCount).flatMap { topicsByLanguage[language]?[$0] ?? [] }
    }

    /// Home-screen filter (MainActivity.applySearchFilter): does a book match the query?
    func bookMatches(_ book: Int, query: String, language: AppLanguage) -> Bool {
        let q = TextSearch.normalizeStrict(query)
        if q.isEmpty { return true }
        if TextSearch.normalizeStrict("book\(book)").contains(q) { return true }
        load(language)
        return strictIndex[language]?[book]?.contains { $0.contains(q) } ?? false
    }

    private func load(_ language: AppLanguage) {
        guard topicsByLanguage[language] == nil else { return }
        var byBook: [Int: [Topic]] = [:]
        var byKey: [String: Topic] = [:]
        var strict: [Int: [String]] = [:]
        if let url = Bundle.main.url(forResource: "topics_\(language.rawValue)", withExtension: "json"),
           let data = try? Data(contentsOf: url),
           let records = try? JSONDecoder().decode([TopicRecord].self, from: data) {
            for r in records {
                let t = Topic(key: r.k, book: r.b, index: r.i, header: r.h, text: r.t,
                              nKey: TextSearch.normalize(r.k),
                              nHeader: TextSearch.normalize(r.h),
                              nText: TextSearch.normalize(r.t))
                byBook[r.b, default: []].append(t)
                byKey[r.k] = t
                strict[r.b, default: []].append(TextSearch.normalizeStrict(r.t))
                strict[r.b, default: []].append(TextSearch.normalizeStrict(r.h))
            }
        }
        for (b, list) in byBook { byBook[b] = list.sorted { $0.index < $1.index } }
        topicsByLanguage[language] = byBook
        topicByKey[language] = byKey
        strictIndex[language] = strict
    }
}
