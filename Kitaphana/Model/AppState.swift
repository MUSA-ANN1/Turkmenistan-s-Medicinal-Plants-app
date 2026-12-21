import SwiftUI
import Observation

enum Screen: Hashable {
    case home, chat, saved, settings
}

enum Route: Hashable {
    case book(Int)
    case topic(String)
    case aboutApp
    case aboutUs
}

enum AIModel: String {
    case gemini, qamar
}

/// App-wide state, persisted to UserDefaults like the Android SharedPreferences.
@MainActor
@Observable
final class AppState {
    private let defaults = UserDefaults.standard

    var screen: Screen = .home
    /// One navigation stack per tab.
    var paths: [Screen: [Route]] = [:]
    /// The navigation stack of the selected tab.
    var path: [Route] {
        get { paths[screen] ?? [] }
        set { paths[screen] = newValue }
    }

    var language: AppLanguage {
        didSet { defaults.set(language.rawValue, forKey: "current_language") }
    }
    /// Shared search text (`saved_search_text`), also used for highlighting in topics.
    var searchText: String {
        didSet { defaults.set(searchText, forKey: "saved_search_text") }
    }
    var savedKeys: Set<String> {
        didSet { defaults.set(Array(savedKeys), forKey: "saved_keys") }
    }
    var filterHeader: Bool { didSet { defaults.set(filterHeader, forKey: "filterHeader") } }
    var filterTopic: Bool { didSet { defaults.set(filterTopic, forKey: "filterTopic") } }
    var filterKey: Bool { didSet { defaults.set(filterKey, forKey: "filterKey") } }
    var textScale: Double { didSet { defaults.set(textScale, forKey: "text_scale") } }
    var autoSeasonIcon: Bool {
        didSet {
            defaults.set(autoSeasonIcon, forKey: "auto_season_icon")
            SeasonIcon.apply(enabled: autoSeasonIcon)
        }
    }
    var aiModel: AIModel { didSet { defaults.set(aiModel.rawValue, forKey: "selected_model") } }

    init() {
        language = AppLanguage(rawValue: defaults.string(forKey: "current_language") ?? "") ?? .tm
        searchText = defaults.string(forKey: "saved_search_text") ?? ""
        savedKeys = Set(defaults.stringArray(forKey: "saved_keys") ?? [])
        filterHeader = defaults.object(forKey: "filterHeader") as? Bool ?? true
        filterTopic = defaults.object(forKey: "filterTopic") as? Bool ?? true
        filterKey = defaults.object(forKey: "filterKey") as? Bool ?? true
        textScale = defaults.object(forKey: "text_scale") as? Double ?? 1.0
        autoSeasonIcon = defaults.bool(forKey: "auto_season_icon")
        aiModel = AIModel(rawValue: defaults.string(forKey: "selected_model") ?? "") ?? .gemini
    }

    func t(_ name: String) -> String { ContentStore.shared.string(name, language) }

    func isSaved(_ key: String) -> Bool { savedKeys.contains(key) }

    func toggleSaved(_ key: String) {
        if savedKeys.contains(key) { savedKeys.remove(key) } else { savedKeys.insert(key) }
    }

    /// API keys come from Config/Secrets.xcconfig via Info.plist at build time.
    var geminiKey: String {
        (Bundle.main.object(forInfoDictionaryKey: "GeminiAPIKey") as? String ?? "").trimmingCharacters(in: .whitespaces)
    }

    var qamarKey: String {
        (Bundle.main.object(forInfoDictionaryKey: "QamarAPIKey") as? String ?? "").trimmingCharacters(in: .whitespaces)
    }
}
