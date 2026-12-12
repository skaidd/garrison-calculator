'use strict';
for(const [id,cls] of [['compactView','compact'],['nightView','night']]){
 const btn=$(id);
 function set(value){
  document.body.classList.toggle(cls,value);btn.setAttribute('aria-pressed',String(value));
 }
 try{set(localStorage.getItem(id)==='true')}catch{}
 btn.onclick=()=>{set(!document.body.classList.contains(cls));try{localStorage.setItem(id,btn.getAttribute('aria-pressed'))}catch{}};
}
function markers(u){
 const equipment=u.gear.filter(Boolean);
 return '<span class="marks" title="'+esc(equipment.join('、'))+'">'+(effectiveElite(u)?'<b>精</b>':'')+equipment.map(gearIcon).join('')+'</span>'
}
const interaction=(()=>{
 let contributions=[],lastTile=null,located=false;
 // Scrolling to a clicked member can trigger mouseleave without moving the pointer.
 document.addEventListener('pointermove',e=>{
  if(located && (e.movementX||e.movementY))clear();
 },true);
 const line=$('feedback');
 function clear(){
  located=false;lastTile=null;
  boardEl.querySelectorAll('.over,.replace').forEach(t=>t.classList.remove('over','replace'));
  boardEl.querySelectorAll('.gainTag').forEach(t=>t.remove());

  line.hidden=true;line.replaceChildren()
 }
 function show(html){line.innerHTML=html;line.hidden=false}
 function update(events){clear();contributions=events}
 function highlight(pact,owner){
  if(drag||pending)return;
  clear();
  const amounts=new Map();
  for(const e of contributions){
   if(e.pact!==pact||!e.who?.key)continue;
   amounts.set(e.who.key,(amounts.get(e.who.key)||0)+e.times*e.amount);
  }
  boardEl.querySelectorAll('.tile').forEach(t=>{
   const unit=atTile(t),v=amounts.get(unit?.key);
   if(!(v>0)||(owner&&unit.key!==owner))return;
   const tag=document.createElement('span');
   tag.className='gainTag';
   tag.textContent=String(v);
   t.append(tag);
  });
 }
 for(const [root,selector] of [[$('trialList'),'[data-trial]'],[$('results'),'details[data-name]']]){
  function enter(e){
   if(located)return;
   const el=e.target.closest(selector);if(!el)return;
   const member=e.target.closest('[data-owner]');
   highlight(el.dataset.trial||el.dataset.name,Number(member?.dataset.owner));
  }
  root.addEventListener('mouseout',e=>{if(!located&&!drag&&!pending&&!e.relatedTarget?.closest?.(selector))clear()});root.addEventListener('mouseover',enter);root.addEventListener('focusin',enter);
  for(const event of ['mouseleave','focusout'])root.addEventListener(event,()=>{if(!located&&!drag&&!pending)clear()});
 }
 $('results').addEventListener('click',e=>{
  const member=e.target.closest('[data-owner]');if(!member||pending)return;
  const u=board.find(u=>u.key===+member.dataset.owner);if(!u)return;
  selected=u;candidate=null;grid();config();boardEl.scrollIntoView({block:'center'});
  highlight(member.closest('details').dataset.name,u.key);located=true;
 });
 function totals(events){
  const m=new Map();for(const e of events)m.set(e.pact,(m.get(e.pact)||0)+e.times*e.amount);return m;
 }
 function estimate(plan,d){
  const actual=board,oldCommand=command;
  let after;
  try{
   board=plan.units.map(u=>u===plan.unit?{...u,d}:u);
   command=plan.nextCommand||command;
   after=totals(calculate({investmentMode:toolkit.mode(),investmentStart:toolkit.start()}).events)
  }finally{board=actual;command=oldCommand}
  const before=totals(contributions), changes=[];
  for(const n of new Set([...after.keys(),...before.keys()])){
   const a=before.get(n)||0,b=after.get(n)||0;
   if(a!==b)changes.push('<span>'+esc(n)+' '+a+' → '+b+' <b class="'+(b<a?'minus':'')+'">'+(b>a?'+':'')+(b-a)+'</b></span>')
  }
  const label=plan.replaced?'替换 '+named(plan.replaced)+' → ':plan.swap?'换位 · ':'试放 · ';
  show('<span>'+esc(label+named(plan.unit))+' '+(arrows[d]?'朝'+['右','下','左','上'][d]:'朝向待选')+'</span>'+(changes.join('')||'叠层不变'))
 }
 function hover(tile){
  if(lastTile===tile)return;
  clear();lastTile=tile;
  const plan=planMove(drag,tile,true);
  if(!plan){show('人数已满，拖到已有干员上可替换');return}
  tile.classList.add('over');if(plan.replaced)tile.classList.add('replace');
  estimate(plan,plan.unit.d)
 }
 return {clear,update,estimate,hover}
})();
