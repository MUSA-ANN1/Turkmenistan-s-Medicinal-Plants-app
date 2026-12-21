import SwiftUI
import CoreText

#if canImport(UIKit)
import UIKit
typealias PlatformColor = UIColor
typealias PlatformImage = UIImage
#else
import AppKit
typealias PlatformColor = NSColor
typealias PlatformImage = NSImage
#endif

/// Colors ported 1:1 from res/values/colors.xml and res/values-night/colors.xml.
enum Palette {
    static let mainGreen = dynamic(light: 0x7EA084, dark: 0x5E7662)
    static let bluredMainGreen = dynamic(light: 0x3F5042, dark: 0x2F3B31)
    static let kitaplar = dynamic(light: 0x5F8264, dark: 0x5E7662)
    static let whitishGreen = dynamic(light: 0xCEDBD1, dark: 0x2F3A33)
    static let textColor = dynamic(light: 0xFDFDFD, dark: 0xE6E6E6)
    static let textColor2 = dynamic(light: 0xF1FFEC, dark: 0xCFE9CF)
    static let textColor3 = dynamic(light: 0x29653A, dark: 0x9CCDA3)
    /// Light, fresh green for switches sitting on the main-green cards.
    static let switchOn = dynamic(light: 0xA9D8B2, dark: 0x86C394)
    static let backgroundPopup = dynamic(light: 0xDCDCE1, dark: 0x3C443F)
    /// The theme's `android:src` colour, used as the page background behind the green header.
    static let page = dynamic(light: 0xDADDE2, dark: 0x303633)
    static let appIcon = Color(hex: 0x6EA084)
    static let splashBackground = Color(hex: 0x1A2E22)
    static let aiBubble = dynamic(light: 0xFFFFFF, dark: 0x3C443F)
    static let userBubble = dynamic(light: 0xC2E8D1, dark: 0x2F3A33)

    private static func dynamic(light: UInt32, dark: UInt32) -> Color {
        #if canImport(UIKit)
        return Color(UIColor { trait in
            UIColor(hex: trait.userInterfaceStyle == .dark ? dark : light)
        })
        #else
        return Color(NSColor(name: nil) { appearance in
            let isDark = appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
            return NSColor(hex: isDark ? dark : light)
        })
        #endif
    }
}

extension PlatformColor {
    convenience init(hex: UInt32, alpha: CGFloat = 1) {
        self.init(red: CGFloat((hex >> 16) & 0xFF) / 255,
                  green: CGFloat((hex >> 8) & 0xFF) / 255,
                  blue: CGFloat(hex & 0xFF) / 255,
                  alpha: alpha)
    }
}

extension Color {
    init(hex: UInt32, opacity: Double = 1) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255,
                  opacity: opacity)
    }
}

/// The app's bundled typeface (res/font/framd.ttf), registered at launch.
enum AppFont {
    nonisolated(unsafe) private static var framdName: String?

    static func registerBundledFonts() {
        guard let urls = Bundle.main.urls(forResourcesWithExtension: "ttf", subdirectory: nil) else { return }
        for url in urls {
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
            if url.deletingPathExtension().lastPathComponent == "framd",
               let descriptors = CTFontManagerCreateFontDescriptorsFromURL(url as CFURL) as? [CTFontDescriptor],
               let first = descriptors.first,
               let name = CTFontDescriptorCopyAttribute(first, kCTFontNameAttribute) as? String {
                framdName = name
            }
        }
    }

    static func framd(_ size: CGFloat, bold: Bool = false) -> Font {
        let base: Font = framdName.map { .custom($0, fixedSize: size) } ?? .system(size: size, weight: .medium)
        return bold ? base.bold() : base
    }

    static func framdRelative(_ size: CGFloat, relativeTo style: Font.TextStyle = .body) -> Font {
        framdName.map { .custom($0, size: size, relativeTo: style) } ?? .system(size: size)
    }
}

/// The green header with rounded bottom corners (drawable/tegelek.xml).
struct Tegelek: Shape {
    var radius: CGFloat = 25
    func path(in rect: CGRect) -> Path {
        UnevenRoundedRectangle(bottomLeadingRadius: radius, bottomTrailingRadius: radius)
            .path(in: rect)
    }
}

// MARK: - Liquid Glass

extension View {
    /// A Liquid Glass control surface on iOS/macOS 26+; a tinted material on older systems.
    @ViewBuilder
    func glassControl<S: Shape>(_ shape: S, tint: Color? = nil, interactive: Bool = true) -> some View {
        if #available(iOS 26, macOS 26, *) {
            glassEffect(Self.makeGlass(tint: tint, interactive: interactive), in: shape)
        } else {
            background {
                ZStack {
                    shape.fill(.ultraThinMaterial)
                    if let tint { shape.fill(tint) }
                }
            }
            .clipShape(shape)
        }
    }

    /// Non-interactive glass panel (headers, popups, badges).
    func glassPanel<S: Shape>(_ shape: S, tint: Color? = nil) -> some View {
        glassControl(shape, tint: tint, interactive: false)
    }

    /// Drawer selection highlight: glass when selected, nothing otherwise.
    @ViewBuilder
    func glassSelection<S: Shape>(_ selected: Bool, tint: Color, in shape: S) -> some View {
        if selected { glassControl(shape, tint: tint) } else { self }
    }

    /// Prominent glass button style with a bordered-prominent fallback.
    @ViewBuilder
    func prominentGlassButton() -> some View {
        if #available(iOS 26, macOS 26, *) {
            buttonStyle(.glassProminent)
        } else {
            buttonStyle(.borderedProminent)
        }
    }

    @available(iOS 26, macOS 26, *)
    fileprivate static func makeGlass(tint: Color?, interactive: Bool) -> Glass {
        var glass = Glass.regular
        if let tint { glass = glass.tint(tint) }
        if interactive { glass = glass.interactive() }
        return glass
    }
}

/// `GlassEffectContainer` on iOS/macOS 26+, a plain pass-through otherwise.
struct GlassGroup<Content: View>: View {
    var spacing: CGFloat = 8
    @ViewBuilder var content: Content
    var body: some View {
        if #available(iOS 26, macOS 26, *) {
            GlassEffectContainer(spacing: spacing) { content }
        } else {
            content
        }
    }
}

extension Image {
    /// Loads an image from the asset catalog by name.
    static func asset(_ name: String) -> Image { Image(name) }
}
