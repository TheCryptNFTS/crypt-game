const fs=require('node:fs'),path=require('node:path')
const keys=['First minute','Typography and menus','Battlefield','Card handling','Resurrection','Packs and reveals','God powers','Collection and decks','Sound','Rewards','Desire to return']
const hardware=['iPhone','Android phone','iPad or Android tablet','Desktop','Emulator']
const root=process.argv[2],ids=new Set(),data=[]
if(!root)throw Error('Supply a folder containing only field exports')
for(const file of fs.readdirSync(root).filter(v=>v.endsWith('.json'))){
 const x=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'))
 if(x.version!=='Crypt-16-field'||!/^[a-f0-9]{24}$/.test(x.code)||!hardware.includes(x.hardware)||!x.answers||!x.segments||!Number.isSafeInteger(x.errors)||x.errors<0)throw Error('Invalid field report')
 if(ids.has(x.code))throw Error('Use one final report per session')
 ids.add(x.code)
 for(const [k,n] of Object.entries(x.answers))if(!keys[k]||!Number.isInteger(n)||n<1||n>10)throw Error('Invalid rating')
 data.push(x)
}
if(!data.length)throw Error('No field exports')
function group(rows){
 return {sessions:rows.length,withReportedError:rows.filter(x=>x.errors>0).length,stillMeasuring:rows.filter(x=>x.active).length,
 ratings:keys.map((question,i)=>{
  const a=rows.map(x=>x.answers[i]).filter(Boolean).sort((a,b)=>a-b)
  return {question,replies:a.length,skipped:rows.length-a.length,average:a.length?+(a.reduce((a,b)=>a+b)/a.length).toFixed(2):null,nineOrMore:a.filter(v=>v>=9).length}
 }),callbackCadence:['Home','Battle','Result','Pack','Studio','Divine rules','Menu'].map(screen=>{
  const samples=rows.map(x=>x.segments[screen]).filter(x=>x&&x.ms>=1000&&[x.ms,x.frames,x.slow,x.worst].every(n=>Number.isFinite(n)&&n>=0))
  return {screen,sessions:samples.length,lowestPerSecond:samples.length?Math.floor(Math.min(...samples.map(v=>v.frames*1000/v.ms))):null,worstGapMs:samples.length?Math.max(...samples.map(v=>v.worst)):null}
 })}
}
console.log(JSON.stringify({limits:'Self-selected browser exports. Device type is declared. Sessions are not unique people. Errors do not measure crashes. Emulator results are separate.',players:group(data.filter(x=>x.hardware!=='Emulator')),devices:hardware.map(name=>({name,...group(data.filter(x=>x.hardware===name))}))},null,2))
