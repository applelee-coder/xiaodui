
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
let input=['data.js','live.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n')
const script=String.raw`
for(let mask=0;mask<32;mask++)for(let rule=0;rule<3;rule++){
 d=fresh();d.policy=rule
 for(let j=0;j<5;j++)if(mask&(1<<j))toggle(j)
 for(let k=0;k<3;k++){
  let stage=d.step,stop=waiting()>=0
  progress();if(stop)assert.equal(stage,d.step)
  assert.equal(d.uses.reduce((n,u)=>n+u[2]+u[3],0),models.map((m,i)=>tally(i).reduce((a,b)=>a+b,0)).reduce((a,b)=>a+b,0))
 }
}
d=fresh();exhaust(1);assert.equal(d.assignment[1],3);toggle(3);assert.equal(waiting(),1);toggle(3);progress();progress();assert.equal(d.step,5)
d=fresh();progress();progress(true);progress();progress(true);progress();assert.equal(d.assignment[1],3);assert.equal(d.step,4);progress();assert.equal(d.step,5)
const addEvt=(n,o,h=false)=>records(n,JSON.stringify(o)+'\n',false,h)
mount(0,true)
addEvt(0,{type:'turn.started'},true);assert.equal(streamInfo(0).busy,false)
addEvt(0,{type:'item.started',item:{type:'web_search'}});assert.equal(streamInfo(0).busy,true)
addEvt(0,{type:'item.completed',item:{type:'reasoning',text:'hidden'}})
addEvt(0,{type:'item.completed',item:{type:'agent_message',text:'visible'}})
addEvt(0,{type:'turn.completed',usage:{input_tokens:1234,cached_input_tokens:1222,output_tokens:57}})
assert.equal(streamInfo(0).total,1291);assert.equal(streamInfo(0).text,'visible');assert.equal(streamInfo(0).state,'已完成')
mount(1,true);records(1,'data: {"type":"response.output_text.delta","delta":"章节');records(1,'已完成"}\n')
addEvt(1,{type:'response.completed',response:{model:'doubao',usage:{total_tokens:62,input_tokens:40,output_tokens:22}}})
assert.equal(streamInfo(1).text,'章节已完成');assert.equal(streamInfo(1).total,62);assert.equal(streamInfo(1).p,null)
mount(2,true);addEvt(2,{candidates:[{content:{parts:[{thought:true,text:'hidden'},{text:'preview'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:100,candidatesTokenCount:6,totalTokenCount:112}})
assert.equal(streamInfo(2).total,112);assert.equal(streamInfo(2).text,'preview')
mount(3,true);addEvt(3,{event_id:'7',type:'delta',text:'B'});addEvt(3,{event_id:'7',type:'delta',text:'B'})
assert.equal(streamInfo(3).text,'B')
addEvt(3,{method:'account/rateLimits/updated',params:{rateLimits:{primary:{usedPercent:44}}}})
assert.equal(streamInfo(3).p,44)
addEvt(3,{type:'error',code:'quota'});assert.equal(streamInfo(3).state,'已中断')
records(3,'{bad json}\n');assert.equal(streams[3].invalid,1)
assert.ok(!JSON.stringify(events).includes('hidden'))
addEvt(3,{type:'start',model:'测试二'});assert.equal(streamInfo(3).p,null);assert.equal(streamInfo(3).total,null)
addEvt(3,{type:'quota',usedPercent:42});addEvt(3,{type:'usage',usage:{total_tokens:625}});addEvt(3,{type:'delta',text:'第一版'})
addEvt(3,{type:'delta',model:'测试三',text:'第二版'});assert.equal(streamInfo(3).p,null);assert.equal(streamInfo(3).total,null);assert.equal(streamInfo(3).text,'第二版')
addEvt(3,{type:'usage',usage:{input_tokens:673,output_tokens:122}});assert.equal(streamInfo(3).total,795)
addEvt(3,{type:'quota',usedPercent:22});addEvt(3,{type:'start',model:'测试三'});assert.equal(streamInfo(3).p,null);assert.equal(streamInfo(3).text,'')
stop(0);assert.ok(events.every(e=>e.r!==0));assert.equal(streamInfo(0).text,'')
console.log('PASS • 96 routing cases, failover, two revisions, four event formats, accounting, history, partial lines, duplicates, sensitive field filtering, switch reset, disconnect')
`
vm.runInNewContext(input+script,{window:{},matchMedia:()=>({matches:true}),location:{search:""},assert,console})

