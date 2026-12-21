const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(f,'utf8')
const logic=read('engine.js')
const launchCode=read('board.js').split('function launch(){')[1].split('function handoff')[0]
const test=String.raw`
const high='gpt-6.3-astra',low='gpt-6-luna',other='gpt-5.6-luna',high2='gpt-6.2-astra'
let mask='all',dirty=false
function reset(){
 inFlight=null;autoChain=false;book=standard();chooseProject(book.projects[0]);availableLimit=30
 capabilities={login:'signed',models:[high,high2,low,other],doubao:true};projectNow.brief=examples.dev
}
function put(data){assert.ok(inFlight);outputEvent('result',inFlight.id,data)}
function done(v){put({text:typeof v==='string'?v:JSON.stringify(v),input:7,cached:3,output:3,total:10})}
const dev=template(examples.dev),film=template(examples.film)
const fail={verdict:'revise',notes:'修改核心逻辑',redo:[2]},pass={verdict:'pass',notes:'通过',redo:[]}
assert.equal(dev.lead,'项目架构师');assert.equal(film.lead,'创意总监')
for(const k of Object.keys(examples))assert.ok(validateTeam(template(examples[k])))
for(const mutate of [z=>z.tasks[1].depends=[2],z=>z.tasks[0].depends=[3],z=>z.tasks[0].role=z.lead,z=>z.tasks=[],z=>z.tasks[0].brief='']){
 const z=template(examples.dev);mutate(z);assert.equal(validateTeam(z),false)
}
reset();advance();assert.equal(inFlight.m,high);done(dev)
assert.equal(inFlight.m,low);assert.ok(canStart(workers()[1]))
done('需求分析');assert.ok(inFlight.prompt.includes('需求分析'));done('代码');done('测试')
assert.equal(inFlight.m,high);done(fail)
assert.equal(workers()[0].state,'done');assert.equal(workers()[2].state,'todo')
assert.ok(inFlight.prompt.includes('修改核心逻辑')&&inFlight.prompt.includes('代码'))
done('代码2');done('测试2');done(pass)
assert.equal(inFlight,null);assert.equal(projectNow.verdict,'pass');assert.equal(projectNow.versions.length,2)
assert.equal(totalOf(projectNow.usage),80);assert.equal(modelTotal(low),50)
reset();advance();done(film);put({error:'限流',retry:true})
assert.equal(inFlight.m,other);put({error:'第二次限流',retry:true});assert.equal(inFlight,null)
reset();book.off=[low];advance();done(film);assert.equal(inFlight.m,other)
reset();book.budgets[low]=10;advance();done(dev);done('第一步');assert.equal(inFlight.m,other)
reset();book.backup=false;book.off=[low];advance();done(dev);assert.equal(inFlight,null)
reset();availableLimit=100;advance();assert.equal(inFlight,null);assert.equal(getCore('plan').state,'blocked')
reset();advance();done(dev);put({error:'已达上限',quota:true});assert.equal(inFlight,null);assert.equal(workers()[0].actual,'ark')
reset();advance();put({error:'未知',unknownLimit:true});assert.equal(inFlight,null);assert.equal(availableLimit,null)
reset();projectNow.strategy='mix';advance();done(film);assert.equal(inFlight,null)
for(const t of workers()){
 assert.equal(t.actual,'ark');assert.equal(canStart(t),'');applyResult(t,'手动回传的分镜',true);advance()
}
assert.ok(inFlight.prompt.includes('手动回传的分镜'));done(pass)
reset();advance();done(dev);done('1');done('2');done('3')
for(let i=0;i<2;i++){done(fail);done('重做代码'+i);done('重做测试'+i)}
done(fail);assert.equal(inFlight,null);assert.equal(getCore('review').state,'confirm');assert.equal(projectNow.revision,2)
reset();advance();done('格式错误');assert.equal(inFlight,null);assert.equal(getCore('plan').state,'confirm')
reset();advance();const stale=inFlight.id;cancelRun();outputEvent('result',stale,{text:JSON.stringify(dev)});assert.equal(getCore('plan').state,'blocked')
reset();book.clientOff=true;advance();assert.equal(inFlight,null)
reset();capabilities.login='signIn';advance();assert.equal(inFlight,null)
reset();advance();done({needsInfo:'给谁看？'});assert.ok(awaiting());assert.equal(inFlight,null)
supplement('大学生');assert.ok(inFlight.prompt.includes('大学生'));done(film);done('一');done('二');done('三')
done({needsInfo:'时长？',redo:[2]});assert.ok(awaiting());supplement('20 秒')
assert.equal(inFlight.t.id,workers()[1].id);assert.ok(inFlight.prompt.includes('20 秒'))
reset();projectNow.brief='';projectNow.input='帮我做一个PPT';lastMode='auto';launch()
assert.ok(awaiting());assert.equal(inFlight,null);assert.equal(projectNow.usage.length,0)
projectNow.input='为社区居民介绍图书交换活动';launch();assert.ok(inFlight.prompt.includes('图书交换'))
reset();projectNow.brief='';projectNow.input=examples.film;lastMode='plan';launch();done(film)
assert.equal(inFlight,null);assert.equal(labels[0],'创意总监')
reset();projectNow.brief='';projectNow.input=examples.dev;lastMode='quick';launch();assert.equal(inFlight.m,low);done('小交付');assert.equal(projectNow.verdict,'quick')
reset();projectNow.brief='';projectNow.input=examples.film;lastMode='manual';launch();assert.equal(inFlight,null);assert.equal(projectNow.source,'local')
reset();advance();stored(JSON.parse(JSON.stringify(book)));assert.equal(getCore('plan').state,'blocked')
reset();projectNow.route[0]=high2;advance();done(film);assert.equal(projectNow.route[0],high2)
done('第一版 1');done('第一版 2');done('第一版 3');assert.equal(inFlight.m,high2);done(pass)
invalidate([workers()[2].id],'最后一句用一起读书',true)
const changed=workers()[2]
assert.ok(promptFor(changed).includes('最后一句用一起读书'))
changed.actual='ark';changed.handoff=true;applyResult(changed,'第二版 一起读书',true)
assert.equal(changed.handoff,false);advance()
assert.equal(inFlight.m,high2);assert.ok(inFlight.prompt.includes('最后一句用一起读书'))
assert.ok(inFlight.prompt.includes('第二版 一起读书'));done(pass)
assert.equal(projectNow.versions.length,2);assert.ok(projectNow.versions[0].text.includes('第一版 3'))
let saved=JSON.parse(JSON.stringify(book));delete saved.projects[0].tasks[3].requests;stored(saved)
assert.ok(promptFor(getCore('review')).includes('最后一句用一起读书'))
runCard(getCore('review'));assert.equal(projectNow.verdict,'');done({verdict:'revise',notes:'需分行',redo:[3]})
assert.equal(inFlight,null);assert.equal(workers()[0].state,'done');assert.equal(workers()[2].state,'todo')
assert.ok(promptFor(workers()[2]).includes('最后一句用一起读书')&&promptFor(workers()[2]).includes('需分行'))
console.log('PASS | Model preference, manual relay, targeted edit requirements, legacy recovery, re-review, version retention')
let cases=0
for(let switches=0;switches<16;switches++)for(let backup of [true,false])for(let limit of [15,100])for(let live of [true,false]){
 reset();book.off=capabilities.models.filter((m,i)=>switches&(1<<i));book.backup=backup;availableLimit=limit;book.clientOff=!live
 for(const k of ['plan','work','review']){
   const list=pool({kind:k,r:k==='work'?1:0})
   for(const m of list){
     assert.ok(!book.off.includes(m))
     if(m==='ark')assert.equal(k,'work')
     else{assert.ok(live&&limit<100);assert.equal(group(m),k==='work'?'work':'core')}
   }
   cases++
 }
}
console.log('PASS | '+cases+' route combinations, live event simulation, brief clarification, correction, dependency order, role assignment, failover, budgets, manual relay, recovery and output versions')
`
vm.runInNewContext(logic+'\nfunction launch(){'+launchCode+test,{assert,native:true,console,stamp:()=>'10:00',flash:()=>{},redraw:()=>{},sendBoard:(cmd,arg)=>{if(cmd==='request'){assert.equal(arg.k,'codex');assert.ok(arg.model.endsWith(arg.slot==='core'?'-astra':'-luna'))}}})
const swift=read('Agents.swift')+read('Discovery.swift')
assert.doesNotMatch(swift,/URLSession|https?:\/\/|apiRequest|Authorization:/i)
assert.match(swift,/forced_login_method/);assert.match(swift,/未获取共享额度/);assert.match(swift,/Logged in using ChatGPT/)
assert.match(read('index.html'),/connect-src 'none'/)
console.log('PASS | Client-only routing, no HTTP model endpoint, no direct web requests')


const elements=new Map(),getElement=k=>{
 if(!elements.has(k))elements.set(k,{innerHTML:'',close(){},focus(){}})
 return elements.get(k)
}
const dom={querySelector:getElement,querySelectorAll:()=>[],body:{classList:{contains:()=>false}},addEventListener:()=>{}}
const renderTest=read('art.js')+read('data.js')+logic+'\n'+read('board.js')+String.raw`
const body=()=>document.querySelector('#boardbody').innerHTML
assert.ok(body().includes('输入原始需求')&&body().includes('本地预览'))
action('example:film');action('submit')
assert.ok(body().includes('创意总监')&&body().includes('分镜师'))
action('graph');assert.ok(body().includes('依赖'))
action('links');assert.ok(body().includes('自动接替'))
action('new');native=true;capabilities={login:'signed',models:['gpt-6.3-astra','gpt-6-luna'],doubao:true}
lastMode='auto';projectNow.input='做个视频';launch()
assert.ok(body().includes('补充并继续'));assert.equal(inFlight,null)
projectNow.input=examples.film;launch()
const fixture=template(examples.film);fixture.type='<img src="test">'
outputEvent('result',inFlight.id,{text:JSON.stringify(fixture)})
assert.ok(body().includes('GPT-6 Luna')&&!body().includes('<img src="test">'))
outputEvent('step',inFlight.id,{limit:41,title:'核对成功'})
assert.ok(body().includes('共享已用 41%')&&body().includes('核对成功'))
cancelRun();assert.ok(body().includes('已停止'))
const worker=workers()[0];worker.actual='ark';worker.handoff=true;worker.state='blocked'
document.querySelector('#receivedText').value=promptFor(worker);selectedTask=worker;action('relayNext')
assert.equal(inFlight,null);assert.equal(worker.state,'blocked')
document.querySelector('#receivedText').value='测试分镜';action('relayNext')
assert.equal(worker.state,'done');assert.equal(worker.actual,'ark')
assert.ok(inFlight.prompt.includes('测试分镜'));cancelRun()
console.log('PASS | Local preview, vertical lanes, assignment, connection page, clarification, shared percentage, cancellation and escaping')
`
vm.runInNewContext(renderTest,{assert,native:false,window:{},matchMedia:()=>({matches:true}),location:{search:""},document:dom,images:{},console,localStorage:{getItem:()=>null,setItem:()=>{}},flash:()=>{},setInterval:()=>{}})

