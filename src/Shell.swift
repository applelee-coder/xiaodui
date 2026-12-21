
import AppKit
import ImageIO
import WebKit
import UniformTypeIdentifiers
final class Tail {
    let fd:FileHandle
    var remain=Data()
    var baseline:UInt64=0
    var replay=false
    init(_ url:URL)throws {
        let v=try url.resourceValues(forKeys:[.isRegularFileKey,.fileSizeKey])
        guard v.isRegularFile==true,(v.fileSize ?? 0)<=12*1024*1024 else{throw CocoaError(.fileReadTooLarge)}
        baseline=UInt64(v.fileSize ?? 0)
        fd=try FileHandle(forReadingFrom:url)
    }
    deinit {try? fd.close()}
    func next()throws->String? {
        let at=try fd.offset()
        replay=at<baseline
        if let x=try fd.read(upToCount:replay ? min(262144,Int(baseline-at)):262144){remain.append(x)}
        if let index=remain.lastIndex(of:10){
            let line=String(decoding:remain[...index],as:UTF8.self)
            remain.removeSubrange(...index)
            return line
        }
        if remain.count>1024*1024{throw CocoaError(.fileReadTooLarge)}
        return nil
    }
}
@MainActor final class Shell:NSObject,NSApplicationDelegate,WKNavigationDelegate,WKScriptMessageHandler {
    var window:NSWindow!
    let router=Router()
    func applicationWillTerminate(_ n:Notification){router.close()}
    var web:WKWebView!
    var sources=[Int:Tail]()
    var ticker:Timer?
    func applicationDidFinishLaunching(_ n:Notification){
        router.owner=self
        if let url=Bundle.main.url(forResource:"XiaoduiCloud",withExtension:"icns"),let icon=NSImage(contentsOf:url){NSApp.applicationIconImage=icon}
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self,name:"bridge")
        let size=NSScreen.main?.visibleFrame.size ?? NSSize(width:1360,height:900)
        let rect=NSRect(x:0,y:0,width:min(1380,size.width-36),height:min(856,size.height-64))
        window=NSWindow(contentRect:rect,styleMask:[.titled,.resizable,.closable,.miniaturizable],backing:.buffered,defer:false)
        window.title="小对  ·  AI 协作看板"
        window.minSize=NSSize(width:975,height:680)
        window.isReleasedWhenClosed=false
        web=WKWebView(frame:rect,configuration:config)
        web.navigationDelegate=self
        window.contentView=web
        let main=NSMenu()
        let m=main.addItem(withTitle:"小对",action:nil,keyEquivalent:"")
        let appmenu=NSMenu()
        appmenu.addItem(withTitle:"关于 小对",action:#selector(aboutTeam),keyEquivalent:"").target=self
        appmenu.addItem(.separator())
        m.submenu=appmenu
        appmenu.addItem(withTitle:"项目工作台自检",action:#selector(diagnostics),keyEquivalent:"d").target=self
        appmenu.addItem(.separator())
        appmenu.addItem(withTitle:"退出 小对",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let f=main.addItem(withTitle:"文件",action:nil,keyEquivalent:"")
        let fm=NSMenu(title:"文件")
        fm.addItem(withTitle:"导出当前视图…",action:#selector(exportView),keyEquivalent:"s").target=self
        fm.addItem(withTitle:"关闭窗口",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        f.submenu=fm
        let e=main.addItem(withTitle:"编辑",action:nil,keyEquivalent:"")
        let em=NSMenu(title:"编辑")
        em.addItem(withTitle:"撤销",action:Selector(("undo:")),keyEquivalent:"z")
        em.addItem(withTitle:"剪切",action:#selector(NSText.cut(_:)),keyEquivalent:"x")
        em.addItem(withTitle:"粘贴",action:#selector(NSText.paste(_:)),keyEquivalent:"v")
        em.addItem(withTitle:"拷贝",action:#selector(NSText.copy(_:)),keyEquivalent:"c")
        em.addItem(withTitle:"全选",action:#selector(NSText.selectAll(_:)),keyEquivalent:"a")
        e.submenu=em;NSApp.mainMenu=main
        let path=Bundle.main.url(forResource:"Studio",withExtension:"html")!
        let source=try! String(contentsOf:path,encoding:.utf8)
        web.loadHTMLString(source,baseURL:nil)
        window.center();window.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
    func webView(_ webView:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        let url=navigationAction.request.url?.absoluteString ?? ""
        decisionHandler(url.isEmpty || url.hasPrefix("about:blank") ? .allow:.cancel)
    }
    func emit(_ type:String,_ r:Int,_ data:Any){
        web.callAsyncJavaScript("window.receiveLocal(type,role,data)",arguments:["type":type,"role":r,"data":data],in:nil,in:.page,completionHandler:nil)
    }
    func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame, let info=message.body as? [String:Any],let cmd=info["cmd"] as? String else{return}
        if info["board"] as? Bool==true {router.dispatch(info);return}
        guard let r=info["r"] as? Int,(0...3).contains(r) else{return}
        switch cmd{
        case "apps":
            let ids=["com.openai.codex":"ChatGPT","com.bot.pc.doubao":"豆包"]
            let running=NSWorkspace.shared.runningApplications.compactMap {ids[$0.bundleIdentifier ?? ""]}
            emit("apps",0,Array(Set(running)).sorted())
        case "pick":
            let p=NSOpenPanel()
            p.title="选择一个已授权的模型事件文件"
            p.message="只读取所选文件。支持 JSONL、NDJSON 或逐行的流式响应，初始大小不超过 12 MB。"
            p.canChooseDirectories=false;p.allowsMultipleSelection=false
            p.allowedContentTypes=["jsonl","log","json","sse","txt","ndjson"].compactMap{UTType(filenameExtension:$0)}
            p.beginSheetModal(for:window){[weak self] response in
                guard let self, response == .OK,let url=p.url else{return}
                do {
                    self.sources[r]=try Tail(url)
                    self.emit("open",r,"");self.readFiles()
                    if self.ticker==nil{
                        self.ticker=Timer.scheduledTimer(timeInterval:0.7,target:self,selector:#selector(self.readFiles),userInfo:nil,repeats:true)
                    }
                }catch{self.emit("openError",r,"无法读取文件，请检查授权和大小（最多 12 MB）。")}
            }
        case "stop": sources[r]=nil;stopIfIdle()
        default: break
        }
    }
    func stopIfIdle(){
        if sources.isEmpty {ticker?.invalidate();ticker=nil}
    }
    @objc func readFiles(){
        for (r,s) in sources {
            do{if let lines=try s.next(){emit(s.replay ? "replay":"data",r,lines)}}
            catch{sources[r]=nil;emit("error",r,"文件读取中止。请重新选择按行写入的文件。")}
        }
        stopIfIdle()
    }
    @objc func aboutTeam(){
        let detail=NSAttributedString(string:"给小对一个目标，让 AI 分工、执行和复核。",attributes:[.font:NSFont.systemFont(ofSize:12),.foregroundColor:NSColor.secondaryLabelColor])
        NSApp.orderFrontStandardAboutPanel(options:[.applicationName:"小对",.applicationIcon:NSApp.applicationIconImage as Any,.credits:detail])
    }
    @objc func diagnostics(){
        web.callAsyncJavaScript("window.runDiagnostics?.()",arguments:[:],in:nil,in:.page,completionHandler:nil)
    }
    @objc func exportView(){
        web.takeSnapshot(with:nil){[weak self] img,err in
            guard let self,let tiff=img?.tiffRepresentation,let png=NSBitmapImageRep(data:tiff)?.representation(using:.png,properties:[:]) else{return}
            let panel=NSSavePanel()
            panel.allowedContentTypes=[.png]
            panel.nameFieldStringValue="小对-协作看板.png"
            panel.beginSheetModal(for:self.window){r in
                if r == .OK,let u=panel.url {
                    do{try png.write(to:u,options:.atomic)}catch{self.emit("openError",0,"未能导出视图。")}
                }
            }
        }
    }
}
@main struct App{
    @MainActor static func main(){
        if CommandLine.arguments.contains("--self-test"){
            do {
                let url=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
                defer {try? FileManager.default.removeItem(at:url)}
                try Data().write(to:url)
                precondition(Discovery.fraction(["rateLimits":["primary":["usedPercent":39],"secondary":["usedPercent":84]]])==84)
                precondition(Discovery.fraction(["rateLimits":["primary":["usedPercent":100]]])==100)
                precondition(Discovery.fraction([:])==nil)
                precondition(failure("usage_limit_reached")["quota"] as? Bool==true)
                precondition(failure("rate_limit")["quota"]==nil && failure("rate_limit")["retry"] as? Bool==true)
                precondition(Discovery.safeEnvironment().keys.allSatisfy{!$0.hasSuffix("_API_KEY")})
                let usage=parsed("codex",["text":"ok","usage":["input_tokens":15,"output_tokens":5,"cached_input_tokens":3]])
                precondition(usage["total"] as? Int==20 && usage["cached"] as? Int==3)
                guard let iconURL=Bundle.main.url(forResource:"XiaoduiCloud",withExtension:"icns"),let icon=CGImageSourceCreateWithURL(iconURL as CFURL,nil) else{fatalError("Invalid icon resource")}
                precondition(Bundle.main.object(forInfoDictionaryKey:"CFBundleName") as? String=="小对")
                let widths=(0..<CGImageSourceGetCount(icon)).compactMap {CGImageSourceCreateImageAtIndex(icon,$0,nil)?.width}.sorted()
                precondition(widths==[16,32,32,64,128,256,256,512,512,1024])
                print("PASS | 小对 bundle and icon",widths)
                try Delivery.selfCheck()
                let job=CLIJob("dry-run","codex"){_,_ in}
                for event:Obj in [
                  ["type":"item.completed","item":["type":"reasoning","text":"private"]],
                  ["type":"item.completed","item":["type":"agent_message","text":"交付完成"]],
                  ["type":"turn.completed","usage":["input_tokens":17,"output_tokens":6]]
                ]{job.parseLine(encodeJSON(event))}
                precondition(job.finished && job.result["text"] as? String=="交付完成")
                precondition(parsed("codex",job.result)["total"] as? Int==23)
                print("PASS | Shared limits, disabled key environment, retry classes and token accounting.")
                let src=try Tail(url),w=try FileHandle(forWritingTo:url)
                let payload=Data("{\"type\":\"delta\",\"text\":\"最新稿\"}\n".utf8)
                try w.write(contentsOf:payload.dropLast(5))
                let first=try src.next();precondition(first==nil)
                try w.write(contentsOf:payload.suffix(5));let result=try src.next()
                precondition(result==String(decoding:payload,as:UTF8.self))
                let check=try src.next();precondition(check==nil)
                try w.close();print("Tail reads an appended UTF8 event exactly once.")
            }catch {print(error);exit(1)}
            return
        }
        let app=NSApplication.shared
        let delegate=Shell();app.delegate=delegate;app.setActivationPolicy(.regular)
        withExtendedLifetime(delegate){app.run()}
    }
}

