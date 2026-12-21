import Foundation
#if canImport(UIKit)
import UIKit
#else
import AppKit
#endif

/// Port of SeasonIconWorker.java: picks a seasonal app icon (Ramadan has priority).
enum SeasonIcon {
    enum Season: String { case winter, spring, summer, autumn, ramadan }

    /// Ramadan is month 9 of the Islamic calendar. The system's Umm al-Qura calendar
    /// covers every year (a hand-kept table missed years with two Ramadans, like 2030,
    /// and ran out after 2037).
    static func isRamadan(_ date: Date = Date()) -> Bool {
        Calendar(identifier: .islamicUmmAlQura).component(.month, from: date) == 9
    }

    static func current(_ date: Date = Date()) -> Season {
        if isRamadan(date) { return .ramadan }
        let month = Calendar(identifier: .gregorian).component(.month, from: date) - 1
        switch month {
        case 11, 0, 1: return .winter
        case 2...4: return .spring
        case 5...7: return .summer
        default: return .autumn
        }
    }

    /// Image shown on the splash screen (drawable/icon_app*.png).
    static func splashImageName(enabled: Bool) -> String {
        guard enabled else { return "icon_app" }
        switch current() {
        case .winter: return "icon_app_w"
        case .spring: return "icon_app_s"
        case .summer: return "icon_app_su"
        case .autumn: return "icon_app_a"
        case .ramadan: return "icon_app_r"
        }
    }

    /// Alternate app icon name in the asset catalog, or nil for the default icon.
    static func alternateIconName(enabled: Bool) -> String? {
        enabled ? "AppIcon-\(current().rawValue)" : nil
    }

    @MainActor
    static func apply(enabled: Bool) {
        #if canImport(UIKit)
        let name = alternateIconName(enabled: enabled)
        guard UIApplication.shared.supportsAlternateIcons,
              UIApplication.shared.alternateIconName != name else { return }
        UIApplication.shared.setAlternateIconName(name) { _ in }
        #else
        // macOS has no persistent alternate icons; update the Dock icon while running.
        if enabled, let image = NSImage(named: splashImageName(enabled: true)) {
            NSApplication.shared.applicationIconImage = image
        } else {
            NSApplication.shared.applicationIconImage = nil
        }
        #endif
    }
}
