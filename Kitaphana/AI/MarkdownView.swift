import SwiftUI

/// A small block-level Markdown renderer standing in for Markwon: headings, lists, quotes,
/// fenced code (dark rounded block with a language label), tables and inline styling.
struct MarkdownView: View {
    let markdown: String
    var font: Font = AppFont.framd(16)
    var color: Color = Palette.kitaplar

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            ForEach(Array(Self.parse(markdown).enumerated()), id: \.offset) { _, block in
                view(for: block)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    enum Block {
        case heading(Int, String)
        case paragraph(String)
        case bullet(String, Int)
        case numbered(String, String)
        case quote(String)
        case code(String, String)
        case table([[String]])
        case rule
    }

    @ViewBuilder private func view(for block: Block) -> some View {
        switch block {
        case .heading(let level, let text):
            Text(inline(text))
                .font(AppFont.framd([22, 20, 18, 17, 16, 16][min(level, 6) - 1], bold: true))
                .foregroundStyle(color)
                .padding(.top, 2)
        case .paragraph(let text):
            Text(inline(text)).font(font).foregroundStyle(color)
        case .bullet(let text, let depth):
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text(depth == 0 ? "•" : "◦").font(font).foregroundStyle(color)
                Text(inline(text)).font(font).foregroundStyle(color)
            }
            .padding(.leading, CGFloat(depth) * 16)
        case .numbered(let n, let text):
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text(n + ".").font(font).foregroundStyle(color)
                Text(inline(text)).font(font).foregroundStyle(color)
            }
        case .quote(let text):
            HStack(spacing: 8) {
                RoundedRectangle(cornerRadius: 2).fill(color.opacity(0.5)).frame(width: 3)
                Text(inline(text)).font(font).italic().foregroundStyle(color)
            }
        case .code(let lang, let code):
            VStack(alignment: .leading, spacing: 4) {
                Text(lang.isEmpty ? "CODE" : lang.uppercased())
                    .font(AppFont.framd(11, bold: true))
                    .foregroundStyle(Color(hex: 0xAAAAAA))
                ScrollView(.horizontal, showsIndicators: false) {
                    Text(code)
                        .font(.system(size: 12, design: .monospaced))
                        .foregroundStyle(Color(hex: 0xA9B7C6))
                        .textSelection(.enabled)
                }
            }
            .padding(10)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(hex: 0x1E1E1E), in: RoundedRectangle(cornerRadius: 12))
        case .table(let rows):
            ScrollView(.horizontal, showsIndicators: false) {
                Grid(alignment: .leading, horizontalSpacing: 0, verticalSpacing: 0) {
                    ForEach(Array(rows.enumerated()), id: \.offset) { r, row in
                        GridRow {
                            ForEach(Array(row.enumerated()), id: \.offset) { _, cell in
                                Text(inline(cell))
                                    .font(r == 0 ? AppFont.framd(14, bold: true) : AppFont.framd(14))
                                    .foregroundStyle(color)
                                    .padding(6)
                                    .frame(minWidth: 60, alignment: .leading)
                                    .border(color.opacity(0.3), width: 0.5)
                            }
                        }
                    }
                }
            }
        case .rule:
            Divider()
        }
    }

    private func inline(_ text: String) -> AttributedString {
        (try? AttributedString(markdown: text, options: .init(interpretedSyntax: .inlineOnlyPreservingWhitespace)))
            ?? AttributedString(text)
    }

    static func parse(_ text: String) -> [Block] {
        var blocks: [Block] = []
        let lines = text.components(separatedBy: "\n")
        var i = 0
        var paragraph: [String] = []
        func flush() {
            if !paragraph.isEmpty { blocks.append(.paragraph(paragraph.joined(separator: "\n"))); paragraph = [] }
        }
        while i < lines.count {
            let line = lines[i]
            let trimmed = line.trimmingCharacters(in: .whitespaces)
            if trimmed.hasPrefix("```") {
                flush()
                let lang = String(trimmed.dropFirst(3)).trimmingCharacters(in: .whitespaces)
                var code: [String] = []
                i += 1
                while i < lines.count, !lines[i].trimmingCharacters(in: .whitespaces).hasPrefix("```") {
                    code.append(lines[i]); i += 1
                }
                blocks.append(.code(lang, code.joined(separator: "\n")))
                i += 1
                continue
            }
            if trimmed.hasPrefix("|") {
                flush()
                var rows: [[String]] = []
                while i < lines.count, lines[i].trimmingCharacters(in: .whitespaces).hasPrefix("|") {
                    let row = lines[i].trimmingCharacters(in: .whitespaces)
                    let cells = row.split(separator: "|", omittingEmptySubsequences: false)
                        .dropFirst()
                        .map { $0.trimmingCharacters(in: .whitespaces) }
                    let cleaned = Array(cells.last == "" ? cells.dropLast() : cells[...])
                    let isSeparator = cleaned.allSatisfy { $0.allSatisfy { "-: ".contains($0) } && !$0.isEmpty }
                    if !isSeparator { rows.append(cleaned) }
                    i += 1
                }
                if !rows.isEmpty { blocks.append(.table(rows)) }
                continue
            }
            if trimmed.isEmpty { flush(); i += 1; continue }
            if trimmed == "---" || trimmed == "***" || trimmed == "___" { flush(); blocks.append(.rule); i += 1; continue }
            if let m = trimmed.firstMatch(of: /^(#{1,6})\s+(.*)$/) {
                flush(); blocks.append(.heading(m.1.count, String(m.2))); i += 1; continue
            }
            if let m = line.firstMatch(of: /^(\s*)[-*+]\s+(.*)$/) {
                flush(); blocks.append(.bullet(String(m.2), m.1.count / 2)); i += 1; continue
            }
            if let m = trimmed.firstMatch(of: /^(\d+)[.)]\s+(.*)$/) {
                flush(); blocks.append(.numbered(String(m.1), String(m.2))); i += 1; continue
            }
            if trimmed.hasPrefix(">") {
                flush(); blocks.append(.quote(String(trimmed.dropFirst()).trimmingCharacters(in: .whitespaces))); i += 1; continue
            }
            paragraph.append(line)
            i += 1
        }
        flush()
        return blocks
    }
}
