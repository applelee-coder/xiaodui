import AppKit
import WebKit
typealias Obj=[String:Any]
func object(_ d:Data)->Obj{ (try? JSONSerialization.jsonObject(with:d)) as? Obj ?? [:] }
func encodeJSON(_ d:Obj)->Data{(try? JSONSerialization.data(withJSONObject:d)) ?? Data()}

func failure(_ raw:String,_ status:Int=0)->Obj {
 let t=raw.lowercased()
 if status==402 || ["quota","usage limit","usage_limit","resource_exhausted","insufficient_balance","限额","额度不足"].contains(where:t.contains){return ["error":"客户端用量达到上限，暂停自动执行。","quota":true]}
 if status==429 || ["rate limit","rate_limit","too many requests","限流"].contains(where:t.contains){return ["error":"当前型号暂时限流。","retry":true]}
 if [401,403].contains(status) || ["unauthorized","login","log in","authentication","api key","sign in","not logged"].contains(where:t.contains){return ["error":"未通过身份验证，请检查 ChatGPT 登录。"]}
 if t.contains("model") && (t.contains("not supported") || t.contains("not available") || t.contains("not found")){return ["error":"当前账号暂不能调用这个型号。","retry":true]}
 if status==404 || status==400 || t.contains("invalid model"){return ["error":"请求或模型 ID 无效，请核对接入点与模型权限。"]}
 if t.contains("operation not permitted") || t.contains("permission denied"){return ["error":"系统权限限制，客户端未能启动。"]}
 if [408,502,500,503,504].contains(status) || ["network","unavailable","timeout","timed out","connection","offline","reconnecting","connect","transport"].contains(where:t.contains){return ["error":"连接中断或服务超时。","retry":true]}
 return ["error":status>0 ? "服务返回 HTTP \(status)，请检查连接配置。":"客户端没有交付完整结果，请检查授权、版本或模型配置。"]
}
func parsed(_ k:String,_ o:Obj)->Obj {
 var text="", use=o["usage"] as? Obj ?? [:], model=o["model"] as? String ?? ""
 if let error=o["error"]{return failure(String(describing:error))}
 if k=="codex"{text=o["text"] as? String ?? ""}
 text=text.trimmingCharacters(in:.whitespacesAndNewlines)
 guard !text.isEmpty else{return failure("")}
 var result:Obj=["text":text,"model":model]
 let input=(use["input_tokens"] ?? use["prompt_tokens"] ?? use["promptTokenCount"]) as? Int
 let output=(use["output_tokens"] ?? use["completion_tokens"] ?? use["candidatesTokenCount"]) as? Int
 if let i=input{result["input"]=i}
 if let n=output {result["output"]=n}
 if let t=(use["total_tokens"] ?? use["totalTokenCount"]) as? Int{result["total"]=t}
 else if let i=input,let n=output,k == "codex"{result["total"]=i+n}
 if let n=use["cached_input_tokens"] as? Int{result["cached"]=n}
 return result
}
final class CLIJob:@unchecked Sendable {
 let proc=Process()
 var result=Obj(),line=Data(),bad="",finished=false
 let id:String, kind:String, dir:URL
 let event:@Sendable(String,Obj)->Void
 var stopped=false
 init(_ id:String,_ k:String,callback:@escaping @Sendable(String,Obj)->Void){
    self.id=id;kind=k;event=callback;dir=FileManager.default.temporaryDirectory.appendingPathComponent("hegao-"+UUID().uuidString)
 }
 func parseLine(_ d:Data){
    let obj=object(d)
    guard let typ=obj["type"] as? String else{return}
    let item=obj["item"] as? Obj ?? [:],it=item["type"] as? String ?? ""
    switch typ{
    case "thread.started":event("step",["title":"客户端已建立会话"])
    case "turn.started":event("step",["title":"模型已开始处理任务"])
    case "item.started","item.completed":
      if it=="agent_message",typ=="item.completed",let txt=item["text"] as? String{
        result["text"]=txt;event("step",["title":"收到可见回复","fragment":String(txt.suffix(450))])
      }else if let name=["web_search":"检索资料","mcp_tool_call":"调用工具","command_execution":"执行命令","file_change":"文件操作","plan":"更新计划"][it]{event("step",["title":name+(typ=="item.started" ? "中":"结束")])}
    case "turn.completed":finished=true;result["usage"]=obj["usage"];result["model"]=obj["model"]
    case "error","turn.failed":bad=String(describing:obj);if typ=="turn.failed"{finished=false}
    default:break
    }
 }
 func start(_ path:String,_ prompt:String,_ model:String,_ effort:String) {
  defer {try? FileManager.default.removeItem(at:dir)}
  do{
   let fm=FileManager.default
   try fm.createDirectory(at:dir,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
   let inp=dir.appendingPathComponent("input.txt"),err=dir.appendingPathComponent("error.txt")
   let input=Data(prompt.utf8)
   try input.write(to:inp);try Data().write(to:err)
   let fin=try FileHandle(forReadingFrom:inp),ferr=try FileHandle(forWritingTo:err)
   try fm.removeItem(at:inp)
   let out=Pipe()
   proc.standardInput=fin;proc.standardOutput=out;proc.standardError=ferr
   proc.currentDirectoryURL=dir;proc.executableURL=URL(fileURLWithPath:path)
   var env=Discovery.safeEnvironment()
   env["PATH"]="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:"+fm.homeDirectoryForCurrentUser.path+"/.local/bin"
   proc.environment=env
   var args=["exec","--skip-git-repo-check","--ignore-user-config","--sandbox","read-only","--ephemeral","--json","-c","forced_login_method=\"chatgpt\"","-c","features.shell_tool=false","-c","web_search=\"disabled\""]
   args+=["-c",effort=="medium" ? "model_reasoning_effort=\"medium\"" : "model_reasoning_effort=\"low\""]
   if !model.isEmpty{args+=["--model",model]}
   if kind=="codex"{args+=["-"]}

   proc.arguments=args
   if stopped{return}
   guard Discovery.login(path)=="signed" else {event("result",["error":"未确认 ChatGPT 客户端登录，已停止。请在 ChatGPT 中登录后重新检测。"]);return}
   if stopped{return}
   let pct=Discovery.readLimits(path)
   if let pct {
      event("step",["title":"已核对客户端共享额度","limit":pct])
      if pct>=100 {event("result",["error":"客户端额度已用完，已停止。","quota":true]);return}
   }else{
      event("step",["title":"未能核对共享额度","unknownLimit":true])
      event("result",["error":"未获取共享额度，已暂停。可重新检测或手动接力。","unknownLimit":true]);return
   }
   if stopped{return}
   try proc.run()
   if stopped {stop();return}
   event("step",["title":"已启动客户端，等待模型响应"])
   while true{
    let block=out.fileHandleForReading.availableData
    if block.isEmpty{break}
    line.append(block)
    if line.count>8*1024*1024 {stop();event("result",["error":"客户端返回数据过大。"]);return}
    if kind=="codex"{
      while let e=line.firstIndex(of:10){parseLine(Data(line[..<e]));line.removeSubrange(...e)}
    }
   }
   proc.waitUntilExit()
   if stopped{return}
   let raw=String(decoding:((try? Data(contentsOf:err)) ?? Data()).suffix(8000),as:UTF8.self)
   if kind=="codex"{
      if !line.isEmpty{parseLine(line)}
      let valid=finished && proc.terminationStatus==0
      event("result",valid ? parsed(kind,result) : failure(bad+" "+raw))
   }else{
      let obj=object(line)
      event("result",proc.terminationStatus==0 ? parsed(kind,obj) : failure(raw+String(describing:obj["result"])+String(describing:obj["error"])))
   }
  }catch{event("result",failure(error.localizedDescription))}
 }
 func stop(){stopped=true;if proc.isRunning{proc.terminate()}}
}


@MainActor final class Router{
 weak var owner:Shell?
 var jobs=[String:CLIJob]()

 var folder:URL{FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0].appendingPathComponent("HegaoBoard")}
 var store:URL{folder.appendingPathComponent("studio.json")}
 func send(_ type:String,_ id:String,_ data:Obj){
   owner?.web.callAsyncJavaScript("window.boardEvent(type,id,data)",arguments:["type":type,"id":id,"data":data],in:nil,in:.page,completionHandler:nil)
 }
 func stop(_ id:String){jobs.removeValue(forKey:id)?.stop()}
 func close(){for j in jobs.values{j.stop()}}
 func dispatch(_ data:Obj){
   let cmd=data["cmd"] as? String ?? "",id=data["id"] as? String ?? "",k=data["k"] as? String ?? ""
   let content=data["text"] as? String ?? ""
   switch cmd{
   case "discover","refresh":scan(id,data)
   case "persist":
    do{
     guard !content.isEmpty && content.utf8.count<30_000_000 else{throw CocoaError(.fileWriteOutOfSpace)}
     try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
     try Data(content.utf8).write(to:store,options:.atomic)
     try FileManager.default.setAttributes([.posixPermissions:0o600],ofItemAtPath:store.path)
    }catch{send("saveError",id,[:])}
   case "diagnose":
    let directory=folder
    DispatchQueue.global(qos:.userInitiated).async{
      let info=Discovery.local()
      let path=Discovery.codex()
      let used=info["login"] as? String=="signed" && data["skipLimit"] as? Bool != true ? Discovery.readLimits(path) : nil
      let ok=Delivery.probe(directory)
      Task{@MainActor in
        var result=info
        result["storage"]=ok;result["used"]=used ?? -1
        self.send("diagnosed",id,result)
      }
    }
   case "copy":
    NSPasteboard.general.clearContents();NSPasteboard.general.setString(content,forType:.string)
    if k=="doubao",let app=Discovery.doubao(){NSWorkspace.shared.openApplication(at:app,configuration:.init())}
   case "export":
    guard let window=owner?.window else{return}
    let panel=NSSavePanel()
    let base=String((data["title"] as? String ?? "项目交付").prefix(48)).replacingOccurrences(of:"/",with:"-").replacingOccurrences(of:":",with:"-")
    panel.nameFieldStringValue=k=="log" ? "项目记录.md" : base+(k=="rtf" ? ".rtf":".md")
    panel.canCreateDirectories=true
    panel.isExtensionHidden=false
    panel.beginSheetModal(for:window){[weak self] answer in
      if answer == .OK, let url=panel.url{do{
        let file=try Delivery.encoded(content,rich:k=="rtf")
        try file.write(to:url,options:.atomic)
        guard try Data(contentsOf:url)==file else{throw CocoaError(.fileWriteUnknown)}
        self?.send("exported",id,["name":url.lastPathComponent])
     }catch{self?.send("exportError",id,[:])}}
    }
   case "abort":stop(id)
   case "request":
    guard k=="codex" else {send("result",id,["error":"自动执行仅使用 ChatGPT 客户端。"]);return}
    guard jobs.isEmpty else{send("result",id,["error":"已有任务执行中。"]);return}
    let model=(data["model"] as? String ?? "").trimmingCharacters(in:.whitespacesAndNewlines)
    guard model.count<150,content.utf8.count<600000,!content.isEmpty else{send("result",id,["error":"输入过长或内容为空。"]);return}
    if k=="codex",model.range(of:"^gpt-[a-zA-Z0-9.-]{1,80}$",options:.regularExpression)==nil {send("result",id,["error":"未选定可用模型，已停止发送。"]);return}
    if !Discovery.codex().isEmpty{
      let slot=data["slot"] as? String ?? ""
      let allowed=Discovery.allowed(model,slot)
      guard allowed else{send("result",id,["error":"这个型号不在已识别的对应模型档位中。请重新检测。"]);return}
      let path=Discovery.codex(),effort=data["effort"] as? String ?? "low"
      let job=CLIJob(id,k){[weak self] typ,payload in
        Task{@MainActor in
          guard let self,self.jobs[id] != nil else{return}
          if typ=="result"{self.jobs[id]=nil}
          self.send(typ,id,payload)
        }
      }
      jobs[id]=job
      DispatchQueue.global(qos:.userInitiated).async{job.start(path,content,model,effort)}
    }else{send("result",id,["error":"未发现对应的客户端命令行。"]);return}
    DispatchQueue.main.asyncAfter(deadline:.now()+245){[weak self] in
      guard let self,self.jobs[id] != nil else{return}
      self.stop(id);self.send("result",id,["error":"等待超过 245 秒，已中止本次调用。","retry":true])
    }
   default:break
   }
 }
}

