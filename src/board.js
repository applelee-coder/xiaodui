
const stateNames={todo:'待处理',run:'执行中',confirm:'待确认',done:'已完成',blocked:'已阻塞'}
Object.assign(sym,{plus:'M12 5v14M5 12h14',send:'M12 20V4m-7 7 7-7 7 7',board:'M3 4h18v16H3zM9 4v16M3 12h18',download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',copy:'M8 8h12v12H8zM4 16V4h12'})
const sendBoard=(cmd,payload={})=>window.webkit?.messageHandlers?.bridge?.postMessage({board:true,cmd,...payload})
const button=(action,label,ic='',cls='',disabled=false)=>`<button data-b="${txt(action)}" class="${cls}" ${disabled?'disabled':''}>${ic?I(ic,16):''}${txt(label)}</button>`
const chip=(s,cls='')=>`<span class="badge ${cls}">${txt(s)}</span>`
const star=`<span class="gemstar"></span>`
const logo=(k,spin=false)=>`<span class="provider ${spin?'spinning':''}">${k==='gemini'?star:k==='human'?I('pen',24):`<img alt="" src="${images[({codex:'ChatGPT',openai:'ChatGPT',ark:'Doubao',agy:'Antigravity',claude:'Claude'})[k]]}">`}</span>`
let diagnosing='',readyBoard=false,mask='all',toastTimer,selectedTask=null,ticking=0,dirty=false
function saveBoard(){
 if(!readyBoard)return
 const text=JSON.stringify(book)
 if(native)sendBoard('persist',{text})
 else try{localStorage.setItem('hegaoTeams5',text)}catch{volatileMode=true}
}
function toast(s){
 const label=$('#sheet').open?$('#feedback'):null
 if(!label){flash(s);return}
 label.textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>label.textContent='',3700)
}
function closeDialog(){$('#sheet').close();selectedTask=null;$('#sheet').textContent=''}
function sheet(title,html){
 let box=$('#sheet')
 box.innerHTML=`<div class="headrow"><h2>${txt(title)}</h2>${button('close','关闭','cross','tiny')}</div>${html}<div id="feedback" role="status"></div>`
 if(!box.open)box.showModal()
}

const palette=['#8776ef','#0db49c','#f39943','#e8749c','#6c9fed','#9bb65e','#ca82e2','#4daec7']
const elapsed=ms=>Math.floor((Date.now()-ms)/1000)+' 秒'
const infoLabel=m=>!native&&!m?'本地预览':m==='ark'?'豆包 · 手动':m==='human'?'手动交付':modelName(m)
const budgetLabel=m=>book.budgets[m]?' · 预算 '+Math.floor(100*(modelTotal(m)||0)/book.budgets[m])+'%':''
const limitLabel=()=>availableLimit==null?'共享额度未知':'共享额度已用 '+availableLimit+'%'
const option=(k,v,s)=>`<option value="${txt(k)}" ${s===k?'selected':''}>${txt(v)}</option>`
function choicesFor(s,sel,empty='自动选择'){
 return option('',empty,sel)+modelList(s).map(m=>option(m,modelName(m)+(book.off.includes(m)?' · 关闭':''),sel)).join('')+(s==='work'?option('ark','豆包 · 桌面手动',sel)+option('human','手动交付',sel):'')
}
function rowCard(t){
 const p=projectNow,m=t.actual||planned(t),wait=canStart(t),busy=t.state==='run',body=t.answer||t.fragment,drag=!inFlight&&t.kind==='work'&&t.state!=='done'
 const history=p.records.filter(e=>e.id===t.id),uses=p.usage.filter(u=>u.id===t.id)
 const duration=t.state==='done'&&t.started&&t.completed>t.started?Math.ceil((t.completed-t.started)/1000):0
 const click=t.question&&t.state==='confirm'?button('continue','补充需求','pen','subtle'):t.kind==='plan'&&t.state==='done'?button('copyresult:'+t.id,'复制方案','copy','tiny'):busy?button('cancel','停止','pause','subtle'):
  (t.state==='done'||t.state==='confirm'||m==='human'?'':m==='ark'?button('handoff:'+t.id,'打开豆包','swap','subtle',!!inFlight||!!wait||!isDou()):button('start:'+t.id,t.kind==='review'?'验收':'执行','play','subtle',!!inFlight||!!wait||!native))+
  (m==='ark'&&t.state!=='done'?button('receive:'+t.id,'粘贴回复','file','subtle',!!inFlight||!!wait):'')+button('task:'+t.id,t.state==='confirm'?'确认':'调整','mix','tiny',!!inFlight)+(body?button('copyresult:'+t.id,'复制','copy','tiny'):'')
 return `<section class="jobbox ${t.state}"><div class="tasktop" draggable="${drag}" data-id="${t.id}"><b>${txt(t.title)}</b>${chip(stateNames[t.state],t.state)}</div>
 <div class="instruction">${txt(t.instructions)}</div>
 ${t.question&&t.state==='confirm'?`<div class="revnote">请补充信息<br>${txt(t.question)}</div>`:''}
 ${t.deps.length?`<div class="prereq">依赖　${t.deps.map(id=>txt(findCard(id)?.title)).join('、')}</div>`:''}
 <div class="currentnote">${busy?'<i class="wave"></i>':I(t.state==='done'?'check':t.state==='blocked'?'alert':'clock',14)}<span>${txt(t.state==='todo'&&wait?wait:t.note)}${busy?` · <span data-sec="${t.started}">${elapsed(t.started)}</span>`:duration?' · '+duration+' 秒':''}</span></div>
 ${t.state==='done'&&t.kind==='work'&&requestsFor(t).length?`<div class="revnote">已纳入复审的要求<br>${txt(requestsFor(t).join('\n'))}</div>`:''}
 ${t.fix?`<div class="revnote">返工要求<br>${txt(t.fix)}</div>`:''}
 ${body?`<div class="delivery"><div class="overline">${t.kind==='plan'?'方案与框架':t.kind==='review'?'验收意见':'交付内容'} <span>${body.length} 字符</span></div><div class="richtext">${txt(body)}</div></div>`:''}
 <div class="jobactions">${click}</div>
 ${uses.map(u=>`<div class="usagefine">${txt(infoLabel(u.model))} · 输入 ${num(u.input)} / 输出 ${num(u.output)} Token${u.cached?' · 其中缓存 '+num(u.cached):''}</div>`).join('')}
 ${history.length?`<div class="overline">执行记录<span>${t.attempts||0} 次调用</span></div><div class="historyline">${history.map(e=>`<div><time>${txt(e.time.split(' ').pop())}</time><span>${txt(e.message)}</span></div>`).join('')}</div>`:''}</section>`
}
function lane(r,ts){
 const t=ts.find(v=>v.state==='run')||ts.find(v=>v.state!=='done')||ts.at(-1)
 const active=t||{kind:r?'work':'plan',r},s=slot(active),m=t?.actual||planned(active),n=totalOf(projectNow.usage.filter(u=>u.model===m&&u.r===r))
 return `<div class="vlane" data-lane="${r}" style="--accent:${palette[r%palette.length]}">
 <div class="vhead"><button class="who" data-b="routing">${logo(ownerOf(m),t?.state==='run'||!!inFlight?.chat&&r===0)}<div><b>${txt(labels[r])}</b><small>${txt(infoLabel(m))}</small></div></button>
 <div class="vcount"><b>${n==null?'—':num(n)}</b><small>Token${budgetLabel(m)}</small></div></div>
 <div class="band"><span>${s==='core'?'核心大脑 · 规划与验收':m==='ark'?'桌面接力':m==='human'?'人工执行':'经济执行'}</span><span>${m&&ownerOf(m)==='codex'&&availableLimit!=null?'共享已用 '+availableLimit+'%　':''}${t?.state==='run'?'正在工作':ts.filter(x=>x.state==='done').length+' / '+ts.length}</span></div>
 <div class="cards">${ts.filter(x=>mask==='all'||(mask==='active'?x.state!=='done':x.state===mask)).map(rowCard).join('')||'<p class="nojob">当前没有匹配的任务</p>'}${r>0&&!projectNow.quick?button('add:'+r,'添加任务','plus','tiny',!!inFlight):''}</div></div>`
}
function boardRows(){
 const p=projectNow
 if(!p.brief)return launchView()
 if(p.legacy)return `<div class="legacy"><h2>上版项目 · 只读</h2><article><p>${txt(p.legacyReport)}</p></article></div>`
 const rows=labels.map((_,r)=>r).filter(r=>!p.quick||r!==0)
 return `<div class="columns flexteam" style="--members:${Math.min(!p.quick&&rows.length===1?2:rows.length,4)}">${rows.map(r=>lane(r,p.tasks.filter(x=>x.r===r))).join('')}${!p.quick&&rows.length===1?'<div class="awaitteam"><h2>分工待确认</h2><p>方案返回后，执行成员和各自的工作会出现在这里。</p></div>':''}</div>`
}
function launchView(){
 const q=projectNow.input||'',z=template(q||examples.dev)
 const m=planned({kind:'plan',r:0})
 return `<div class="launch"><div class="launchintro"><div>${logo('codex')}<span>核心大脑　·　${native?txt(modelName(m)):'本地预览'}</span></div><h2>这次要做什么？</h2><p>在下方输入目标。核心大脑负责定方向、拆任务和验收，执行工作交给轻量模型。</p></div>
 <div class="scenarios">${Object.keys(examples).map((k,i)=>`<button data-b="example:${k}" style="--accent:${palette[i]}">${I(['nodes','play','pen','list'][i],20)}<b>${types[k][0]}</b><small>${types[k].slice(1).map(x=>Array.isArray(x)?x[0]:x).join(' · ')}</small></button>`).join('')}</div>
 <div class="previewline" id="guess">${q?txt('本地预判　'+z.type+' · '+z.lead+'　具体分工由核心大脑决定。'):'选择示例只填入需求，不会调用模型。'}</div>${native?`<div class="presets">${[['auto','自动组队并执行','play'],['plan','先看分工','nodes'],['quick','轻量单步','pen'],['mix','豆包桌面接力','swap']].map(([mode,label,icon])=>button('mode:'+mode,label,icon,lastMode===mode?'subtle selected':'tiny')).join('')}${button('diagnose','本机自检','check','tiny',!!inFlight)}</div>`:''}</div>`
}
function graph(){
 if(!projectNow.brief||projectNow.legacy)return boardRows()
 return `<div class="tree">${projectNow.tasks.map((t,i)=>`<div class="graphrow">${logo(ownerOf(t.actual||planned(t)),t.state==='run')}<div><b>${txt(labels[t.r])} · ${txt(t.title)}</b><small>${txt(t.deps.length?'依赖 '+t.deps.map(id=>findCard(id)?.title).join('、'):'起点')}　|　${txt(infoLabel(t.actual||planned(t)))}</small></div>${chip(stateNames[t.state],t.state)}${button('task:'+t.id,'查看','eye','tiny',!!inFlight)}</div>`).join('')}</div>`
}
function discussion(){
 const wait=awaiting(),p=projectNow,chat=contentTab==='chat',open=contentTab!=='hidden',ask=lastMode==='chat'
 const modes=[['auto','自动组队并执行'],['plan','先看分工'],['mix','豆包桌面接力'],['chat','只和核心大脑讨论'],['quick','轻量单步'],['manual','本地预览分工']]
 const m=planned({kind:lastMode==='quick'?'work':'plan',r:lastMode==='quick'?1:0})
 return `<div class="dock">${open?`<div class="drawer"><div class="headrow"><b>${chat?'与核心大脑沟通':'项目运行记录'}</b>${button('fold','收起','down','tiny')}</div>
 <div id="chatlog">${chat?p.chat.map(v=>`<section class="bubble ${v.by==='我'?'mine':''}"><small>${txt(v.by)}</small>${txt(v.s)}</section>`).join('')||'<p>可以先讨论目标。需要执行时，选择自动组队。</p>':p.records.slice().reverse().map(e=>`<div class="evt"><small>${txt(e.time)} · ${txt(e.role||'项目')} ${txt(e.k||'')}</small><b>${txt(e.message)}</b><p>${txt(e.detail)}</p></div>`).join('')||'<p>尚未执行任务。</p>'}</div>${chat?(native&&p.chat.length&&!p.legacy?button('applychat','根据讨论准备需求','pen','subtle',!!inFlight||!!wait):''):button('logexport','导出记录','download','tiny')}</div>`:''}
 ${wait?`<div class="questionbar"><b>${txt(labels[wait.r])}等你补充</b> ${txt(wait.question)}</div>`:''}
 <div class="docktop"><label for="brief">${wait?'补充信息':p.brief?'补充需求或提问':'输入原始需求'}</label><span>${!native?'离线预览 · 仅本地建卡':lastMode==='manual'?'本地规则预览 · 不调用模型':lastMode==='mix'?'ChatGPT 规划与验收 · 豆包手动交接':(isLogin()?'已连接 ChatGPT':'检查客户端登录')+'　·　'+limitLabel()+(!p.brief&&!inFlight?(lastMode==='auto'?'　·　通常 3 次以上调用':lastMode==='plan'||lastMode==='quick'?'　·　先调用 1 次':''):'')}${inFlight?.chat?'　·　等待回复':''}</span><div>${button('chat','核心大脑','list','tiny')}${button('logs','运行记录','clock','tiny')}</div></div>
 <div class="composebar">${logo(ownerOf(m),!!inFlight?.chat)}<textarea id="brief" maxlength="30000" spellcheck="false" aria-label="输入原始需求" placeholder="${wait?'回答上方问题，保留项目并继续执行……':'例如，开发一个记账工具，或者策划一支新品发布视频……'}">${txt(p.input)}</textarea>
 <select id="purpose" aria-label="处理方式" ${wait?'hidden disabled':''}>${modes.filter(([k])=>native||k==='manual').map(([k,v])=>option(k,v,lastMode)).join('')}</select>${button('submit',wait?'补充并继续':lastMode==='manual'?'预览':ask?'提问':'发送','send','primary',!!inFlight||p.legacy)}</div></div>`
}

function redraw(persist=true){
 if(!readyBoard)return
 const p=projectNow,shown=p.tasks,done=shown.filter(t=>t.state==='done').length,oldScroll=$$('.cards').map(e=>e.scrollTop)
 const horizontal=$('.columns.flexteam')?.scrollLeft||0
 const busy=!!inFlight,editing=document.activeElement?.id==='brief',caret=editing?[$('#brief').selectionStart,$('#brief').selectionEnd]:null
 $('#topbar').innerHTML=`<div class="brand">${$('#archive .brand').innerHTML}<button data-b="projects" class="tiny">切换项目 ${I('down',14)}</button></div>
 <nav>${[['board','项目看板','board'],['graph','依赖图','nodes'],['draft','交付','file'],['links','模型连接','plug']].map(([a,v,i])=>button(a,v,i,a===screen?'current':'')).join('')}</nav>
 <div class="headActions">${button('new','新项目','plus','',busy)}${button('dark','',document.body.classList.contains('dark')?'sun':'moon','icon')}</div>`
 let body=$('#boardbody')
 body.innerHTML=screen==='links'?connections():screen==='draft'?manuscript():`<div class="desk"><div class="boardleft">
 <div class="projectname"><div><div class="source">${volatileMode?'仅本次保留':native?txt(p.type):'离线预览'}　/　${p.brief?(awaiting()?'等你补充':p.verdict==='quick'?'单步完成':p.verdict==='pass'?'验收通过':busy?'正在执行':p.source==='local'?'本地规则预览':p.source==='agent'?'核心大脑已组队':'待处理'):'等待需求'}</div><h1>${txt(p.title)}</h1></div>
 <div class="rowtools">${button('briefview','需求','file','subtle')}${busy?button('cancel','停止执行','pause','primary'):(p.verdict==='pass'||p.verdict==='quick'||p.legacy)?button('draft','查看交付','file','primary'):button('continue',awaiting()?'补充需求':workers().some(x=>x.handoff&&x.state==='blocked')?'接收豆包回复':p.brief?'继续执行':'填写需求',p.brief?'play':'pen','primary',!!p.brief&&!native)}</div></div>
 <div class="progressline"><div><b style="width:${100*done/shown.length}%"></b></div><small>${done} / ${shown.length} 已完成</small><small>${totalOf(p.usage)==null?'尚无用量回传':num(totalOf(p.usage))+' Token 已报告'}</small></div>
 <div class="boardtools"><div>${screen==='board'?[['all','全部'],['active','未完成'],['blocked','阻塞'],['done','已完成']].map(([a,v])=>button('filter:'+a,v,'',a===mask?'active':'')).join(''):'按实际负责人查看任务'}</div>${button('routing','团队与分工','mix','tiny')}</div>
 ${screen==='board'?boardRows():graph()}
 <div class="statusfoot"><span>${txt(p.records[0]?.message||'拖动任务标题改派负责人，点「调整」编辑任务或提交结果。')}</span>${button('logs','更多记录','clock','tiny')}</div></div>${discussion()}</div>`
 if($('.columns.flexteam'))$('.columns.flexteam').scrollLeft=horizontal
 $$('.cards').forEach((el,i)=>{el.scrollTop=oldScroll[i]||0})
 if($('#chatlog'))$('#chatlog').scrollTop=$('#chatlog').scrollHeight
 if(editing&&$('#brief')){$('#brief').focus();$('#brief').setSelectionRange(...caret)}
 if(persist)saveBoard()
}


function copyOut(text,k=''){
 if(native)sendBoard('copy',{text,k})
 else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).catch(()=>flash('浏览器未允许复制，请手动选择正文。'))
 else {flash('请手动选中正文复制');return}
 toast('已复制')
}
function exportOut(text,k){
 if(native)sendBoard('export',{text,k,title:projectNow.title})
 else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));a.download=(k==='log'?'项目记录':'小对')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
}

function connections(){
 const busy=!!inFlight
 const sw=(cmd,on)=>`<button data-b="${cmd}" role="switch" aria-checked="${!!on}" class="switch" ${busy?'disabled':''} aria-label="开关"></button>`
 const status=!native?'离线网页':book.clientOff?'已关闭':capabilities.login==='signed'?'已登录 · '+limitLabel():capabilities.codex?'未确认 ChatGPT 登录':'未找到客户端命令行'
 return `<div class="wide teamconfig"><div class="headrow"><h2>模型连接</h2><div class="rowtools">${button('diagnose','本机自检','check','subtle',busy||!native)+button('scan',discovering?'检测中':'重新检测','again','subtle',busy||!native||discovering)}${button('board','返回看板','back','primary')}</div></div>
 <p>只使用客户端。启动检测登录和可用型号，不发写作请求。执行消耗客户端额度。仅使用 ChatGPT 登录，不接受 API 密钥。</p>
 <div class="clientline">${logo('codex')}<div><b>ChatGPT · ${txt(capabilities.source||'客户端')}</b><small>${txt(status)}　·　${(capabilities.models||[]).length} 个可见型号</small></div>${sw('client',!book.clientOff)}</div>
 <div class="clientline">${logo('ark')}<div><b>豆包 · 桌面端</b><small>${capabilities.doubao?'已检测 · 手动传递任务和成果':'未检测到本地客户端'}　·　无 API 扣费路径</small></div>${sw('db',!book.dbOff)}</div>
 <div class="clientline"><div><b>自动接替</b><small>只在同档内重试一次。高阶模型不替代执行角色。ChatGPT 共享额度见顶后，同账号不再尝试其他型号。</small></div>${sw('fallback',book.backup)}</div>
 ${['core','work'].map(s=>`<h3>${s==='core'?'核心大脑 · 决策、架构、验收':'经济模型 · 具体执行'}</h3><p>${s==='core'?'按本机目录优先使用 Astra。':'按本机目录优先使用 Luna。没有合适的轻量模型时等待手动接力。'}</p>${modelList(s).map((m,i)=>`<div class="clientline"><div><b>${txt(modelName(m))}</b><small>${txt(tested[m]||'目录可见，实际可用性以调用为准')}　·　本项目 ${num(modelTotal(m))} Token ${budgetLabel(m)}</small></div>${button('budget:'+m,book.budgets[m]?num(book.budgets[m])+' 上限':'项目预算','mix','subtle',busy)}${sw('toggle:'+m,!book.off.includes(m))}</div>`).join('')||'<p>没有检测到对应型号。</p>'}`).join('')}
 <div class="notice">共享额度显示客户端返回的窗口中最高已用比例。无法核对额度时暂停自动调用。项目预算按型号已上报 Token 检查，单次请求可能超出余额。客户端已有订阅或额外积分规则仍然适用。</div>
 ${button('archive','旧版演示与只读事件文件','clock','tiny',busy)}</div>`
}
function routing(){
 const p=projectNow
 sheet('团队与分工',`<p>核心大脑自己设计方案、验收。其他角色只用经济模型或桌面手动接力。可为本项目修改成员名与连接。</p>
 ${labels.map((v,i)=>`<div class="duo"><label>${i?'执行成员 '+i:'核心大脑'}<input maxlength="26" id="member${i}" value="${txt(v)}"></label><label>${i?'执行模型':'高阶模型'}<select id="slot${i}">${choicesFor(i?'work':'core',p.route[i]||'',i&&p.strategy==='mix'?'豆包桌面接力':'跟随自动选择')}</select></label></div>`).join('')}
 ${p.brief&&!p.quick&&!p.legacy&&getCore('review')?button('addrole','增加执行成员','plus','tiny',!!inFlight||labels.length>=10):''}
 <p>模型单卡设置优先。重新组队时核心大脑将按新的需求分配职能。</p>${button('routeok','保存分工','check','pill',!!inFlight||p.legacy)}${button('links','模型开关与预算','plug','tiny')}`)
}
function openCard(t){
 selectedTask=t
 const plan=t.kind==='plan',work=t.kind==='work',review=t.kind==='review'
 sheet(t.new?'新增任务':t.title,`<div class="duo"><label>负责人<select id="owner" ${work&&!projectNow.quick?'':'disabled'}>${labels.map((v,i)=>!i&&work?'':option(i,v,t.r)).join('')}</select></label>
 <label>执行连接<select id="using">${choicesFor(slot(t),t.route,'跟随角色')}</select></label></div>
 <label>任务名称<input id="subject" value="${txt(t.title)}" maxlength="90"></label>
 <label>说明<textarea id="instructions">${txt(t.instructions)}</textarea></label>
 ${work&&!projectNow.quick?`<label>依赖项 · 只列前序任务</label><div class="dependencies">${projectNow.tasks.slice(0,t.new?-1:projectNow.tasks.indexOf(t)).filter(x=>x.kind==='work').map(x=>`<label><input type="checkbox" name="req" value="${x.id}" ${t.deps.includes(x.id)?'checked':''}>${txt(x.title)}</label>`).join('')||'依赖核心方案'}</div>`:''}
 ${plan&&t.state==='done'?'<p>重新组队请在底部输入新要求。</p>':`<div class="rowtools">${button('savecard',t.new?'添加到看板':'保存调整','check','subtle')}${!t.new?button('runcard','单独执行','play','primary',!native||!!canStart(t))+button('copytask','复制任务','copy','tiny'):''}</div>`}
 ${t.new?'':`<label>${plan?'待确认的分工 JSON':review?'验收意见':'交付内容'}<textarea id="answer">${txt(t.answer||'')}</textarea></label>
 <div class="rowtools">${plan&&t.state==='done'?'':button('accept',plan?'按分工建卡':review?'人工通过':'确认成果','check','subtle',!!canStart(t))}${review?button('revise','指定返工','back','tiny',!!canStart(t)):''}${work&&isDou()?button('doubao','复制并打开豆包','swap','tiny',!!canStart(t)):''}${work&&!projectNow.quick?button('remove','移除任务','cross','tiny',workers().length<2):''}</div>`}`)
}
function setCard(t){
 const title=$('#subject').value.trim(),instructions=$('#instructions').value.trim()
 if(!title||!instructions){toast('请填写名称和说明');return false}
 const r=Number($('#owner').value),route=$('#using').value
 const deps=t.kind==='work'&&!projectNow.quick?[getCore('plan').id,...$$('[name=req]:checked').map(x=>x.value)]:t.deps
 const changed=title!==t.title||instructions!==t.instructions||r!==t.r||route!==t.route||t.deps.join()!=deps.join()
 if(!changed&&!t.new)return true
 if(t.state==='done'&&t.kind!=='plan')invalidate([t.id],'任务要求或负责人已调整')
 Object.assign(t,{title,instructions,r,route,deps,actual:'',state:'todo',handoff:false})
 if(t.new){delete t.new;projectNow.tasks.splice(-1,0,t);getCore('review').deps.push(t.id);invalidate([getCore('review').id],'加入新任务')}
 activity(t,'已更新任务安排',labels[t.r]);return true
}
function manuscript(){
 const p=projectNow,vs=p.versions,current=vs.at(-1)
 return `<div class="wide"><div class="headrow"><h2>${p.verdict==='pass'?'验收通过':'项目交付'}</h2><div class="rowtools">${button('board','返回看板','back','subtle')}${button('export','导出 Markdown','download','subtle',!vs.length)+(native?button('rich','导出 RTF','download','primary',!vs.length):'')}</div></div>
 ${!current?'<div class="notice">完成执行任务后，这里会保留整套交付和每轮修订。</div>':`<article><select id="versions">${vs.map((v,i)=>option(i,'第 '+(i+1)+' 版 · '+v.time,vs.length-1)).reverse().join('')}</select><p id="copybody">${txt(current.text)}</p><div id="reviewnotes" class="notice">${txt(current.notes||'历史稿件')}</div><div class="rowtools">${button('copydraft','复制内容','copy','subtle')}${getCore('review')?button('reviewagain','复核当前稿','check','subtle',!!inFlight||!!canStart(getCore('review'))||!!awaiting())+button('revise','定向返工','back','subtle',!!inFlight||!!canStart(getCore('review'))):''}</div></article>`}</div>`
}
function launch(){
 const p=projectNow,q=p.input.trim()
 if(!q){$('#brief').focus();flash('先输入这次的需求');return}
 if(inFlight||p.legacy)return
 if(awaiting()){contentTab='hidden';supplement(q);return}
 if(lastMode==='chat'){contentTab='chat';report(q,'我');p.input='';request(null,chatPrompt(q),[],true);return}
 if(p.brief&&!dirty){sheet('根据新要求重新组队',`<p>原项目和交付版本会保留。将原需求和新增要求合并，在一个新项目中重新分配角色。</p>${button('reconfirm','新建并重新分配','check','pill')}`);return}
 dirty=false
 const next=project()
 next.brief=(p.brief?p.brief+'\n补充要求\n':'')+q
 if(p.brief){p.input='';book.projects.unshift(next)}
 else{next.id=p.id;next.route=p.route.slice();book.projects[book.projects.indexOf(p)]=next}
 chooseProject(next);report(q,'我')
 const t=getCore('plan')
 next.title=wordOf(q,22)+(q.length>22?'…':'');next.strategy=lastMode
 mask='all';contentTab='hidden';screen='board'
 if(lastMode==='manual'){assemble(template(next.brief),'local');redraw();return}
 if(lastMode==='quick'){
    next.quick=true;next.team.push('执行专员');next.type='轻量单步'
    next.tasks=[job('work',1,'直接完成需求','仅交付要求的完整成果，不单独规划与复审。')]
    runCard(next.tasks[0]);return
 }
 next.type='组队中';activity(t,'已收到需求')
 if(/^(请|麻烦|我想|我要|我想要|帮我|给我|做|撰写|制作|写|生成|设计|一|个|部|份|篇|支|段|套|款|条|下|[\s，。！？])*(ppt|幻灯片|演示文稿|应用|app|项目|软件|网站|系统|视频|短片|文案|文章|报告|方案)[\s。？！]*$/i.test(q)&&!p.brief){
    question(t,'想做什么主题？给谁用？希望最终交付哪些内容？');redraw();return
 }
 runCard(t,lastMode!=='plan')
}
function handoff(t){
 if(!isDou()||canStart(t)||t.kind!=='work'||inFlight)return
 if(t.state==='done')invalidate([t.id],'转交豆包')
 t.actual='ark';t.handoff=true;t.started=null;t.state='blocked';activity(t,'任务已复制。在豆包粘贴并发送，再把结果贴回此处。')
 copyOut(promptFor(t),'doubao');redraw();receiveFromDoubao(t)
}
function scan(){
 if(!native||inFlight)return
 discovering=true;scanId=uid();sendBoard(readyBoard?'refresh':'discover',{id:scanId,skipLimit:book.clientOff})
 if(readyBoard)redraw(false)
}


function action(cmd){
 const [a,id]=cmd.split(':'),r=+id,p=projectNow,t=selectedTask
 if(['board','graph','draft','links'].includes(a)){closeDialog();screen=a;redraw(false);return}
 if(a==='leave'){$('#archive').hidden=true;$('#studio').hidden=false;clearLive();redraw(false);return}
 if(a==='archive'&&!inFlight){$('#studio').hidden=true;$('#archive').hidden=false;return}
 if(a==='close'){diagnosing='';closeDialog();return}
 if(a==='dark'){document.body.classList.toggle('dark');redraw(false);return}
 if(a==='fold'){contentTab='hidden';redraw(false);return}
 if(a==='logs'||a==='chat'){contentTab=a==='chat'?'chat':'log';if(a==='chat'&&native&&!awaiting())lastMode='chat';redraw(false);return}
 if(a==='filter'){mask=id;redraw(false);return}
 if(a==='copyresult'){copyOut(findCard(id).answer||findCard(id).fragment);return}
 if(a==='copydraft'){copyOut($('#copybody').textContent);return}
 if(a==='export'||a==='rich'){
    const selected=p.versions[+$('#versions').value]
    const end=selected?.notes?'\n\n## '+({pass:'验收通过',revise:'待修订',pending:'待验收',quick:'轻量单步'}[selected.verdict]||'交付说明')+'\n\n'+selected.notes:''
    exportOut($('#copybody').textContent+end,a==='rich'?'rtf':'draft');return
 }
 if(a==='logexport'){exportOut('# '+p.title+'\n\n'+p.brief+'\n\n'+p.records.slice().reverse().map(e=>[e.time,e.role,e.k,e.message,e.detail].filter(Boolean).join(' · ')).join('\n\n'),'log');return}
 if(a==='cancel'){cancelRun();return}
 if(a==='projects'){sheet('本机项目',book.projects.map(x=>`<div class="pair">${button('select:'+x.id,wordOf(x.title,26),x===p?'check':'file','tiny',!!inFlight)}<small>${txt(x.type)}</small></div>`).join('')+button('new','新项目','plus','pill',!!inFlight));return}
 if(a==='briefview'){sheet('项目需求',`<label>项目名称<input id="projecttitle" value="${txt(p.title)}" maxlength="60"></label><label>原始需求<textarea readonly>${txt(p.brief||p.input||'尚未填写')}</textarea></label>${button('nameproject','保存名称','check','pill')}`);return}
 if(a==='nameproject'){p.title=$('#projecttitle').value.trim()||p.title;p.renamed=true;closeDialog();redraw();return}
 if(inFlight){flash('请等待本次执行结束，或先停止执行。');return}
 if(a==='example'){p.input=examples[id];redraw();$('#brief').focus();return}
 if(a==='new'||a==='select'){
    if(a==='new'){if(p.brief||p.input||p.chat.length||p.legacy){book.projects.unshift(project());chooseProject(book.projects[0])}}
    else chooseProject(book.projects.find(x=>x.id===id)||p)
    contentTab='hidden';screen='board';mask='all';lastMode=native?(projectNow.brief?'chat':'auto'):'manual'
    closeDialog();redraw();$('#brief')?.focus();return
 }
 if(a==='continue'){
    const waiting=workers().find(t=>t.handoff&&t.state==='blocked'&&!canStart(t))
    if(waiting){receiveFromDoubao(waiting);return}
    if(awaiting()){contentTab='hidden';redraw(false);$('#brief').focus();return}if(!p.brief){$('#brief').focus();return}advance();return}
 if(a==='mode'){lastMode=id;contentTab='hidden';redraw(false);$('#brief').focus();return}
 if(a==='diagnose'){window.runDiagnostics();return}
 if(a==='applychat'){
    p.input=[p.input,'请根据以下讨论确定最终分工并交付。',...p.chat.slice(-6).map(e=>e.by+'　'+e.s)].filter(Boolean).join('\n').slice(0,30000)
    contentTab='hidden';lastMode='plan';redraw();$('#brief').focus();flash('讨论已填入需求，可修改后发送。');return
 }
 if(a==='receive'){receiveFromDoubao(findCard(id));return}
 if(a==='relayDone'||a==='relayNext'){
    if(!t||t.kind!=='work'||canStart(t)||t.state==='done')return
    const answer=$('#receivedText').value.trim()
    if(!answer||answer.replace(/\s+/g,'')===promptFor(t).replace(/\s+/g,'')||answer.startsWith('你是项目组的'+labels[t.r]+'。本服务只交付')){toast('请粘贴豆包的实际回复，不能直接提交任务书。');return}
    if(a==='relayNext'&&!native)return
    t.started=null;t.actual='ark';applyResult(t,answer,true);activity(t,'已确认豆包回复',answer.length+' 字符')
    closeDialog();redraw()
    if(a==='relayNext'&&!p.quick)advance()
    return
 }
 if(a==='scan'){scan();return}
 if(a==='client'||a==='fallback'||a==='db'){
   const k=({client:'clientOff',db:'dbOff',fallback:'backup'})[a];book[k]=!book[k];redraw();if(a==='client'&&!book.clientOff)scan();return
 }
 if(a==='toggle'){book.off=book.off.includes(id)?book.off.filter(x=>x!==id):[...book.off,id];redraw();return}
 if(a==='budget'){sheet('设置项目预算',`<label>${txt(modelName(id))} · Token 上限<input type="number" id="modelBudget" min="0" value="${book.budgets[id]||''}" placeholder="留空不限制"></label><p>同一规则分别对每个项目累加。下次派单前按已返回的用量检查。</p>${button('cap:'+id,'保存','check','pill')}`);return}
 if(a==='cap'){book.budgets[id]=Math.max(0,Math.floor(+$('#modelBudget').value||0));closeDialog();redraw();return}
 if(a==='routing'){routing();return}
 if(a==='routeok'||a==='addrole'){
   let namesNow=labels.map((v,i)=>$('#member'+i).value.trim()||v)
   if(new Set(namesNow).size!==namesNow.length){toast('请给不同职能使用不同名称');return}
   p.route=labels.map((v,i)=>$('#slot'+i).value);labels=p.team=namesNow
   if(a==='addrole'){labels.push('执行成员 '+labels.length);routing();return}
   for(const x of p.tasks)if(x.state==='blocked'&&!x.route){x.actual='';x.state='todo';x.note='已重新分配'}
   activity(null,'已更新角色分工',labels.join('、'));closeDialog();redraw();return
 }
 if(a==='add'){openCard({...job('work',r,'','',[getCore('plan').id]),new:true});return}
 if(a==='task'){if(awaiting()===findCard(id)){action('continue');return}openCard(findCard(id));return}
 if(a==='start'){runCard(findCard(id));return}
 if(a==='handoff'){handoff(findCard(id));return}
 if(a==='copytask'){copyOut(promptFor(t));return}
 if(a==='doubao'){if(!setCard(t))return;closeDialog();handoff(t);return}
 if(a==='remove'){
    if(workers().length<2)return
    if(workers().some(x=>x.deps.includes(t.id))){toast('其他任务依赖这张卡。请先调整依赖。');return}
    sheet('从项目中移除此任务？',`<p>${txt(t.title)}。已交付的历史版本会保留。</p>${button('removeok','确认移除','cross','pill')}`);return
 }
 if(a==='removeok'&&t?.kind==='work'){
    p.tasks=p.tasks.filter(x=>x!==t);getCore('review').deps=workers().map(x=>x.id);invalidate([getCore('review').id],'已调整范围');closeDialog();redraw();return
 }
 if(['savecard','runcard','accept'].includes(a)){
    const answer=$('#answer')?.value?.trim()
    if(a==='accept'&&(!answer||canStart(t))){toast(canStart(t)||'请填写完整成果。');return}
    if(a==='accept'&&t.kind==='plan'&&!validateTeam(decode(answer))){toast('分工格式无效。请更正 JSON 或重新执行。');return}
    if(!setCard(t))return
    if(a==='accept'){
       if(t.kind==='work'&&t.state==='done')invalidate([t.id],'手动修订')
       t.started=null;t.actual=t.handoff?'ark':'human';applyResult(t,answer,true)
    }
    closeDialog();redraw();if(a==='runcard')runCard(t);return
 }
 if(a==='reviewagain'){
    const review=getCore('review')
    if(!review||canStart(review)||awaiting())return
    if(+$('#versions').value!==p.versions.length-1){flash('请切换到最新版本再复核。');return}
    sheet('复核当前稿',`<p>将最新成果、原需求和每项修改要求交给${txt(labels[0])}，使用客户端额度。若发现缺陷，本次会停在待修订状态。</p>${button('confirmreview','开始复核','check','primary')}`)
    return
 }
 if(a==='confirmreview'){closeDialog();screen='board';mask='all';runCard(getCore('review'),false);return}
 if(a==='revise'){
    sheet('定向返工',`<label>要修订的成果<select id="redoTask">${workers().map(x=>option(x.id,x.title,'')).join('')}</select></label><label>修改要求<textarea id="fix"></textarea></label><p>依赖该成果的任务也将重新排队，其他成果保留。</p>${button('rework','退回并保留版本','back','pill')}`);return
 }
 if(a==='rework'){let fix=$('#fix').value.trim();if(!fix){toast('请填写修改要求');return}invalidate([$('#redoTask').value],fix,true);closeDialog();screen='board';redraw();return}
 if(a==='submit'){if($('#brief')?.value!==undefined)p.input=$('#brief').value;launch();return}
 if(a==='reconfirm'){dirty=true;closeDialog();launch();return}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b&&!b.disabled)action(b.dataset.b)})
document.addEventListener('input',e=>{
 if(e.target.id!=='brief')return
 const q=e.target.value;projectNow.input=q
 if($('#guess')){const t=template(q);$('#guess').textContent=q.trim()?'本地预判　'+t.type+' · '+t.lead+'　具体分工由核心大脑决定。':'选择示例只填入需求，不会调用模型。'}
 clearTimeout(ticking);ticking=setTimeout(saveBoard,350)
})
document.addEventListener('change',e=>{
 if(e.target.id==='purpose'){lastMode=e.target.value;contentTab=lastMode==='chat'?'chat':'hidden';redraw(false)}
 if(e.target.id==='versions'){
  const v=projectNow.versions[+e.target.value];$('#copybody').textContent=v.text;$('#reviewnotes').textContent=v.notes||'历史稿件'
 }
})
document.addEventListener('keydown',e=>{if(e.target.id==='brief'&&(e.metaKey||e.ctrlKey)&&e.key==='Enter'&&!e.isComposing&&!projectNow.legacy){e.preventDefault();launch()}})
let dragging=''
document.addEventListener('dragstart',e=>{const b=e.target.closest('[draggable=true][data-id]');if(!b||inFlight)return;dragging=b.dataset.id;e.dataTransfer.setData('text/plain',dragging)})
document.addEventListener('dragover',e=>{let lane=e.target.closest('[data-lane]');if(lane&&+lane.dataset.lane&&dragging&&!inFlight){e.preventDefault();lane.classList.add('over')}})
document.addEventListener('dragleave',e=>e.target.closest('[data-lane]')?.classList.remove('over'))
document.addEventListener('dragend',()=>{dragging='';$$('.over').forEach(x=>x.classList.remove('over'))})
document.addEventListener('drop',e=>{
 let lane=e.target.closest('[data-lane]'),t=findCard(dragging)
 if(!lane||!t||!+lane.dataset.lane||inFlight||t.kind!=='work'||t.state==='done')return
 e.preventDefault();dragging='';t.r=+lane.dataset.lane;t.route='';t.state='todo';t.actual='';t.handoff=false;activity(t,'已改派给'+labels[t.r]);redraw()
})
setInterval(()=>$$('[data-sec]').forEach(el=>el.textContent=elapsed(Number(el.dataset.sec))),1000)
window.boardEvent=(type,id,data)=>{
 if(type==='diagnosed'){renderCheck(id,data);return}
 if(['config','refresh','limits'].includes(type)){
   if(id!==scanId)return
   if(type==='limits'){availableLimit=data.used<0?null:data.used;if(!inFlight)redraw(false);return}
   if(type==='config'&&!readyBoard){
     stored(data.saved)
     if(data.upgrading&&(projectNow.brief||projectNow.input)){
       book.projects.unshift(project());chooseProject(book.projects[0])
     }
     if(projectNow.brief)lastMode='chat'
   }
   delete data.saved;capabilities=data;readyBoard=true;discovering=false;availableLimit=null;redraw(false);return
 }
 if(type==='saveError'){if(!volatileMode){volatileMode=true;redraw(false);flash('自动保存失败，请导出交付内容。')}return}
 if(type==='exported'||type==='exportError'){flash(type==='exported'?'已保存并校验 '+(data.name||'文件'):'导出失败，请重新选择位置');return}
 outputEvent(type,id,data)
}
if(native){$('#boardbody').innerHTML='<p class="notice">正在识别客户端和本机登录…</p>';scan()}
else{
 try{stored(JSON.parse(localStorage.getItem('hegaoTeams5')||'null'))}catch{volatileMode=true}
 readyBoard=true;lastMode='manual';redraw(false)
}


function receiveFromDoubao(t){
 if(!t||t.kind!=='work'||canStart(t)||inFlight||t.state==='done')return
 selectedTask=t
 const next=workers().find(x=>x!==t&&x.state!=='done')
 sheet('接收豆包回复',`<div class="recvtitle">${logo('ark')}<div><b>${txt(labels[t.r])} · ${txt(t.title)}</b><small>${t.handoff?'已复制任务。在豆包按 ⌘ V 发送，复制回复后回到这里。':'在豆包中完成任务后，仅粘贴它的回复。'}</small></div></div>
 <label>豆包回复<textarea id="receivedText" maxlength="200000" spellcheck="false" placeholder="用 ⌘ V 粘贴回复，确认内容再继续"></textarea></label>
 <p>${projectNow.quick?'仅保存这份交付。':'点「接收并继续」会把这份回复交给'+txt(next?labels[next.r]:labels[0])+'继续处理。'}</p>
 <div class="rowtools">${button('relayDone','仅保存回复','check','subtle')}${!projectNow.quick?button('relayNext','接收并继续','play','primary'):''}</div>`)
 $('#receivedText').focus()
}
window.runDiagnostics=()=>{
 if(!native||!readyBoard||inFlight||$('#sheet').open){flash('请在空闲的工作台运行自检。');return}
 diagnosing=uid()
 sheet('本机自检','<p>正在核对登录、用量、可用型号和项目目录。不会发送生成请求。</p>')
 sendBoard('diagnose',{id:diagnosing,skipLimit:book.clientOff})
}
function renderCheck(id,info){
 if(!diagnosing||id!==diagnosing||!$('#sheet').open)return
 diagnosing='';scanId='';discovering=false
 capabilities=info;availableLimit=info.used>=0?info.used:null
 const route=s=>pool({kind:s==='work'?'work':'plan',r:s==='work'?1:0}).find(m=>group(m)===s)
 const choices=s=>modelList(s).filter(m=>!book.off.includes(m)&&!atCap(m))
 const high=route('core'),low=route('work')
 const ok=isLogin()&&availableLimit!=null&&availableLimit<100
 const checks=[
  ['项目读写',info.storage?'本机临时文件写入、读取成功':'无法读写项目目录',info.storage],
  ['ChatGPT 客户端',!info.codex?'未发现客户端':book.clientOff?'已停用':isLogin()?'登录已确认':'需要使用 ChatGPT 登录',isLogin()],
  ['共享用量',book.clientOff?'已跳过':limitLabel(),ok],
  ['高阶模型',high?modelName(high):choices('core').length?'等待客户端或额度恢复':'检查型号开关与项目预算',!!high],
  ['轻量模型',low?modelName(low):choices('work').length?'等待客户端或额度恢复':'无轻量型号，执行时可手动交接',!!low],
  ['豆包客户端',isDou()?'已检测 · 手动收发':book.dbOff?'已停用':'未发现客户端',!!isDou()]
 ]
 const ready=info.storage&&ok&&high&&low
 redraw(false)
 sheet('本机自检',`<div class="diagtitle"><b>${ready?'自动执行条件已满足':'部分功能需要处理'}</b><p>仅检查连接和配置，实际生成以模型回复为准。</p></div>${checks.map(([k,v,good])=>`<div class="diagitem"><span>${txt(k)}</span>${chip(v,good?'done':'blocked')}</div>`).join('')}<div class="rowtools">${button('links','管理连接','plug','subtle')}${button('close','完成','check','primary')}</div>`)
}

