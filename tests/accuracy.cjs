const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
const p=await b.newPage();await p.goto(require('url').pathToFileURL(process.argv[2]||'源码/阵容规划器.html').href);
const report=await p.evaluate(()=>{
const failures=[], checks=[];
function eq(label,got,want){checks.push(label);if(JSON.stringify(got)!==JSON.stringify(want))failures.push({label,got,want})}
function u(name,x=1,elite=false,y=2){return {...make(catalog.find(o=>o.name===name).id),x,y,elite}}
function run(units,options={}){board=units;return calculate({assumeActive:true,investmentMode:'off',mode:'round',...options})}
function sum(d,pact,stage,who){return d.events.filter(e=>e.pact===pact&&(!stage||e.stage===stage)&&(!who||e.who===who)).reduce((a,e)=>a+e.times*e.amount,0)}
const hand=[u('忍冬'),u('忍冬')];
for(const elite of [false,true]){
 let k=elite?2:1;
 const a=u('淬羽赫默',1,elite),f=u('焰尾',2,elite);
 let d=run([a,f],{bench:hand});
 eq('赫默逐人 '+k,sum(d,'迅捷','prepEnd',a),2*k);
 eq('赫默未激活 '+k,sum(run([a],{bench:hand,assumeActive:false}),'迅捷'),0);
 eq('焰尾人数 '+k,sum(d,'卡西米尔'),4*k);
 eq('手动人数优先 '+k,sum(run([f],{bench:hand,values:{benchCount:0}}),'迅捷'),0);
 const bench=['夏栎','星源','复奏'].map(n=>u(n,1,elite));
 d=run([u('忍冬')],{bench,values:{highest:'精准',refreshes:3}});
 eq('整备区最高盟约 '+k,sum(d,'精准'),3*k);
 eq('整备区首次刷新 '+k,sum(d,'叙拉古','operation'),3*k);
 eq('未刷新 '+k,sum(run([f],{bench,values:{refreshes:0}}),'叙拉古'),0);
 eq('整备区不进战斗 '+k,run([f],{bench,mode:'battle'}).events.length,0);
 for(const n of [0,1,3,4,5,20]){
  let r=run([u('安洁莉娜',1,elite)],{values:{refreshes:n}});
  eq('刷新'+k+'/'+n,[sum(r,'叙拉古'),sum(r,'奇迹')],[2*k*Math.min(n,4),k*Math.min(n,4)]);
  eq('获得'+k+'/'+n,sum(run([u('风絮',1,elite)],{values:{gains:n}}),'炎'),2*k*Math.min(n,8));
 }
 for(const i of [1,2,3,4,5,6]){
  eq('截云'+k+'/'+i,sum(run([],{gains:[u('截云',1,elite)],values:{gainCenter:i}}),'炎'),i*k)
 }
 for(const [m,v,z] of [['off',0,1],['on',0,2],['on',99,2],['on',100,3]]){
  let r=run([],{investmentMode:m,investmentStart:v,gains:[u('逻各斯',1,elite)]});
  eq('逻各斯'+k+m+v,[sum(r,'奥术'),sum(r,'远见')],[10*k*z,5*k*z])
 }
}
for(const coins of [0,2,3,5,6,26,27,30])eq('资金'+coins,sum(run([u('溯光星源')],{values:{coins}}),'奥术'),Math.min(18,Math.floor(coins/3)*2));
const jw=u('涤火杰西卡');jw.gear=['卫戍推荐信','卫戍推荐信'];
eq('装备按人数',sum(run([jw,u('忍冬',2)]),'坚守','prepEnd',jw),2+(memberBonds(jw).includes('坚守')?2:0));
let variants=0,caps=0;
for(const op of catalog)for(const elite of [false,true]){
 let actor=u(op.name,1,elite);let r=run([actor]),bt=run([actor],{mode:'battle'});
 const fmt=events=>events.map(e=>[e.stage,e.pact,e.times,e.amount]);
 if(JSON.stringify(fmt(r.events.filter(e=>e.stage==='battle')))!==JSON.stringify(fmt(bt.events)))failures.push(op.name+' phase');
 for(const e of r.events)if(!Number.isSafeInteger(e.times*e.amount)||e.times*e.amount<=0||nonStacking.has(e.pact)||!bonds.includes(e.pact))failures.push(op.name+' event');
 const cap=trait(actor).match(/至多叠加(\d+)层/g);
 if(cap?.length===1&&bt.events.length&&trait(actor).includes('<战斗中>')){
  const expected=Number(cap[0].match(/\d+/)[0]);
  for(const n of new Set(bt.events.map(e=>e.pact))){eq(op.name+'战斗上限 '+elite+n,sum(bt,n),expected);caps++}
 }
 variants++
}
for(const initial of [91,92,99,100]){
 const r=run([],{investmentMode:'on',investmentStart:initial,gains:[u('锡人'),u('忍冬')]});
 eq('投资人跨档'+initial,[sum(r,'投资人'),sum(r,'迅捷')],[initial>=100?12:8,initial>=92?18:12]);
}
for(const mode of ['round','battle'])for(const pick of ['off','double','triple'])for(let d=0;d<4;d++){
 $('trialPhase').value=mode;$('investPick').value=pick;$('allBonds').checked=true;
 board=[{...u('铃兰',1),d},u('忍冬',2),u('陨星',3)];refresh();
 const totals=()=>Object.fromEntries([...document.querySelectorAll('[data-trial]')].map(el=>[el.dataset.trial,+el.querySelector('strong').textContent]));
 const src={id:u('逻各斯').id},tile=document.querySelector('[data-x="2"][data-y="2"]');
 const old=totals(),state=JSON.stringify(board);
 const plan=planMove(src,tile,true);
 interaction.estimate(plan,plan.unit.d);
 eq('预览无副作用'+mode+pick+d,JSON.stringify(board),state);
 const lines=[...$('feedback').querySelectorAll('span')].slice(1).map(el=>el.textContent).sort();
 place(src,tile,true);
 const after=totals(),expected=[];
 for(const n of new Set([...Object.keys(old),...Object.keys(after)])){
   const a=old[n]||0,b=after[n]||0;if(a!==b)expected.push(n+' '+a+' → '+b+' '+(b>a?'+':'')+(b-a))
 }
 eq('预览与落子'+mode+pick+d,lines,expected.sort())
}
window.confirm=()=>true;
$('trialPhase').value='round';board=[u('焰尾')];importedBench=hand;importedInvestmentStart=99;roundValues.refreshes=3;refresh();
$('clearBoard').click();eq('清空旧局',[board.length,importedBench.length,importedInvestmentStart,Object.keys(roundValues).length],[0,0,null,0]);
$('trialUndo').click();eq('撤销恢复整备区',[board.length,importedBench.length,importedInvestmentStart,roundValues.refreshes],[1,2,99,3]);
$('trialRedo').click();eq('重做清空',importedBench.length,0);
return {variants,caps,checks:checks.length,failures}
});
console.log(JSON.stringify(report));assert.deepEqual(report.failures,[])
}finally{await b.close()}})().catch(e=>{console.error(e.message.slice(0,180));process.exitCode=1})
