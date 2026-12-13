'use strict';
// 只消费结算器输出。导入新阵容时用新的盟约映射识别历史边界。
const trial = (() => {
 const past=[], future=[];
 let current, lastTotals={}, before={}, restoring=false, source;
 function snapshot(){
  return JSON.stringify({invest: $("investPick").value,board,command,roundValues,strategy:$('strategy').value,
   phase:$('trialPhase').value,all:$('allBonds').checked,center:$('gainCenter').value,
   bench:importedBench,start:importedInvestmentStart,map:importedMapName,mapId:currentMapId,mirrored:mapMirrored,alliances:[...importedAlliances]});
 }
 function move(from,to){
  if(!from.length || pending || drag || capturePending)return;
  to.push(current);
  const state=JSON.parse(from.pop()),key=selected?.key;
  $("investPick").value=state.invest;board=state.board;command=state.command;candidate=null;
  selected=board.find(u=>u.key===key)||null;
  $('strategy').value=state.strategy;$('trialPhase').value=state.phase;
  $('allBonds').checked=state.all;$('gainCenter').value=state.center;
  Object.keys(roundValues).forEach(k=>delete roundValues[k]);
  Object.assign(roundValues,state.roundValues);
  importedBench=state.bench;importedInvestmentStart=state.start;importedMapName=state.map;
  currentMapId=state.mapId||'free';mapMirrored=Boolean(state.mirrored);rows=BattlefieldMaps.buildRows(currentMapId,mapMirrored);syncMapUI();
  importedAlliances.clear();for(const [k,v] of state.alliances)importedAlliances.set(k,v);
  restoring=true;
  try{refresh()}finally{restoring=false}
 }
 $('trialUndo').onclick=()=>move(past,future);
 $('boardUndo').onclick=()=>move(past,future);
 $('trialRedo').onclick=()=>move(future,past);
 $('trialList').addEventListener('wheel',e=>{const l=$('trialList');if(l.scrollWidth>l.clientWidth&&e.deltaY&&!e.shiftKey){e.preventDefault();l.scrollLeft+=e.deltaY}},{passive:false});
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
  const key=e.key.toLowerCase();
  if(key!=='z'&&key!=='y')return;
  e.preventDefault();
  if(key==='y'||e.shiftKey)move(future,past);else move(past,future);
 });
 $('trialList').onclick=e=>{
  const name=e.target.closest('[data-trial]')?.dataset.trial;
  if(!name)return;
  const detail=[...$('results').querySelectorAll('details')].find(d=>d.dataset.name===name);
  if(detail){detail.open=true;detail.scrollIntoView({block:'start'});detail.querySelector('summary').focus({preventScroll:true})}
 };
 $('trialPhase').onclick=()=>{
  const phase=$('trialPhase');phase.value=phase.value==='round'?'battle':'round';results();
 };
 function render(cards){
  const next=snapshot(),totals=Object.fromEntries(cards.map(c=>[c.n,c.total]));
  const reset=source!==importedAlliances;
  const animateFrom=(!reset&&next!==current)?lastTotals:null;
  if(reset){
   source=importedAlliances;past.length=future.length=0;before=totals;
  }else if(next!==current){
   if(!restoring){past.push(current);if(past.length>50)past.shift();future.length=0}
   before=lastTotals;
  }
  current=next;lastTotals=totals;
  $('trialUndo').disabled=!past.length||!!pending;
  $('boardUndo').disabled=$('trialUndo').disabled;
  $('trialRedo').disabled=!future.length||!!pending;
  const round=$('trialPhase').value==='round';
  $('trialPhase').textContent=round?'全回合 ⇄':'仅战斗 ⇄';
  $('trialMode').textContent=($('allBonds').checked?'沙盘全开':({off:'投资人关',double:'投资人 ×2',triple:'投资人 ×3'})[$('investPick').value])+' · '+$('gainCenter').value+' 级';
  $('trialMode').classList.toggle('sandbox',$('allBonds').checked);
  const entries=cards.concat(Object.keys(before).filter(n=>!(n in totals)).map(n=>({n,total:0,rows:[]})));
  const list=$('trialList');
  list.innerHTML=entries.map(({n,total,rows})=>{
   const delta=total-(before[n]||0);
   const later=rows.filter(e=>e.stage==='nextPrep').reduce((s,e)=>s+e.times*e.amount,0);
   const change=delta?'<em class="'+(delta>0?'up':'down')+'">'+(delta>0?'+':'')+delta+'</em>':'';
   const info=round?'本轮 '+(total-later)+' · 下轮开场 '+later:'战斗中 '+total;
   return '<button data-trial="'+esc(n)+'" '+(total?'':'disabled')+' title="'+esc(n)+' · 上次 '+(before[n]||0)+' → 当前 '+total+(total?' · 查看来源':'')+'">'+orb(n)+'<span><b>'+esc(n)+'</b> '+(delta?'<small class="previous">'+(before[n]||0)+' →</small>':'')+'<strong>'+total+'</strong> '+change+'<small>'+info+'</small></span></button>'
  }).join('')||'<span class="trialEmpty">'+(board.length?'当前条件下没有已确认的叠层':'部署干员后，在这里对比每次调整的收益')+'</span>';
  if(reset||!entries.length)list.scrollLeft=0;
  uiMotion.totals(animateFrom);
  $('trialTitle').textContent='叠层估算'+(cards.length?' · '+cards.length:'');
 }
 return {render};
})();
