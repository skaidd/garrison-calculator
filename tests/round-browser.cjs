'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox']});
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
 const url=pathToFileURL(path.resolve(__dirname,'../源码/阵容规划器.html')).href;
 await page.goto(url);
 assert.equal(await page.locator('#allBonds').isChecked(),false);
 assert.equal(await page.locator('#phase').count(),0);
 assert.equal(await page.locator('#trialPhase').getAttribute('value'),'round');
 assert.equal(await page.locator('#roundSetup').count(),0);


 async function place(name,x,y,dir){
   await page.fill('#query',name);
   await page.locator('.pick').filter({hasText:name}).first().click();
   await page.locator('.tile[data-x="'+x+'"][data-y="'+y+'"]').click();
   await page.locator('[data-dir="'+dir+'"]').click();
 }
 const card=p=>page.locator('#results details[data-name="'+p+'"]');
 const cardText=p=>card(p).locator('summary').innerText();
 const sumStage=async(p,phase)=>await page.evaluate(([p,phase])=>calculate().events.filter(e=>e.pact===p&&e.stage===phase).reduce((s,e)=>s+e.times*e.amount,0),[p,phase]);
 await place('铃兰',3,2,0); await place('忍冬',4,2,0);
 for(const p of ['叙拉古','迅捷']) {
   assert.equal(await sumStage(p,'operation'),0);
   assert.equal(await sumStage(p,'nextPrep'),6);
   assert.match(await cardText(p),/本轮 \+0 \/ 下轮开场 \+6/);
 }
 console.log('PASS 截图复现：关全开且不开策略，两盟约下轮开场各 +6');
 const invest=await page.evaluate(()=>[['on',99,false],['on',100,false],['off',100,true],['auto',100,true]].map(
   ([investmentMode,investmentStart,assumeActive])=>calculate({investmentMode,investmentStart,assumeActive}).events
     .filter(e=>e.stage==='nextPrep'&&e.pact==='迅捷').reduce((n,e)=>n+e.amount*e.times,0)));
 assert.deepEqual(invest,[12,18,6,18]);
 console.log('PASS 投资人结算的档位和覆盖规则');
 await page.locator('#strategySelected').click();
 await page.locator('[data-strategy="御守之力"]').click();
 await page.check('#used');
 await page.selectOption('#target',{label:'忍冬'});
 for(const p of ['叙拉古','迅捷']) {
   assert.equal(await sumStage(p,'operation'),6);
   assert.equal(await sumStage(p,'nextPrep'),6);
   assert.match(await cardText(p),/本轮 \+6 \/ 下轮开场 \+6/);
 }
 console.log('PASS 御守之力单列，本轮和下轮分别各 +6');
 await page.locator('.tile[data-x="3"][data-y="2"]').click();
 assert.equal(await page.locator('[data-turn]').count(),4);await page.locator('[data-turn="2"]').click();
 assert.equal(await sumStage('迅捷','nextPrep'),0);
 assert.equal(await sumStage('迅捷','operation'),6);
 console.log('PASS 反向只去掉场上铃兰触发，主动策略不受影响');
 await page.click('#trialPhase');
 assert.equal(await card('迅捷').count(),0);
 await page.click('#trialPhase');
 const withPurchase=await page.evaluate(()=>calculate({gains:[{id:catalog.find(o=>o.name==='忍冬').id,elite:true}]}).events
   .filter(e=>e.stage==='operation'&&e.pact==='迅捷').reduce((n,e)=>n+e.amount*e.times,0));
 assert.equal(withPurchase,18);
 assert.equal(await sumStage('迅捷','operation'),6);
 console.log('PASS 仅战斗不混入休整，精锐获得规则能够独立结算');
 const other=await page.evaluate(()=>{
  const get=n=>catalog.find(o=>o.name===n);
  const unit=(n,x,elite=false)=>({...make(get(n).id),x,y:0,elite});
  const owners=n=>catalog.filter(o=>o.alliances.includes(n));
  function sums(options={}){
   const d=calculate({mode:'round',assumeActive:false,bench:[],...options});const s={};for(const e of d.events)s[e.stage+':'+e.pact]=(s[e.stage+':'+e.pact]??0)+e.amount*e.times;
   return {s,levels:Object.fromEntries(d.levels),notes:[...d.notes],events:d.events.map(e=>({who:e.who,stage:e.stage,pact:e.pact,times:e.times,amount:e.amount}))};
  }
  $('strategy').value='';command={};
  board=[];
  const b=owners('投资人').slice(0,3).map(o=>({id:o.id,gear:[]}));
  const gain=[{id:get('忍冬').id}];
  const investment=[
   sums({gains:gain,investmentStart:0}).s['operation:迅捷'],
   sums({bench:b,gains:gain,investmentStart:99}).s['operation:迅捷'],
   sums({bench:b,gains:gain,investmentStart:100}).s['operation:迅捷'],
   sums({bench:b,gains:gain}).notes,
   sums({bench:b,gains:[{id:get('锡人').id},...gain],investmentStart:98}).s['operation:迅捷']
  ];
  const [a,z]=owners('助力').slice(0,2);
  board=[unit(a.name,0),unit(z.name,1)];
  const assist2=sums().events.find(e=>e.who==='盟约 · 助力'&&e.pact==='助力')?.amount;
  board.push(unit(a.name,2,true));
  const assist4=sums().events.find(e=>e.who==='盟约 · 助力'&&e.pact==='助力')?.amount;
  board=[unit(a.name,0),unit(a.name,1,true)];
  const sameAssist=sums().levels['助力'];
  const lone=owners('独行'), support=owners('协防干员');
  board=[unit(lone[0].name,0),unit(support[0].name,1,true),unit(support[1].name,2,true)];
  const one=sums({assumeActive:true,gains:gain,investmentStart:0});
  board.push(unit(lone[1].name,3));
  const two=sums().levels['独行'];
  board=Array.from({length:5},(_,x)=>unit('忍冬',x,true));
  const elite=sums().levels['绝技'];
  board=[unit('铃兰',0,true),unit('忍冬',2)];
  const distant=sums().s['nextPrep:迅捷'];
  return {investment,assist2,assist4,sameAssist,one,two,elite,distant};
 });
 assert.deepEqual(other.investment.slice(0,3),[6,12,18]);
 assert.ok(other.investment[3].some(n=>n.includes('需填起始层数')));
 assert.equal(other.investment[4],18);
 console.log('PASS 投资人整备区激活、99/100 层、未知层数和事件顺序');
 assert.equal(other.assist2,2);assert.equal(other.assist4,4);assert.equal(other.sameAssist,0);
 console.log('PASS 助力 +2/+4 不叠加；普通和精锐同名不能单独激活');
 assert.equal(other.one.levels['独行'],1); assert.equal(other.two,0);assert.equal(other.one.levels['协防干员'],1);
 assert.equal(other.one.levels['绝技'],1);assert.equal(other.elite,2);assert.equal(other.distant,6);
 assert.ok(other.one.events.every(e=>!['协防干员','独行','绝技','调和'].includes(e.pact)));
 console.log('PASS 不计层盟约独立显示状态；同名精锐计绝技；精锐铃兰可触发前方第二格');
 const battleEnd=await page.evaluate(()=>{
   board=['流明','棘刺','艾丽妮'].map((n,x)=>({...make(catalog.find(o=>o.name===n).id),x,y:0}));
   $('strategy').value='';command={};
   const layer=(mode,survivors)=>calculate({mode,bench:[],assumeActive:false,values:{survivors}}).events.filter(e=>e.stage==='battleEnd'&&e.pact==='伊比利亚').reduce((n,e)=>n+e.times*e.amount,0);
   return [layer('battle',2),layer('battleEnd',undefined),layer('battleEnd',2),layer('round',2)];
 });
 assert.deepEqual(battleEnd,[0,0,2,2]);
 console.log('PASS 战后存活效果与仅战斗模式隔离，未知存活数不会被当作全员存活');
 await page.evaluate(()=>{board=[];command={};$('strategy').value='';refresh()});
 await place('截云',3,2,0);
 await page.check('#allBonds');
 await page.evaluate(()=>{$('strategy').value='御守之力'; command={used:true,target:board[0].key};refresh()});
 const centerResult=()=>page.evaluate(()=>calculate({investmentMode:'off'}).events.filter(e=>e.stage==='operation'&&e.pact==='炎').reduce((n,e)=>n+e.amount*e.times,0));
 await page.selectOption('#gainCenter','4');
 assert.equal(await centerResult(),4);
 await page.check('[data-elite]');
 await page.selectOption('#gainCenter','6');
 assert.equal(await centerResult(),12);
 await page.locator('.more-config > summary').click();
 await page.locator('[data-gear-slot="0"] summary').click();
 const hammer=page.locator('[data-gear-choice="维式重锤"]');
 await hammer.locator('img').evaluate(img=>img.decode());
 await hammer.click();
 assert.equal(await page.evaluate(()=>board[0].gear[0]),'维式重锤');
 await page.locator('[data-gear-slot="0"] summary img').evaluate(img=>img.decode());
 await page.locator('[data-gear-slot="0"] summary').click();
 await page.locator('[data-gear-choice=""]').click();
 assert.equal(await page.evaluate(()=>board[0].gear[0]),'');
 console.log('PASS 截云按当前调度中心等级结算，装备图像可加载、选择和卸下');
 assert.equal(await page.locator('#imageImportOptions').count(),0);
 await page.locator('[data-gear-slot="0"] summary').click();
 await page.locator('[data-gear-choice]').first().waitFor();
 assert.equal(await page.locator('[data-gear-choice]').count(),55);
 assert.equal(await page.locator('[data-gear-choice="随身身份牌"],[data-gear-choice="信标"],[data-gear-choice="博士投影"]').count(),0);
 await page.keyboard.press('Escape');
 const capacity=await page.evaluate(()=>{
  board=[];selected=null;candidate=null;refresh();
  const id=catalog[0].id;
  for(let i=0;i<10;i++){place({id},$('board').querySelector('[data-x="'+(i%8)+'"][data-y="'+Math.floor(i/8)+'"]'));finish(0)}
  const snapshot=n=>({field:{units:Array.from({length:n},(_,i)=>({zone:'board',col:i%7,row:Math.floor(i/7),operator:catalog[0].name,status:'sure'}))}});
  const parse=n=>CaptureFieldAdapter.parse(snapshot(n),catalog,{},new Set());
  let rejected=false;
  try{parse(10)}catch(e){rejected=/超过 9/.test(e.message)}
  return [$('count').textContent,board.length,parse(9).units.length,rejected];
 });
 assert.deepEqual(capacity,['9 / 9 人',9,9,true]);
 console.log('PASS 装备栏排除一次性道具，手动与识别都容纳九人');
 assert.deepEqual(errors,[]);
 console.log('PASS Chromium 页面无 JS 错误');
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
