import Foundation

/// Accent/case-insensitive matching that mirrors the Android `normalize()` helpers
/// (NFD, strip combining marks, lowercase).
enum TextSearch {
    static func normalize(_ text: String) -> String {
        text.decomposedStringWithCanonicalMapping
            .unicodeScalars
            .filter {
                switch $0.properties.generalCategory {
                case .nonspacingMark, .spacingMark, .enclosingMark: false  // Java's \p{M}
                default: true
                }
            }
            .reduce(into: "") { $0.unicodeScalars.append($1) }
            .lowercased()
    }

    /// The stricter variant used for the home screen: also drops punctuation and trims.
    static func normalizeStrict(_ text: String) -> String {
        let n = normalize(text)
        let kept = n.unicodeScalars.filter {
            CharacterSet.letters.contains($0) || CharacterSet.decimalDigits.contains($0) || CharacterSet.whitespaces.contains($0)
        }
        var s = ""
        s.unicodeScalars.append(contentsOf: kept)
        return s.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// Ranges in `text` that match `query`, ignoring accents and case.
    static func ranges(of query: String, in text: String) -> [Range<String.Index>] {
        let q = normalize(query)
        guard !q.isEmpty else { return [] }
        // Build the normalized text one Character at a time so we can map back.
        var folded = ""
        var map: [String.Index] = []          // folded character offset -> original index
        for idx in text.indices {
            let piece = normalize(String(text[idx]))
            for ch in piece { folded.append(ch); map.append(idx) }
        }
        map.append(text.endIndex)
        let foldedChars = Array(folded)
        let qChars = Array(q)
        var result: [Range<String.Index>] = []
        var i = 0
        while i + qChars.count <= foldedChars.count {
            if foldedChars[i] == qChars[0], Array(foldedChars[i..<i + qChars.count]) == qChars {
                let start = map[i]
                let endOffset = i + qChars.count
                let end = endOffset < map.count - 1 ? map[endOffset] : text.endIndex
                if start < end { result.append(start..<end) }
                i = endOffset
            } else {
                i += 1
            }
        }
        return result
    }
}
