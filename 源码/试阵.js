'use strict';
// 识别结果也作为可撤回的完整快照。
// 顶部卡片和迷你窗口共用本轮结果
const benefitView=(()=>{
 const tip=document.createElement('div'), list=$('trialList');
 tip.id='benefitTip';tip.hidden=true;tip.setAttribute('role','tooltip');document.body.append(tip);
 const hide=()=>{tip.hidden=true};
 function show(e){
  const btn=e.target.closest('[data-trial]');
  if(!btn||btn.disabled||document.body.classList.contains('miniMode'))return hide();
  const n=btn.dataset.trial, card=[...$('results').children].find(c=>c.dataset.name===n);
  if(!card)return hide();
  const head=document.createElement('b');head.textContent=n+'  '+card.querySelector('strong').textContent;
  tip.replaceChildren(head,card.querySelector('.yieldSplit').cloneNode(true));
  const change=document.createElement('small');change.textContent=btn.getAttribute('aria-label').split(' · ')[1]||'';tip.append(change);
  for(const line of card.querySelectorAll('.member')){
   const row=document.createElement('div'),value=document.createElement('b');
   value.textContent=line.querySelector('.chip').textContent.replace(n,'').trim();
   row.append(line.querySelector('figcaption').textContent,value);tip.append(row);
  }
  tip.hidden=false;
  const r=btn.getBoundingClientRect();
  tip.style.left=Math.max(6,Math.min(r.left,innerWidth-tip.offsetWidth-8))+'px';
  tip.style.top=(r.bottom+tip.offsetHeight+8<innerHeight?r.bottom+6:Math.max(4,r.top-tip.offsetHeight-6))+'px';
 }
 list.addEventListener('mouseover',show);list.addEventListener('focusin',show);
 for(const k of ['mouseleave','focusout','click','scroll'])list.addEventListener(k,hide);
 window.addEventListener('resize',hide);window.addEventListener('scroll',hide);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 return hide;
})();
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
  $('boardCaptureStatus').hidden=true;restoring=true;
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
 $('trialList').onclick=e=>{if(document.body.classList.contains('miniMode'))return;
  const name=e.target.closest('[data-trial]')?.dataset.trial;
  if(!name)return;
  const detail=[...$('results').querySelectorAll('details')].find(d=>d.dataset.name===name);
  if(detail){detail.open=true;detail.scrollIntoView({block:'start'});detail.querySelector('summary').focus({preventScroll:true})}
 };
 $('trialPhase').onclick=()=>{
  const phase=$('trialPhase');phase.value=phase.value==='round'?'battle':'round';results();
 };
 function render(cards){
  benefitView();
  const next=snapshot(),totals=Object.fromEntries(cards.map(c=>[c.n,c.total]));
  const reset=source!==importedAlliances;
  const animateFrom=(!reset&&next!==current)?lastTotals:null;
  if(current===undefined){
   source=importedAlliances;past.length=future.length=0;before=totals;
  }else if(next!==current){
   if(!restoring){past.push(current);if(past.length>50)past.shift();future.length=0}
   before=lastTotals;
  }
  source=importedAlliances;current=next;lastTotals=totals;
  $('miniWindow').disabled=!!pending;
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
  for(const b of list.querySelectorAll('button')){b.setAttribute('aria-label',b.title);b.removeAttribute('title');b.tabIndex=document.body.classList.contains('miniMode')?-1:0}
  if(reset||!entries.length)list.scrollLeft=0;
  uiMotion.totals(animateFrom);
  $('trialTitle').textContent='叠层估算'+(cards.length?' · '+cards.length:'');
 }
 return {render};
})();
