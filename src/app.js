
const btn=(text,ic,act,cls='',dis=false)=>`<button data-act="${act}" class="${cls}" ${dis?'disabled':''}>${I(ic,16)}${text}</button>`
const percent=v=>v==null?'未知':v+'%'
let timer,paint=0,typeStart=0,typingKey,headless=location.search.includes('still')
function flash(v){clearTimeout(timer);$('#msg').textContent=v;$('#msg').classList.add('show');timer=setTimeout(()=>$('#msg').classList.remove('show'),3400)}
function schedule(){if(!paint)paint=setTimeout(()=>{paint=0;render()},160)}
function change(op){
 if(isLive)return
 previous=JSON.parse(JSON.stringify(d));const prev=d.events[0];op()
 if(waiting()!==-1)focus=waiting()
 if(prev!==d.events[0])flash(d.events[0].title+' · '+d.events[0].desc)
 render()
}
function setup(){
 for(const el of $$('[data-icon]'))el.insertAdjacentHTML('afterbegin',I(el.dataset.icon))
 $('#roles').innerHTML=names.map((v,r)=>`<div class="unit" data-r="${r}"><button class="role" data-act="choose${r}" aria-label="查看${v}的执行实况"><div class="portrait">${persona(r)}<span class="tag"></span></div><div class="role-label"><b>${v}</b><small></small></div><div class="ringrow"></div><div class="rail"></div></button></div>`).join('')
 $('#selector').innerHTML=names.map((v,r)=>`<button style="--rc:${hues[r]}" data-act="choose${r}"><i></i>${v}</button>`).join('')
 $('#file').onchange=e=>{if(e.target.files[0])attachBrowser(preferred,e.target.files[0],null)}
 if(native)send('apps',0)
 setInterval(()=>{
   if(!isLive)return
   Object.entries(readers).forEach(([r,z])=>{if(z.handle)pollOne(+r,z.handle)})
   if(streams.some(z=>z.time&&Math.abs(Date.now()-z.time-20500)<600))schedule()
 },800)
 render()
}
function routes(){
 const f=$('#flow')
 let active=roleInfo(1).busy||roleInfo(2).busy,review=roleInfo(3).busy
 const sig=[innerWidth<550,isLive,active,review,motion,d.paused,d.step,roleInfo(1).busy,roleInfo(2).busy].join()
 if(f.dataset.key===sig)return;f.dataset.key=sig
 const paths=['M225 292 C309 292 280 127 410 127','M225 292 C309 292 280 449 410 449','M590 127 C720 127 691 292 775 292','M590 449 C720 449 691 292 775 292']
 f.innerHTML=`<defs><pattern id="mesh" x="0" y="0" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="var(--spot)"/></pattern></defs><rect width="100%" height="100%" fill="url(#mesh)"/>`
 if(isLive||innerWidth<550)return
 f.innerHTML+=paths.map((path,i)=>{
   const run=i<2?roleInfo(i+1).busy:review, pen=d.step<4&&i>=2, color=i<2?'#9587f0':hues[i-1]
   return `<g style="--edge:${color}"><path id="curve${i}" d="${path}" class="route ${pen?'pending':''}"/>
    <path d="${['M400 121l10 6-10 6','M400 443l10 6-10 6','M765 286l10 6-10 6','M765 286l10 6-10 6'][i]}" stroke="${pen?'var(--muted)':color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    ${run&&motion?`<circle class="packet" r="6" fill="${color}" stroke="var(--paper)" stroke-width="2"><animateMotion dur="2.8s" begin="-${i*.7}s" repeatCount="indefinite" path="${path}"/></circle>`:''}</g>`
 }).join('')
}
function node(r){
 const a=roleInfo(r),el=$$('.unit')[r],m=el.querySelector('.tag')
 el.className='unit'+(r===focus&&!all?' picked':'')+(a.busy?' busy':'')+(a.high?' high':'')+(a.blocked?' bad':'')
 el.querySelector('.role-label small').textContent=a.name
 el.title=names[r]+' · '+a.task+' · '+a.scope+'已用 '+percent(a.p)
 m.innerHTML=(a.busy?'<span class="waves"><s></s><s></s><s></s></span>':a.blocked?I('alert',12):a.state==='已完成'?I('check',12):'')+txt(a.state)
 el.querySelector('.ringrow').innerHTML=`<svg class="ring" viewBox="0 0 28 28"><circle r="11" cx="14" cy="14" fill="none" stroke="var(--hair)" stroke-width="4"/><circle r="11" cx="14" cy="14" pathLength="100" fill="none" stroke="var(--ch)" opacity="${a.p==null?0.5:1}" stroke-linecap="round" stroke-width="4" stroke-dasharray="${a.p==null?'2 10':a.p+' 100'}"/></svg>${txt(a.scope)}<b>${percent(a.p)}</b>`
 el.querySelector('.rail').textContent=a.total==null?'用量未返回':num(a.total)+' Token'
 el.querySelector('button').setAttribute('aria-label',names[r]+' '+a.name+'，'+a.state+'，'+a.scope+'已用 '+percent(a.p)+'，'+(a.total==null?'用量未返回':num(a.total)+' Token'))
 el.querySelector('button').setAttribute('aria-pressed',String(!all&&focus===r))
 $$('#selector button')[r].classList.toggle('selected',focus===r&&!all)
}
function chart(frac,col){return `<div class="bar" style="--rc:${col};--frac:${(frac||0)/100}"><b></b></div>`}
function item(e,i){
 return `<div class="entry ${i===0?'first':''}"><div class="eicon">${I(e.k,15)}</div><div><div class="logHead"><span>${txt(e.title)}</span><time>${txt(e.time)}</time></div>${all?`<small>${names[e.r]||'系统'} · ${txt(e.model||'本地调度')}</small>`:''}${e.desc?`<p>${txt(e.desc)}</p>`:''}</div></div>`
}
function showTimeline(){
 const r=focus, a=roleInfo(r), i=d.assignment[r],es=(isLive?events:d.events).filter(e=>all||e.r==r).slice(0,35)
 const live=all?names.some((_,r)=>roleInfo(r).busy):a.busy
 $('aside').classList.toggle('idle',!live)
 $('#all').classList.toggle('sel',all)
 const stats = isLive ? '本次' : '累计'
 $('#identity').innerHTML=all?
  `<div class="metric" style="padding:0"><b>${isLive?'各连接最近用量':'项目累计'} · ${num(isLive?(streams.some(z=>z.total!=null)?streams.reduce((sum,z)=>sum+(z.total??0),0):null):d.uses.reduce((t,u)=>t+u[2]+u[3],0))} Token</b></div>`:
  `<div class="profile">${persona(r,true)}<div><h3>${txt(a.name)}</h3><p>${txt(a.task)}</p></div><button class="icon" title="${isLive?'管理来源':'模型与用量'}" data-act="${isLive?'connect':'meters'}">${I('mix')}</button></div>
  <div class="metric"><b><small style="margin:0">${stats} </small>${num(a.total)}<small>Token</small></b><span>输入 ${num(a.in)}　输出 ${num(a.out)}</span></div>
  ${chart(a.p,a.high?'#ee9236':hues[r])}
  <div class="usage"><span class="${a.high?'warn':''}">${a.high?'⚠ ':''}${txt(a.scope)}${a.p==null?'未知':'已用 '+a.p+'%'}</span><span>${txt(a.meter)}</span></div>`
 const key=[r,d.edit,d.step,i,isLive].join('-');$('aside').classList.toggle('just-switched',key!==typingKey)
 if(key!==typingKey){typingKey=key;typeStart=performance.now()}
 let line=(!all&&a.text)?`<div class="entry first"><div class="eicon">${I(r==2?'search':'pen',15)}</div><div><div class="logHead"><span>${isLive?'最近正文':a.blocked?'等待接替':d.paused?'已暂停':r==1?'正在撰写第 4 段':r==2?'核对资料':'比对任务书'}</span><time>${isLive?((readers[r]&&!readers[r].handle)?'文件快照':'事件文件'):'演示输出'}</time></div><div id="words" class="out"></div></div></div>`:''
 const timeline=$('#timeline'), old=timeline.scrollTop
 timeline.innerHTML=line+es.map((e,k)=>item(e,k+Number(!!line))).join('')||'<div class="notice">还没有收到可展示的步骤。请选择该角色的事件文件。</div>'
 timeline.scrollTop=old
 if(line){if(isLive){$('#words').textContent=a.text;$('#words').scrollTop=$('#words').scrollHeight}else writeDemo()}
 $('#command').innerHTML=isLive?
    btn('管理事件源','plug','connect','primary')+btn('返回演示','back','exit'):
    all?btn('完整记录','list','history','primary'):done(r)?btn('查看稿件','file','draft','primary')+btn('用量详情','mix','meters'):
    `<small>${['自动接替','切换前确认','严格等待'][d.policy]}　·　${fallback(r)==null?'暂无可用备用模型':'备选 '+models[fallback(r)]}</small>`+btn('模拟耗尽','bolt','empty','',!ready(i))+btn('改派模型','swap','assign','primary')
}
let lastTypeTick=performance.now()
function writeDemo(){
 const el=$('#words');if(!el||isLive||all)return
 const {text,busy}=roleInfo(focus)
 const shown=motion&&busy?text.slice(0,22+Math.floor((performance.now()-typeStart)/64)):text
 if(el.textContent!==shown)el.textContent=shown
 el.classList.toggle('caret',motion&&busy&&shown.length<text.length)
}
setInterval(()=>{let t=performance.now();if(d.paused||document.hidden)typeStart+=t-lastTypeTick;else if(page==='map'&&!isLive)writeDemo();lastTypeTick=t},64)
function render(){
 document.body.classList.toggle('realtime',isLive)
 document.body.classList.toggle('still',!motion)
 document.body.classList.toggle('paused',!isLive&&d.paused)
 $('#motion').classList.toggle('on',!motion)
 $('#motion').title=motion?'减少动效':'开启动效';$('#motion').setAttribute('aria-label',$('#motion').title)
 $('#connect').innerHTML=I('plug')+(isLive?'管理实况':'接入实况')
 $('#workspace').hidden=page!=='map';$('#other').hidden=page==='map'
 $$('nav button').forEach(b=>{b.classList.toggle('current',b.dataset.nav===page);b.setAttribute('aria-current',b.dataset.nav===page?'page':'false')})
 if(page!=='map'){drawPage();return}
 $('#other').textContent=''
 $('#source').textContent=isLive?'本地事件 · 只读':'演示项目   /   模拟用量'
 $('#project').textContent=isLive?'本机运行实况':'AI 眼镜购买指南'
 const blocked=waiting()!==-1
 $('#controls').innerHTML=isLive?btn('返回演示','back','exit','subtle'):(d.step<5?btn(d.paused?'继续':'暂停',d.paused?'play':'pause','pause','subtle'):'')+btn(d.step===5?'看稿件':blocked?'处理接替':d.step===4?'通过终审':'推进任务',d.step===5?'file':'next','next','primary',d.paused&&!blocked&&d.step<5)
 $('#steps').innerHTML=isLive?`<span>${streams.filter(z=>z.attached).length} 个文件源　·　不控制外部任务</span>`:
  `<div>${[1,2,3,4,5].map(j=>`<i>${j<=d.step?'<b></b>':''}</i>`).join('')}</div><span><strong>任务进度　${d.step} / 5</strong>${d.step===5?'已完成':blocked?'等待接替':d.paused?'已暂停':d.step===4?'终审中':d.edit?'第 '+d.edit+' 轮返工':'写作与核查'}</span>`
 $('#undo').disabled=!previous;$('#undo').hidden=$('#reset').hidden=isLive
 $('#back').hidden=isLive||d.step!==4
 $('#back').innerHTML=I('back',14)+(d.edit>=2?'已返工两轮':'退回修改')
 $('#back').disabled=blocked||d.paused||d.edit>=2
 for(let i=0;i<4;i++)node(i)
 routes();showTimeline()
}


function drawPage(){
 let out=`<div class="headrow"><div><h2>${({history:'运行记录',meters:'模型与用量',draft:isLive?'接收的正文':'稿件预览'})[page]}</h2><p class="description">${isLive?'本机事件 · 只读':'AI 眼镜购买指南　/　模拟数据'}</p></div>${btn('回到现场','back','map','subtle')}</div>`
 if(page==='meters'){
  if(isLive)out+=btn('管理事件文件','plug','connect','primary')+streams.map((s,r)=>{
    let a=roleInfo(r)
    return `<div class="model"><div><strong>${names[r]}</strong><p>${txt(a.name)}</p></div><div>${txt(a.task)}${chart(a.p,hues[r])}<small>${txt(a.scope)} ${percent(a.p)}</small></div><div class="count">${num(a.total)} Token<p>${a.state}</p></div>${btn('',s.attached?'cross':'plug',s.attached?'remove'+r:'pick'+r,'subtle')}</div>`
  }).join('')
  else out+=`<div class="toolbar"><label for="policy">接替规则</label><select id="policy">${['自动接替','切换前确认','严格等待'].map((v,i)=>`<option value="${i}" ${i==d.policy?'selected':''}>${v}</option>`).join('')}</select><label for="threshold">提醒阈值</label><select id="threshold">${[60,70,75,80,85,90,95].map(v=>`<option value="${v}" ${v==d.threshold?'selected':''}>${v}%</option>`).join('')}</select>${btn(d.hidden?'恢复 Gemini 上限':'模拟上限未知','info','unknown','subtle')}</div>`+
  models.map((m,i)=>`<div class="model"><div><strong>${m}</strong><p>${!d.enabled[i]?'已关闭':!ready(i)?'预算不足':(pct(i)||0)>=d.threshold?'用量预警':'已启用'}</p></div><div>${scopes[i]}已用　${percent(pct(i))} ${i? '　'+num(amount(i))+' / '+(pct(i)==null?'未知':num(caps[i])):''}${chart(pct(i),(pct(i)||0)>=d.threshold?'#df8a30':'#8174ed')}<p class="description">${['军师与终审共享 5 小时窗口，仅记一次。','含其他项目已用的 16,000 Token。','本机设置的项目预算。','主笔备用连接。','规划、核查与终审备用连接。'][i]}</p></div>
  <div class="count"><small>本项目</small><p>${num(tally(i).reduce((a,b)=>a+b))} Token</p></div><button role="switch" aria-label="${m}模型开关" aria-checked="${d.enabled[i]}" class="switch" data-act="toggle${i}"></button></div>`).join('')+'<div class="notice">开关只控制演示项目。关闭当前执行模型会保存模拟进度，再按接替规则处理。</div>'
 }else if(page==='history'){
   out+=(isLive?events:d.events).map(e=>`<div class="logrow"><span class="time">${txt(e.time)}</span><span class="mark" style="--rc:${hues[e.r]||'#888'}"></span><div><b>${names[e.r]||'系统'}　${txt(e.title)}</b><p>${txt(e.desc)}</p></div><small>${txt(e.model||'本机')}</small></div>`).join('')||'<p>暂无可展示的运行记录。</p>'
 }else if(isLive){
  out+='<article>'+streams.map((z,r)=>z.attached?`<h3>${names[r]} · ${txt(z.name)}</h3><p>${txt(clean(z.body,18000)||'尚未接收到正文片段。')}</p>`:'').join('')+'<small>每个文件只在本机内存保留最近 18,000 个正文字符。</small></article>'
 }else{
  out+=' <article><h2>怎么选一副适合自己的 AI 眼镜？</h2><p class="description">已保存 '+(d.step>=4?4:3)+' / 4 段　·　'+(d.step===5?'终审完成':'示例草稿')+'</p>'
  out+=['先从使用场景选起','拍摄与显示','把续航换算成日程','提前问清配镜条件'].map((t,i)=>`<h3>${t}</h3><p>${i===3?d.step===3?(d.edit?variants[d.edit-1]+'（待修订）':variants[0].slice(0,23)+'……（草稿）'):variants[d.edit]:para[i]}</p>`).join('')
  if(d.edit>0&&d.step>=4)out+='<p class="description">上一版　'+variants[d.edit-1]+'</p>'
  out+='<div class="notice">待核事项　具体型号的适配范围，应以对应产品的配镜资料为准。</div></article>'
 }
 $('#other').innerHTML=out
}
function modal(title,body){
 const dialog=$('#dialog')
 dialog.innerHTML=`<div class="headrow"><h2>${title}</h2><button class="icon" data-act="close" aria-label="关闭">${I('cross')}</button></div>`+body
 if(!dialog.open)dialog.showModal()
}
function bridgePanel(){
 const appText=native?`<div class="tip">${I('eye')}<span>已打开的客户端　${txt(realApps.join('、')||'未检测到')}。客户端状态无法说明具体模型在做什么。</span></div>`:''
 modal('接入执行实况',`<p>为每个角色选择一个已获授权的事件文件。支持 Codex JSONL、常见流式 API 响应和小对事件。只在本机读取，不发起模型请求。</p>${appText}${names.map((nm,r)=>`<div class="pick">${persona(r,true)}<div><b>${nm}</b><p>${streams[r].attached?txt(roleInfo(r).state)+' · '+txt(streams[r].name):'未接入'}</p></div>${streams[r].attached?btn('断开','cross','remove'+r,'subtle'):btn(native||window.showOpenFilePicker?'选文件':'导入','upload','pick'+r,'subtle')}</div>`).join('')}
 <div class="notice">${native||window.showOpenFilePicker?'文件每追加一行完整事件，界面就会更新。末尾需要换行。':'当前浏览器支持导入快照。要跟踪文件新增内容，请用 Mac 版。'} 文件可能包含私密正文，请只选择用于本项目的日志。断开后清空对应记录。</div>
 ${isLive?btn('全部断开，返回演示','back','exit','pill'):''}`)
}
function selectModel(){
 const r=focus
 modal('改派'+names[r],'<p>从最近的段落继续，已保存的内容保持不变。</p>'+choices[r].map(i=>`<div class="pick"><div><b>${models[i]}</b><p>${!d.enabled[i]?'已关闭':!ready(i)?'预算不足':scopes[i]+'已用 '+percent(pct(i))}</p></div>${btn(d.assignment[r]===i?'当前模型':'交接','swap','route'+i,'subtle',!ready(i)||d.assignment[r]===i||done(r))}</div>`).join('')+btn('调整模型开关','mix','meters','pill'))
}
function go(to){page=to;render();window.scrollTo(0,0)}
document.addEventListener('change',e=>{
 if(!isLive&&['threshold','policy'].includes(e.target.id)){
 const id=e.target.id,v=Number(e.target.value)
 change(()=>{d[id]=v;log(-1,'设置已更新',id==='threshold'?'预警阈值 '+v+'%':['自动接替','切换前确认','严格等待'][v],'mix');route()})
 $('#'+id)?.focus()
 }
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled||b.closest("#studio,#sheet,[data-b]"))return
 const a=b.dataset.act||b.dataset.nav||b.id,idx=+a.slice(-1)
 if($('#dialog').open)$('#dialog').close()
 if(['map','draft','history','meters'].includes(a)){go(a);return}
 if(a==='connect'){if(native)send('apps',0);bridgePanel();return}
 if(a.startsWith('pick')){choose(idx);return}
 if(a.startsWith('remove')){stop(idx);if(streams.every(s=>!s.attached))clearLive();else render();return}
 if(a==='exit'){clearLive();return}
 if(a==='theme'){document.body.classList.toggle('dark');b.innerHTML=I(document.body.classList.contains('dark')?'sun':'moon');return}
 if(a==='motion'){if(matchMedia('(prefers-reduced-motion: reduce)').matches){flash('已跟随系统的减少动态效果设置。');return}motion=!motion;render();return}
 if(a==='all'){all=!all;$('#timeline').scrollTop=0;render();return}
 if(a.startsWith('choose')){focus=idx;all=false;$('#timeline').scrollTop=0;render();if(innerWidth<=900&&b.classList.contains('role'))$('aside').scrollIntoView({behavior:motion?'smooth':'auto',block:'start'});return}
 if(isLive)return
 if(a==='undo'&&previous){d=previous;previous=null;render();flash('已撤销上一步');return}
 if(a==='reset'){change(()=>{d=fresh();focus=1;all=false;typeStart=performance.now();typingKey=''});flash('已重置演示项目');return}
 if(a==='empty'){change(()=>exhaust(focus));return}
 if(a==='assign'){selectModel();return}
 if(a.startsWith('route')){change(()=>assign(focus,idx));return}
 if(a.startsWith('toggle')){change(()=>toggle(idx));return}
 if(a==='unknown'){change(()=>d.hidden=!d.hidden);return}
 if(a==='pause'){change(()=>d.paused=!d.paused);return}
 if(a==='back'){all=false;change(()=>progress(true));return}
 if(a==='next'){
  if(d.step===5){go('draft');return}
  if(waiting()!==-1){focus=waiting();all=false;render();selectModel();return}
  all=false;change(()=>progress())
 }
})
window.addEventListener('resize',()=>{if(page==='map') routes()})
setup()

