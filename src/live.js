
const roleKeys=['planner','writer','researcher','reviewer']
function blank(){return {name:'未接入',phase:'未接入',historic:true,body:'',input:null,output:null,total:null,percent:null,scope:'额度',time:0,note:'等待选择事件文件',part:'',hits:0,invalid:0,attached:false,start:0,err:'',seen:new Set(),task:null}}
let streams=names.map(blank),events=[],readers={},browserTimer,realApps=[],preferred=1
const native=!!window.webkit?.messageHandlers?.bridge
const send=(cmd,r)=>window.webkit?.messageHandlers?.bridge?.postMessage({cmd,r})
const clean=(x,len=320)=>String(x??'').slice(0,len).replace(/(Bearer\s+|sk-|AIza)[\w.-]{8,}/ig,'[已隐藏]').replace(/(password|api[_-]?key|授权码|token|key|secret)\s*[=:]\s*[^\s,]+/ig,'$1=[已隐藏]')
function count(x){return typeof x==='number'&&Number.isSafeInteger(x)&&x>=0?x:null}
function usage(s,u){
 if(!u)return
 let a=count(u.input_tokens??u.prompt_tokens??u.promptTokenCount??u.inputTokens??u.input)
 let b=count(u.output_tokens??u.completion_tokens??u.candidatesTokenCount??u.outputTokens??u.output)
 let total=count(u.total_tokens??u.totalTokenCount??u.totalTokens??u.total)
 if(a!=null)s.input=a
 if(b!=null)s.output=b
 if(total!=null)s.total=total
 else if(a!=null&&b!=null)s.total=a+b
}
function parseEvent(r,obj){
 if(!obj||typeof obj!=='object')return
 let s=streams[r],kind=obj.type||obj.method||obj.event, p=obj.params||obj
 if(kind==='event_msg'||kind==='response_item'){p=obj.payload||{};kind=p.type}
 if(!kind&&obj.candidates)kind='gemini'
 if(!kind&&obj.choices)kind='chat'
 if(!kind&&(p.usage||p.usageMetadata))kind='usage'
 if(!kind||/reasoning|thought|summarytext|user_message|developer_message|system_message/i.test(kind))return
 const meta=obj.event_id??(obj.sequence_number!=null&&obj.response_id?obj.response_id+'_'+obj.sequence_number:null)
 if(meta!=null){if(s.seen.has(meta))return;s.seen.add(meta);if(s.seen.size>5000)s.seen.delete(s.seen.values().next().value)}
 const u=p.usage??p.response?.usage??p.usageMetadata??p.info?.last_token_usage??p.tokenUsage?.last
 const model=clean(p.model||p.response?.model||p.modelVersion||'',60)
 if(model&&s.name!==model&&s.name!=='未接入'&&s.name!=='模型未标注'){
   s.name=model;s.percent=null;s.scope='额度';s.input=s.output=s.total=null;s.body='';s.phase='已连接';s.note='模型已更换'
 }
 const T=Date.parse(obj.timestamp||p.time)
 const ts=Number.isFinite(T)?new Date(T).toLocaleTimeString('zh-CN',{hour12:false}):s.historic?'已有记录':stamp()
 function add(title,desc='',k='check',phase){
   if(phase)s.phase=phase
   if(model)s.name=model
   if(s.name==='未接入')s.name='模型未标注'
   s.hits++;s.note=title;s.time=Date.now()
   if(!title)return
   events.unshift({r,title,desc:clean(desc),k,time:ts,model:s.name})
   if(events.length>450)events.length=450
 }
 function output(message,replace=false){
  if(typeof message!=='string'||!message.length)return
  if(s.phase!=='输出中'||s.firstLive)add('收到正文','按事件文件返回的内容显示。','pen','输出中')
  s.firstLive=false;s.body=(replace?message:s.body+message).slice(-18000);s.time=Date.now()
 }
 function finish(){add('任务完成',s.total==null?'服务未返回总 Token。':'本次返回 '+num(s.total)+' Token。','check','已完成')}
 const tag=kind.replaceAll('/','.')
 if(['start','turn.started','task_started','response.created','started','turn.start'].includes(tag)){
   s.body='';s.start=Date.now();s.input=s.output=s.total=null;s.percent=null;s.scope='额度'
   add('开始任务',p.label||'等待任务输出。','play','执行中')
 }else if(['turn.completed','task_complete','response.completed','done','completed','finish'].includes(tag)){
   usage(s,u);if(p.turn?.status==='failed'||p.turn?.status==='interrupted')add('任务中断','请检查任务来源。','alert','已中断');else finish()
 }else if(['thread.started','session_meta','turn_context','thread.name.updated','metadata'].includes(tag)){
   add('收到会话信息',model||'事件里尚未提供模型名称。','chip','已连接')
 }else if(['item.started','item.completed'].includes(tag)){
   const item=p.item||{}, t=item.type||''
   if(/reasoning|thought|usermessage/i.test(t))return
   if(['agent_message','agentMessage'].includes(t)){if(tag==='item.completed')output(item.text,true);return}
   let op=({mcp_tool_call:'工具调用',mcpToolCall:'工具调用',command_execution:'命令执行',commandExecution:'命令执行',web_search:'网页检索',webSearch:'网页检索',file_change:'文件更新',fileChange:'文件更新',plan:'计划更新',dynamicToolCall:'工具调用'})[t]
   if(!op)return
   const failed=item.status==='failed'||item.status==='error'
   add(op+(failed?'失败':tag==='item.started'?'开始':'结束'),clean(item.tool||item.name||'',80),failed?'alert':'search',failed?'异常':'执行中')
 }else if(tag==='message'&&p.role==='assistant'&&p.phase!=='commentary'){
   output((p.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join(''),true)
 }else if(['agent_message','agent.message'].includes(tag)){output(p.message||p.text,true)}
 else if(['item.agentMessage.delta','response.output_text.delta','delta','output'].includes(tag)){
   output(p.delta||p.text)
 }else if(['tool','step','handoff','function_call','exec_command_end','web_search_end','mcp_tool_call_end'].includes(tag)){
   add(({handoff:'交接任务',step:'执行步骤',web_search_end:'网页检索结束',exec_command_end:'命令执行结束',mcp_tool_call_end:'工具调用结束'})[tag]||'调用工具',clean(p.label||p.name||p.tool,100),'search','执行中')
 }else if(['response.failed','turn.failed','error','failed','task_failed','turn_aborted','response.incomplete'].includes(tag)){
   add('任务中断',clean(p.error?.code||p.code||'请在源应用中检查失败原因。',70),'alert','已中断')
 }else if(tag==='gemini'){
   if(model)s.name=model
   const v=p.candidates?.[0]
   for(const piece of v?.content?.parts||[]){if(!piece.thought&&piece.text)output(piece.text);if(piece.functionCall)add('调用工具',piece.functionCall.name,'search','执行中')}
   usage(s,u)
   if(v?.finishReason&&v.finishReason!=='STOP')add('输出已停止',v.finishReason,'alert','已中断')
   else if(v?.finishReason==='STOP')finish()
 }else if(tag==='chat'){
   if(model)s.name=model
   const v=p.choices?.[0]
   output(v?.delta?.content||v?.message?.content,!!v?.message)
   if(v?.delta?.tool_calls?.[0]?.function?.name)add('调用工具',v.delta.tool_calls[0].function.name,'search','执行中')
   usage(s,u)
   if(v?.finish_reason==='stop')finish()
   else if(v?.finish_reason==='tool_calls')add('等待工具结果','','search','执行中')
   else if(v?.finish_reason)add('输出已停止',v.finish_reason,'alert','已中断')
   else if(u&&s.total!=null&&!v)add('用量已更新',num(s.total)+' Token','chip')
 }else if(['usage','thread.tokenUsage.updated','token_count','account.rateLimits.updated','quota'].includes(tag)){
   usage(s,u||p)
   const primary=(p.rateLimits||p.rate_limits)?.primary
   const pc=p.usedPercent??primary?.usedPercent??primary?.used_percent
   if(typeof pc==='number'&&Number.isFinite(pc)&&pc>=0&&pc<=100){s.percent=Math.round(pc);s.scope=clean(p.scope||'共享额度',10)}
   if(s.total==null&&s.input==null&&s.output==null&&s.percent==null)return
   add('更新用量',s.total==null?'收到额度或分项用量。':'已报告 '+num(s.total)+' Token。','chip',s.hits?s.phase:'已连接')
 }
}
function records(r,data,flush=false,historical=false){
 const s=streams[r];if(s.historic&&!historical)s.firstLive=true;s.historic=historical;const lines=(s.part+data).split(/\n/);s.part=flush?'':lines.pop()
 if(s.part.length>1024*1024){s.part='';s.invalid++}
 for(let line of lines){
   line=line.trim().replace(/^data:\s*/,'')
   if(!line||line==='[DONE]'||line.startsWith('event:')||line.startsWith(':'))continue
   try{parseEvent(r,JSON.parse(line))}catch(e){s.invalid++}
 }
}
function streamInfo(r){
 const s=streams[r],stale=s.time&&Date.now()-s.time>20000&&['执行中','输出中'].includes(s.phase),state=s.err?'读入异常':s.historic&&s.hits?'已有记录':stale?'等待更新':s.phase
 const busy=['执行中','输出中'].includes(state)
 return {name:s.name,p:s.percent,scope:s.scope,in:s.input,out:s.output,total:s.total,busy,blocked:!!s.err||state==='已中断',high:s.percent>=d.threshold,state,
 task:s.err||(!s.hits&&s.invalid?'无法识别事件格式':s.historic&&s.hits?'文件记录 · '+s.note:stale?'超过 20 秒未收到事件':s.note),
 meter:s.percent==null?'上限未知':'来自事件流',text:clean(s.body.slice(-800),800)}
}
function mount(r,watch){
 delete readers[r]
 events=events.filter(e=>e.r!==r)
 streams[r]=blank();Object.assign(streams[r],{attached:true,phase:watch?'监听中':'已导入',note:watch?'等待完整的新事件':'等待读取事件'})
 isLive=true;focus=r;all=false;page='map'
}
function stop(r){
 if(native)send('stop',r)
 delete readers[r];streams[r]=blank();events=events.filter(e=>e.r!==r)
}
function clearLive(){
 for(let r=0;r<4;r++)stop(r)
 isLive=false;focus=1;all=false;page='map';render()
}
async function pollOne(r,handle){
 const z=readers[r]
 if(!z||z.locked)return
 z.locked=true
 try{
  const f=handle?await handle.getFile():z.file
  if(!z.initialized&&f.size>12*1024*1024)throw Error('large')
  if(z.baseline==null)z.baseline=f.size
  if(f.size<z.off)throw Error('changed')
  if(f.size>z.off){
   const end=handle?Math.min(z.off<z.baseline?z.baseline:f.size,z.off+262144):f.size
   const data=await f.slice(z.off,end).arrayBuffer()
   if(z!==readers[r])return
   records(r,z.decoder.decode(data,{stream:!!handle}),!handle,z.off<z.baseline)
   z.off=end;z.initialized=true;schedule()
  }
 }catch(e){
    if(z!==readers[r])return
    streams[r].err=e.message==='large'?'请选择小于 12 MB 的事件文件。':'文件变化或权限失效，请重新选择。';delete readers[r];schedule()
 }finally{z.locked=false}
}
function attachBrowser(r,file,handle){
 mount(r,!!handle)
 readers[r]={file,handle,off:0,decoder:new TextDecoder}
 render();pollOne(r,handle)
}
async function choose(r,watch=true){
 preferred=r
 if(native){send('pick',r);return}
 if(watch&&window.showOpenFilePicker){
   try{const [h]=await showOpenFilePicker({multiple:false});attachBrowser(r,null,h);return}catch(err){if(err.name==='AbortError')return}
 }
 $('#file').value='';$('#file').click()
}
window.receiveLocal=(kind,r,content)=>{
 if(kind==="openError"){flash(content);return}
 if(kind==='apps'){realApps=content;if($('#dialog').open&&$('#dialog h2')?.textContent==='接入执行实况')bridgePanel();return}
 if(kind==='error') {if(!isLive||!streams[r].attached){flash(content);return};streams[r].err=content}
 if(kind==='open')mount(r,true)
 if(kind==='replay'||kind==='data'){if(!isLive||!streams[r].attached)return;records(r,content,false,kind==='replay')}
 schedule()
}

