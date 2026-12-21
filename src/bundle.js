
const fs=require('node:fs'),vm=require('node:vm')
let html=fs.readFileSync('index.html','utf8')
html=html.replaceAll("__TEAM_ICON__", "data:image/png;base64,"+fs.readFileSync("icons/Brand.png").toString("base64"))
const images=Object.fromEntries(['ChatGPT','Doubao','Antigravity','Claude'].map(k=>[k,'data:image/png;base64,'+fs.readFileSync('icons/'+k+'.png').toString('base64')]))
html=html.replace('/*ICONS*/','const images='+JSON.stringify(images))
for(const [name,file] of Object.entries({STYLE:'style.css',BOARDSTYLE:'board.css',ENGINE:'engine.js',BOARD:'board.js',ART:'art.js',DATA:'data.js',LIVE:'live.js',APP:'app.js',MOTION:'motion.css'})){
 if(!fs.existsSync(file)&&name==='MOTION')continue
 const data=fs.readFileSync(file,'utf8')
 if(file.endsWith('js'))new vm.Script(data,{filename:file})
 html=html.replace('/*'+name+'*/',()=>data)
}
fs.mkdirSync('Build',{recursive:true})
fs.writeFileSync('Build/Studio.html',html)
new vm.Script(html.split('<script>')[1].split('</script>')[0])

