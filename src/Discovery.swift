import Foundation
import AppKit
enum Discovery{
 static let home=FileManager.default.homeDirectoryForCurrentUser
 static let env=ProcessInfo.processInfo.environment
 static func codex()->String{
    let base="/Contents/Resources/"
    let apps=["/Applications/ChatGPT.app","/Applications/Codex.app",home.path+"/Applications/ChatGPT.app",home.path+"/Applications/Codex.app"]
    let candidates=apps.flatMap{[$0+base+"codex-cli/CodexCLI.app/Contents/MacOS/codex",$0+base+"codex"]}+["/opt/homebrew/bin/codex","/usr/local/bin/codex",home.path+"/.local/bin/codex",home.path+"/.npm-global/bin/codex"]
    return candidates.first{FileManager.default.isExecutableFile(atPath:$0)} ?? ""
 }
 static func doubao()->URL?{
    for path in ["/Applications/Doubao.app",home.path+"/Applications/Doubao.app"]{
      let url=URL(fileURLWithPath:path)
      if Bundle(url:url)?.bundleIdentifier=="com.bot.pc.doubao"{return url}
    }
    return NSWorkspace.shared.urlForApplication(withBundleIdentifier:"com.bot.pc.doubao")
 }
 static func safeEnvironment()->[String:String]{
   var e=env
   for k in e.keys where k.hasSuffix("_API_KEY") || k.hasPrefix("OPENAI_") || k.hasPrefix("ARK_") || k=="CODEX_ACCESS_TOKEN" || k=="CODEX_AUTH_TOKEN" || k=="CODEX_API_KEY" || k.hasPrefix("CODEX_CLI_") {e[k]=nil}
   return e
 }
 static func login(_ path:String)->String{
    if path.isEmpty{return "absent"}
    let p=Process(),pipe=Pipe()
    p.executableURL=URL(fileURLWithPath:path);p.arguments=["login","status"];p.environment=safeEnvironment()
    p.standardInput=FileHandle.nullDevice;p.standardError=pipe;p.standardOutput=pipe
    p.currentDirectoryURL=FileManager.default.temporaryDirectory
    do{try p.run()}catch{return "unknown"}
    for _ in 0..<80{
       if !p.isRunning{
          let text=String(decoding:pipe.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
          return p.terminationStatus==0 && text.contains("Logged in using ChatGPT") ? "signed":"signIn"
       }
       Thread.sleep(forTimeInterval:0.05)
    }
    if p.isRunning{p.terminate()};return "unknown"
 }
 static func catalog(_ file:URL)->[String]{
   guard (try? file.resourceValues(forKeys:[.fileSizeKey]).fileSize ?? 0) ?? 0 < 16*1024*1024,
    let data=try? Data(contentsOf:file),let m=object(data)["models"] as? [Obj] else{return []}
   return m.filter{$0["visibility"] as? String=="list" && ($0["supported_in_api"] as? Bool) != false}
     .compactMap{$0["slug"] as? String}.filter{$0.range(of:"^gpt-[a-zA-Z0-9.-]{1,80}$",options:.regularExpression) != nil}
 }

 static var available:[String]{
   let root=env["CODEX_HOME"].map{URL(fileURLWithPath:$0)} ?? home.appendingPathComponent(".codex")
   return catalog(root.appendingPathComponent("models_cache.json"))
 }
 static func allowed(_ model:String,_ slot:String)->Bool {
   guard available.contains(model) else{return false}
   return slot=="core" ? model.hasSuffix("-astra") : slot=="work" && model.hasSuffix("-luna")
 }
 static func fraction(_ r:Obj)->Int?{
   let byId=(r["rateLimitsByLimitId"] as? Obj)?["codex"] as? Obj
   guard let bucket=byId ?? r["rateLimits"] as? Obj else{return nil}
   let windows=["primary","secondary"].compactMap { key ->Int? in
      guard let w=bucket[key] as? Obj,let value=w["usedPercent"] as? NSNumber else{return nil}
      return min(100,max(0,value.intValue))
   }
   return windows.max()
 }
 static func readLimits(_ path:String)->Int?{
   let proc=Process(),out=Pipe(),inp=Pipe()
   proc.executableURL=URL(fileURLWithPath:path);proc.arguments=["app-server","--listen","stdio://"]
   proc.currentDirectoryURL=FileManager.default.temporaryDirectory
   proc.environment=safeEnvironment()
   proc.standardInput=inp;proc.standardOutput=out;proc.standardError=FileHandle.nullDevice
   do{
     try proc.run()
     let writer=inp.fileHandleForWriting
     defer{try? writer.close();if proc.isRunning{proc.terminate()}}
     let timer=DispatchWorkItem{if proc.isRunning{proc.terminate()}}
     DispatchQueue.global().asyncAfter(deadline:.now()+6,execute:timer)
     defer{timer.cancel()}
     func push(_ obj:Obj)throws{try writer.write(contentsOf:encodeJSON(obj)+Data([10]))}
     try push(["id":1,"method":"initialize","params":["clientInfo":["name":"hegao","title":"小对","version":"0.6.4"]]])
     var pending=Data()
     while proc.isRunning{
       let b=out.fileHandleForReading.availableData
       if b.isEmpty{return nil}
       pending.append(b)
       if pending.count>2097152{return nil}
       while let i=pending.firstIndex(of:10){
          let resp=object(Data(pending[..<i]));pending.removeSubrange(...i)
          if let id=resp["id"] as? Int {
            if resp["error"] != nil{return nil}
            if id==1 {
               try push(["method":"initialized"])
               try push(["id":2,"method":"account/rateLimits/read","params":NSNull()])
            }else if id==2{return fraction(resp["result"] as? Obj ?? [:])}
          }
       }
     }
   }catch{}
   return nil
 }
 static func local()->Obj{
   let path=codex()
   return ["codex":!path.isEmpty,"login":login(path),"models":available,"doubao":doubao() != nil,"source":path.contains(".app/") ? "ChatGPT 内置 CLI":"Codex CLI"]
 }
}
extension Router{
 @MainActor func scan(_ id:String,_ data:Obj){
   let refresh=data["cmd"] as? String=="refresh"
   var prior:Obj?
   if !refresh{
     for url in [store,folder.appendingPathComponent("teams.json"),folder.appendingPathComponent("projects.json")]{
       if let raw=try? Data(contentsOf:url),raw.count<30_000_000,!object(raw).isEmpty {prior=object(raw);break}
     }
   }
   let upgrading = !refresh && prior != nil && !FileManager.default.fileExists(atPath:store.path)
   let existing=prior
   DispatchQueue.global(qos:.userInitiated).async{
     let info=Discovery.local()
     Task{@MainActor in
       var payload=info
       if let existing{payload["saved"]=existing;payload["upgrading"]=upgrading}
       self.send(refresh ? "refresh":"config",id,payload)
     }
     if info["login"] as? String=="signed" && existing?["clientOff"] as? Bool != true && data["skipLimit"] as? Bool != true{
       let limit=Discovery.readLimits(Discovery.codex())
       Task{@MainActor in self.send("limits",id,["used":limit ?? -1])}
     }
   }
 }
}

