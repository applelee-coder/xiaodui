
const names=['军师','主笔','研究员','终审'], hues=['#8e7afa','#ef9735','#18b3a2','#ee7795']
const choices=[[0,4],[1,3],[2,4],[0,4]], models=['GPT','豆包 Pro','Gemini','豆包 Lite','Claude']
const caps=[100,50000,30000,50000,60000], scopes=['共享额度','今日预算','项目预算','项目预算','项目预算']
const variants=[
 '如果平时戴近视眼镜，先问清楚这款智能眼镜能不能配近视镜片。试戴时稍微低头，看看镜架是否容易下滑，再决定是否适合每天佩戴。',
 '近视用户先确认支持的度数，再把镜片加工费和镜架价格加起来比较。试戴时稍微低头，看看镜架会不会滑落。',
 '近视用户先确认度数范围、散光限制和本地配镜渠道。把镜片加工费算进总价，再试戴几分钟，看看镜架是否容易下滑。'
]
const para=['先想一想，明天出门你最想用眼镜做什么？随手拍下旅途，听懂一句外语，还是抬眼就能看到路线？先挑一个最常用的场景。','拍摄和显示要分开试。如果在意记录体验，可以在逆光下拍一段，再走到街边听听收音。需要字幕时，试试转头后是否还能轻松看清。','从出门戴到下班，要拍多久、翻译多久、听多久？把这些时间记下来，再和相同使用条件下的续航信息比较。']
const stamp=()=>new Date().toLocaleTimeString('zh-CN',{hour12:false})
const num=x=>x==null?'—':Number(x).toLocaleString('en-US')
const txt=x=>String(x??'').replace(/[&<>"']/g,d=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[d]))
function fresh(){
 return {step:3,edit:0,paused:false,threshold:80,policy:0,window:32,
 enabled:[true,true,true,true,true],stop:[],assignment:[0,1,2,0],hidden:false,
 uses:[[0,0,3200,1000],[1,1,18600,8400],[2,2,9700,2900]],
 events:[
 [0,'任务书已确认','按拍摄、翻译、续航和配镜四个维度组织选购建议。','file'],
 [0,'拆分写作与核查','主笔负责四段正文，研究员独立核对适配条件。','nodes'],
 [2,'核对材料范围','收到镜片与手机兼容性核查清单。','search'],
 [1,'接收任务书','写一篇给首次购买 AI 眼镜的读者看的指南。','file'],
 [1,'保存了前 3 段','选购场景、拍摄与显示、续航。','check'],
 [2,'核查配镜条件','示例材料缺少具体型号的散光范围，暂时保留为待确认。','search'],
 [1,'今日预算已用 86%','本机预算还剩 7,000 Token，可由豆包 Lite 接替。','alert']
 ].map(([r,title,desc,k],i)=>({r,title,desc,k,time:new Date(Date.now()-[148,133,104,88,40,23,6][i]*1000).toLocaleTimeString('zh-CN',{hour12:false}),model:models[[0,1,2,0][r]]})).reverse()}
}
let d=fresh(),previous=null,focus=1,page='map',all=false,isLive=false, motion=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!location.search.includes('still')
function log(r,title,desc,k='check'){
 d.events.unshift({r,title,desc,k,time:stamp(),model:models[d.assignment[r]]})
}
function tally(i,role=false){return d.uses.filter(u=>u[role?0:1]==i).reduce((a,u)=>[a[0]+u[2],a[1]+u[3]],[0,0])}
function amount(i){return i===0 ? d.window:tally(i).reduce((a,b)=>a+b)+(i===1?16000:0)}
function pct(i){return i===2&&d.hidden ? null:Math.min(100,Math.floor(amount(i)*100/caps[i]))}
function ready(i){return d.enabled[i]&&!d.stop.includes(i)&&amount(i)<caps[i]}
function done(r){return r===0||d.step>=(r===3?5:4)}
function working(r){return d.step===3?[1,2].includes(r):r===3&&d.step===4}
function waiting(){return names.findIndex((_,r)=>working(r)&&!ready(d.assignment[r]))}
function fallback(r){return choices[r].find(i=>i!==d.assignment[r]&&ready(i))}
function assign(r,i){
 if(done(r)||!ready(i)||i===d.assignment[r]||!choices[r].includes(i))return
 const old=d.assignment[r];d.assignment[r]=i
 log(r,models[i]+' 接替'+names[r],models[old]+' → '+models[i]+(r===1?'。已保留前 3 段，接着写第 4 段。':'。保留原任务书及已完成内容。'),'swap')
}
function route(){
 for(let r=1;r<4;r++){
  if(done(r)||ready(d.assignment[r]))continue
  const to=fallback(r)
  if(d.policy===0&&to!==undefined)assign(r,to)
  else log(r,'已保留进度',to==null?'暂无可用替补，请启用其他模型。':d.policy===1?'等待确认接手模型。':'等待原模型恢复，也可以手动改派。','alert')
 }
}
function exhaust(r){
 const i=d.assignment[r];if(!ready(i)||done(r))return
 if(i===0)d.window=100;else d.uses.push([r,i,0,Math.max(0,caps[i]-amount(i))])
 d.stop.push(i);log(r,models[i]+' 达到上限','演练已暂停原模型，稿件与任务书保留。','alert');route()
}
function toggle(i){
 d.enabled[i]=!d.enabled[i]
 log(d.assignment.indexOf(i),models[i]+(d.enabled[i]?' 已启用':' 已停用'),d.enabled[i]?'已移交的工作不会自动切回。':'保留已有稿件，不再分配新任务。','mix')
 route()
}
function progress(revise=false){
 if(waiting()!==-1||d.paused||d.step>=5)return
 if(revise&&(d.edit>=2||d.step!==4))return
 const inc=d.step===3?[[1,1750,1250],[2,1300,500]]:revise?[[3,600,150]]:[[3,2100,450]]
 for(const [r,ii,oo] of inc){
  let i=d.assignment[r]
  if(i!==0&&amount(i)+ii+oo>caps[i]){
   d.stop.push(i);log(r,'下一步预计超出预算','当前剩余 '+num(caps[i]-amount(i))+' Token，预计需要 '+num(ii+oo)+'。','alert');route()
   if(waiting()===-1&&d.assignment[r]!==i)return progress(revise)
   return
  }
 }
 for(const [r,x,y] of inc){
  const i=d.assignment[r]
  if(i===0)d.window=Math.min(100,d.window+(revise?1:4))
  d.uses.push([r,i,x,y])
 }
 if(revise){
   d.edit++;d.step=3;focus=1
   log(3,'退回第 4 段',d.edit===1?'将镜片费用纳入总价。':'补充散光限制和配镜渠道。','back')
   log(1,'收到第 '+d.edit+' 轮修改要求',d.events[0].desc,'pen')
 }else if(d.step===3){
  log(1,'提交第 4 段',variants[d.edit],'file');log(2,'已标记待核项','具体型号的兼容性和度数范围还需核实。')
  d.step=4;focus=3;log(3,'收到正文与核查清单','检查四个选购维度及待核事项。','search')
 }else{
  d.step=5;focus=3;log(3,'示例终审完成','保留方法性建议。没有写入未经核实的型号参数，也没有自动发布。')
 }
 route()
}
function roleInfo(r){
 if(isLive)return streamInfo(r)
 const i=d.assignment[r],a=tally(r,true),p=pct(i),blocked=!ready(i)&&!done(r),busy=!blocked&&!d.paused&&working(r),paused=d.paused&&!done(r)&&working(r)
 return {name:models[i],p,scope:scopes[i],in:a[0],out:a[1],total:a[0]+a[1],busy,blocked,high:p!=null&&p>=d.threshold,
   state:done(r)?'已完成':blocked?'待接替':paused?'已暂停':busy?['','写作中','核查中','审稿中'][r]:'待开始',
   task:done(r)?['已确认任务书','已提交 4 段正文','已提交核查清单','已完成终审'][r]:blocked?'原连接暂不可用':r===1?(d.edit?'第 '+d.edit+' 轮修订':'第 4 段')+' · 镜片适配':r===2?'镜片与手机兼容性':busy?'核对任务书与正文':'等待正文和核查清单',
   meter:p==null?'上限未知':i===0?'5 小时窗口 · 共享':num(amount(i))+' / '+num(caps[i]),
   text:r===1&&d.step===3?variants[d.edit]:r===2&&d.step===3?'核对项目材料中的镜片适配条件。散光范围缺少型号依据，已标记为待核。':r===3&&d.step===4?'正在比对任务书。前 3 段覆盖使用场景、拍摄与显示、续航。第 4 段需检查配镜总价和适配限制。':''}
}
