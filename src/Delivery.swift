import AppKit

enum Delivery {
    static func probe(_ directory: URL) -> Bool {
        let f = directory.appendingPathComponent(".check-"+UUID().uuidString)
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
            let value = Data(UUID().uuidString.utf8)
            try value.write(to:f,options:.withoutOverwriting)
            defer { try? FileManager.default.removeItem(at:f) }
            return try Data(contentsOf:f) == value
        } catch { return false }
    }
    @MainActor static func encoded(_ value:String,rich:Bool)throws->Data {
        guard rich else {return Data(value.utf8)}
        let doc = NSMutableAttributedString()
        var code = false
        for line in value.components(separatedBy:"\n") {
            if line.hasPrefix("```") {code.toggle();continue}
            let levels = ["# ","## ","### ","#### "]
            let tag = code ? "" : levels.first(where:line.hasPrefix) ?? ""
            let size: CGFloat = tag == "# " ? 23 : tag.isEmpty ? (code ? 11 : 13) : 16
            let p = NSMutableParagraphStyle()
            p.lineSpacing = code ? 2 : 4
            p.paragraphSpacing = line.isEmpty ? 1 : 4
            p.paragraphSpacingBefore = tag.isEmpty ? 0 : 7
            let face:NSFont = code ? .monospacedSystemFont(ofSize:size,weight:.regular) :
                 NSFont(name:tag.isEmpty ? "PingFangSC-Regular":"PingFangSC-Semibold",size:size) ?? .systemFont(ofSize:size)
            let ink = NSColor(calibratedRed:0.12,green:0.14,blue:0.23,alpha:1)
            let accent = NSColor(calibratedRed:0.29,green:0.24,blue:0.70,alpha:1)
            let text = String(line.dropFirst(tag.count))+"\n"
            doc.append(NSAttributedString(string:text,attributes:[.paragraphStyle:p,.font:face,.foregroundColor:tag.isEmpty ? ink : accent]))
        }
        return try doc.data(from:NSRange(location:0,length:doc.length),documentAttributes:[.documentType:NSAttributedString.DocumentType.rtf])
    }
    @MainActor static func selfCheck() throws {
        let s = "# 中文项目\n## 设计\n验收通过 · 第 2 版\n\\{ \\}"
        let md = try encoded(s,rich:false)
        precondition(String(decoding:md,as:UTF8.self)==s)
        let rich = try encoded(s,rich:true)
        let restored = try NSAttributedString(data:rich,options:[.documentType:NSAttributedString.DocumentType.rtf],documentAttributes:nil)
        precondition(restored.string.contains("验收通过 · 第 2 版"))
        print("PASS | Markdown and editable RTF round-trip, Chinese headings and content")
    }
}
