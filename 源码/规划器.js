'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opt=(v,t,sel=false)=>'<option value="'+esc(v)+'" '+(sel?'selected':'')+'>'+esc(t)+'</option>';
const catalog=GARRISON_DATA.operators.filter(o=>o.rosterEligible!==false), byId=new Map(catalog.map(o=>[o.id,o]));
const bonds=Object.keys(GARRISON_ALLIANCES), items=GARRISON_EQUIPMENT.byName;
const {maxBoardUnits}=CaptureFieldAdapter;
const equipChoices=['',...[...items.values()].filter(item=>![item.effect,item.upgraded].some(effect=>/装备时[^，。；]*销毁/.test(effect))).map(item=>item.name)];
const rows=Array(5).fill('........'), dirs=[[1,0],[0,1],[-1,0],[0,-1]],arrows=['→','↓','←','↑'];
const face=o=>o.avatar?'<img alt="" draggable="false" src="'+esc(o.avatar)+'">':'<b>'+esc(o.name)+'</b>';
const orb=n=>'<span class="orb"><img alt="" src="卫戍协议_盟约_'+esc(n)+'.png"></span>';
let board=[],serial=0,selected=null,candidate=null,pending=null,drag=null,tier='',chosen=new Set(),command={};
const onBoard=u=>board.includes(u);
function make(id,key=++serial){return {key,id,x:0,y:0,d:0,elite:false,skill:modeInfo[id]?.normal?.skill??0,gear:Array(id==='special_ironhide'?4:2).fill('')}}
function profile(u){return byId.get(u.id)}
function named(u){return profile(u).name}
function memberBonds(u){return [...new Set([...profile(u).alliances,...(u.gear.includes('变形同构体')?u.gear.map(g=>items.get(g)?.grantAlliance).filter(Boolean):[])])]}
function effectiveElite(u){return u.elite||(command.used&&command.target===u.key&&['全场聚焦','至纯凝结'].includes($('strategy').value))}
function trait(u){
 const o=profile(u);
 const text=(effectiveElite(u)?o.elite?.text:null)||o.ordinary.text;
 if(o.name==='阿米娅'||o.name==='华法琳')return text+' 同一目标的普通与精锐特质各生效一份。';
 return text;
}
function pools(){
 const query=$('query').value.normalize('NFKC').trim().toLowerCase();
 const pinyinQuery=query.replace(/[\s'’]+/g,'');
 const matches=catalog.filter(operator=>{
   if(!toolkit.accepts(operator))return false;
   if(tier&&String(operator.tier)!==tier)return false;
   if(chosen.size&&!operator.alliances.some(bond=>chosen.has(bond)))return false;
   return operator.name.toLowerCase().includes(query)||
     Boolean(pinyinQuery&&operator.pinyin?.includes(pinyinQuery));
 });
 $('found').textContent=matches.length+' 名';
 $('tiers').innerHTML=['',...GARRISON_DATA.tiers.map(String)].map(t=>'<button data-tier="'+t+'" aria-pressed="'+(tier===t)+'">'+(t==='special'?'特殊':t?t+' 阶':'全部等阶')+'</button>').join('');
 $('filter').innerHTML=bonds.map(n=>'<button class="badge" aria-pressed="'+chosen.has(n)+'" data-bond="'+n+'">'+orb(n)+'<small>'+n+'</small></button>').join('');
 $('toggle').textContent='盟约筛选'+(chosen.size?' · '+chosen.size:'')+($('filter').hidden?' ▾':' ▴');
 $('pool').innerHTML=GARRISON_DATA.tiers.map(t=>{
 const group=matches.filter(o=>o.tier===t);
 return group.length?'<h3 class="tier">'+(t==='special'?'特殊':t+' 阶')+'</h3><div class="grid">'+group.map(o=>'<button draggable="true" class="pick" data-id="'+o.id+'" aria-pressed="'+(candidate?.id===o.id)+'" title="'+esc(o.name+' · '+o.alliances.join(' / ')+'\n普通：'+o.ordinary.text+'\n精锐：'+(o.elite?.text||o.ordinary.text))+'">'+face(o)+'<small>'+esc(o.name)+'</small></button>').join('')+'</div>':'';
 }).join('')||'<div class="empty">没有匹配的干员。 <button data-clear>清空筛选</button></div>';
 toolkit.decorate();
}
function legal(x,y){return rows[y]?.[x]==='.'}
function range(u,d){
 const info=combatData[u.id],phase=modeInfo[u.id]?.[effectiveElite(u)?'elite':'normal']?.phase??1;
 return (info?.ranges[phase]||info?.ranges.at(-1)||[]).map(([x,y])=>{const [a,b]=dirs[d];return [u.x+x*a+y*b,u.y+x*b-y*a]});
}
function grid(){
 interaction.clear();
 if(pending){$("trialUndo").disabled=$("trialRedo").disabled=true}
 const units=pending?.units||board;
 const focus=pending?.unit||selected,dir=pending?pending.preview:focus?.d;
 const squares=new Set(focus&&dir!=null?range(focus,dir).map(p=>p.join(',')):[]);
 $('board').style.gridTemplateColumns='16px repeat('+rows[0].length+',minmax(0,1fr))';
 let html='<span></span>'+Array.from(rows[0],(_,x)=>'<span class="axis">'+String.fromCharCode(65+x)+'</span>').join('');
 rows.forEach((row,y)=>{html+='<span class="axis">'+(y+1)+'</span>';Array.from(row).forEach((t,x)=>{
 const u=units.find(a=>a.x===x&&a.y===y),aim=pending&&u===focus;
 const needsDirection=u&&u.d===null&&!aim;
 const directionHint=u?.facing==='left-or-down'?'选择朝左或朝下':'选择朝向';
 const direction=aim?arrows[pending.preview]:arrows[u?.d];
 const label=u?named(u)+(needsDirection?' · '+directionHint:''):t==='#'?'障碍':'空格';
 html+='<button class="tile '+(t==='#'?'block ':'')+(squares.has(x+','+y)?'range ':'')+(u&&u===focus?'current ':'')+(aim?'aim ':'')+'" data-x="'+x+'" data-y="'+y+'" '+(t==='#'?'disabled':'')+' draggable="'+Boolean(u&&!pending)+'" aria-label="'+String.fromCharCode(65+x)+(y+1)+' '+esc(label)+'">'+(u?face(profile(u))+markers(u)+'<em'+(needsDirection?' data-choose-direction title="'+directionHint+'"':'')+'>'+(direction||(u.facing==='left-or-down'?'←↓':'✥'))+'</em>':(t==='H'?'高台':''))+'</button>';
 })});$('board').innerHTML=html;
 $('count').textContent=board.length+' / '+maxBoardUnits+' 人';
 $('boardMapLabel').hidden=!importedMapName;
 $('boardMapLabel').textContent=importedMapName;
 $('clearBoard').disabled=!board.length||Boolean(pending);
}
function gearIcon(name){
 if(!name)return '';
 const src=globalThis.embeddedEquipmentIcons?.[name]??'assets/equipment/'+encodeURIComponent(name)+'.webp';
 return '<img alt="" src="'+esc(src)+'">';
}
function gearPicker(name,slot){
 return '<details class="gear-picker" data-gear-slot="'+slot+'"><summary aria-label="装备 '+(slot+1)+'：'+esc(name||'无')+'"><span>装备 '+(slot+1)+'</span>'+gearIcon(name)+'<b>'+esc(name||'无')+'</b></summary><div class="gear-choices"></div></details>';
}
$('config').addEventListener('toggle',e=>{
 const picker=e.target;
 if(!picker.matches('.gear-picker[open]'))return;
 const list=picker.querySelector('.gear-choices');
 if(list.childElementCount){list.querySelector('input').focus({preventScroll:true});return}
 const equipped=selected.gear[+picker.dataset.gearSlot];
 list.innerHTML=equipChoices.map(name=>'<button type="button" data-gear-choice="'+esc(name)+'" aria-pressed="'+(name===equipped)+'" title="'+esc(items.get(name)?.effect||'卸下装备')+'">'+gearIcon(name)+'<span>'+esc(name||'无')+'</span></button>').join('');
 toolkit.gear(list);
},true);
document.addEventListener('click',e=>{
 for(const picker of $('config').querySelectorAll('.gear-picker[open]'))if(!picker.contains(e.target))picker.open=false;
});
$('config').addEventListener('keydown',e=>{
 const picker=e.target.closest('.gear-picker[open]');
 if(picker&&e.key==='Escape'){e.preventDefault();picker.open=false;picker.querySelector('summary').focus()}
});
function config(){
 const u=pending?.unit||selected;
 $('hint').textContent=pending?'向外拖选朝向，松手确认':candidate?'请选择部署地块':board.some(unit=>unit.d===null)?'点头像右下角选择待确认的朝向':'库内拖入可替换 · 场上互拖换位';
 const locks=['library','strategyPicker','command'];for(const id of locks)$(id).inert=!!pending;
 if(!u){$('config').innerHTML='<small>从干员库拖入干员试算收益，移到顶部盟约查看贡献。</small>';return}
 const head=face(profile(u))+'<strong>'+esc(named(u))+'</strong>';
 const direction=(u.facing==='left-or-down'?[2,1]:[0,1,2,3]).map(i=>'<button data-dir="'+i+'" aria-label="朝'+['右','下','左','上'][i]+'">'+arrows[i]+'</button>').join('');
 if(pending){$('config').innerHTML='<div class="configline">'+head+direction+'<button data-cancel>取消</button></div>';return}
 const skills=combatData[u.id]?.skills||[];
 $('config').innerHTML='<div class="configline">'+head+'<label>技能 <select data-skill>'+skills.map((n,i)=>opt(i,n,i===u.skill)).join('')+'</select></label><label><input type="checkbox" data-elite '+(u.elite?'checked':'')+'>精锐</label>'+u.gear.map(gearPicker).join('')+'<button data-rotate>调整朝向</button><button data-remove>撤下</button><p class="operator-trait"><b>卫戍特质</b> '+esc(trait(u))+'</p></div>';
}
function planMove(src,tile,preview=false){
 if(!src||pending||!tile)return;
 const x=+tile.dataset.x,y=+tile.dataset.y;
 if(!legal(x,y))return;
 const occupant=atTile(tile),existing=onBoard(src);
 if(!existing&&!occupant&&board.length>=maxBoardUnits)return;
 const replaced=!existing&&occupant,swap=existing&&occupant&&occupant!==src;
 const unit={...(existing?src:make(src.id,preview?serial+1:undefined)),x,y};
 if(x!==src.x||y!==src.y)unit.facing=null;
 if(replaced)unit.d=occupant.d;
 const units=board.filter(u=>u!==src&&u!==replaced).map(u=>u===occupant?{...u,x:src.x,y:src.y,facing:null}:u).concat(unit);
 const nextCommand=structuredClone(command);
 if(replaced){
  if(nextCommand.target===occupant.key){nextCommand.target=null;nextCommand.used=false}
  for(const k in nextCommand.random)if(nextCommand.random[k]===occupant.key)delete nextCommand.random[k];
 }
 return {units,unit,replaced,swap,nextCommand};
}
function place(src,tile,drop=false){
 if(!src||pending||!tile)return;
 if(!onBoard(src)&&atTile(tile)&&!drop){$('hint').textContent='请拖到已有干员上进行替换';return}
 const plan=planMove(src,tile);
 if(!plan){$('hint').textContent='部署人数已满';return}
 pending={...plan,preview:null,pointer:null};
 if(plan.replaced&&Number.isInteger(plan.unit.d)){finish(plan.unit.d);return}
 grid();config();interaction.estimate(plan,plan.unit.d);$('board').querySelector('.aim')?.focus({preventScroll:true});
}
function finish(d){
 if(!pending)return;
 if(d!==null&&!validAim(d))return;
 if(Number.isInteger(d)){pending.unit.d=d;pending.unit.facing=null;board=pending.units;command=pending.nextCommand;selected=pending.unit;candidate=null}
 pending=null;drag=null;refresh();
}
function front(u,sign=1){const offset=dirs[u.d];if(!offset)return;const [dx,dy]=offset;return board.find(v=>v.x===u.x+sign*dx&&v.y===u.y+sign*dy)}
function clearFilters(){$('starsOnly').checked=$('fieldOnly').checked=false;tier='';chosen.clear();$('query').value='';pools()}
$('tiers').onclick=e=>{const b=e.target.closest('[data-tier]');if(b){tier=b.dataset.tier;pools()}};
$('query').oninput=pools;$('clear').onclick=clearFilters;
$('toggle').onclick=()=>{$('filter').hidden=!$('filter').hidden;$('toggle').setAttribute('aria-expanded',String(!$('filter').hidden));pools()};
$('filter').onclick=e=>{const b=e.target.closest('[data-bond]');if(b){const n=b.dataset.bond;chosen.has(n)?chosen.delete(n):chosen.add(n);pools()}};
$('pool').onclick=e=>{if(e.target.closest('[data-clear]'))return clearFilters();const b=e.target.closest('[data-id]');if(b){candidate={id:b.dataset.id};pools();config()}};
const boardEl=$('board'),atTile=t=>board.find(u=>u.x===+t.dataset.x&&u.y===+t.dataset.y);
boardEl.onclick=e=>{const t=e.target.closest('.tile');if(!t||pending||t.disabled)return;
 const u=atTile(t);
 if(u?.d===null&&(e.target.closest('[data-choose-direction]')||e.detail===0)){place(u,t);return}
 if(candidate){place(candidate,t);return}
 if(u){selected=u;grid();config()}else if(selected)place(selected,t)};
document.addEventListener('dragstart',e=>{const t=e.target.closest('.pick,.tile');if(!t||pending)return;drag=t.dataset.id?{id:t.dataset.id}:atTile(t);if(drag){e.dataTransfer.setData('text/plain',drag.id);e.dataTransfer.effectAllowed='move'}});
boardEl.ondragover=e=>{
 const t=e.target.closest('.tile');
 if(!drag||!t||!legal(+t.dataset.x,+t.dataset.y)){interaction.clear();return}
 e.preventDefault();interaction.hover(t)
};
boardEl.ondragleave=e=>{if(!boardEl.contains(e.relatedTarget))interaction.clear()};
boardEl.ondrop=e=>{e.preventDefault();interaction.clear();place(drag,e.target.closest('.tile'),true);drag=null};
document.addEventListener('dragend',()=>{drag=null;if(!pending)interaction.clear()});
boardEl.onpointerdown=e=>{if(!pending||!e.target.closest('.aim')||e.button!==0||pending.pointer!==null)return;pending.pointer=e.pointerId;pending.start=[e.clientX,e.clientY];boardEl.setPointerCapture(e.pointerId);e.preventDefault()};
function validAim(d){return dirs[d]&&(pending.unit.facing!=='left-or-down'||d===2||d===1)}
function preview(e){if(!pending||pending.pointer!==e.pointerId)return;const x=e.clientX-pending.start[0],y=e.clientY-pending.start[1];const aim=Math.abs(x)>Math.abs(y)?(x>0?0:2):(y>0?1:3);const d=Math.hypot(x,y)<12||!validAim(aim)?null:aim;if(d!==pending.preview){pending.preview=d;grid();interaction.estimate(pending,d??pending.unit.d)}}
boardEl.onpointermove=preview;boardEl.onpointerup=e=>{if(!pending||pending.pointer!==e.pointerId)return;preview(e);pending.pointer=null;if(pending.preview!==null)finish(pending.preview)};
boardEl.onpointercancel=e=>{if(pending?.pointer===e.pointerId)finish(null)};
document.addEventListener('keydown',e=>{if(!pending)return;if(e.key==='Escape'){e.preventDefault();finish(null)}const i=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(e.key);if(i>=0){e.preventDefault();finish(i)}});
$('config').onmouseover=e=>{const btn=e.target.closest('[data-dir]');if(pending&&btn)interaction.estimate(pending,+btn.dataset.dir)};
$('config').onmouseleave=()=>{if(pending)interaction.estimate(pending,pending.unit.d)};
$('config').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-gear-choice')){
  const slot=b.closest('[data-gear-slot]').dataset.gearSlot;
  selected.gear[+slot]=b.dataset.gearChoice;
  refresh();
  $('config').querySelector('[data-gear-slot="'+slot+'"] summary').focus({preventScroll:true});
  return;
 }
 if(b.hasAttribute('data-dir'))finish(+b.dataset.dir);if(b.hasAttribute('data-cancel'))finish(null);
 if(b.hasAttribute('data-remove')){board=board.filter(u=>u!==selected);selected=null;refresh()}
 if(b.hasAttribute('data-rotate'))place(selected,boardEl.querySelector('.current'))};
$('config').onchange=e=>{if(!selected||pending)return;const d=e.target.dataset;if('skill'in d)selected.skill=+e.target.value;if('elite'in d)selected.elite=e.target.checked;refresh()};
$('strategy').innerHTML=opt('','无策略')+GARRISON_STRATEGIES.map(s=>opt(s.name,s.characterName+' · '+s.name)).join('');
const strategiesByName=new Map(GARRISON_STRATEGIES.map(s=>[s.name,s]));
function strategyPortrait(s){
 return s?'<img alt="" src="'+esc(s.avatar)+'">':'<span class="strategy-empty" aria-hidden="true">—</span>';
}
function showStrategyOptions(){
 const selectedName=$('strategy').value;
 const query=$('strategyQuery').value.trim().toLowerCase();
 const matches=GARRISON_STRATEGIES.filter(s=>(s.characterName+' '+s.name).toLowerCase().includes(query));
 const card=s=>'<button type="button" data-strategy="'+esc(s?.name||'')+'" aria-pressed="'+(selectedName===(s?.name||''))+'" title="'+esc(s?.name||'无策略')+'">'+strategyPortrait(s)+'<small>'+esc(s?.characterName||'无策略')+'</small></button>';
 $('strategyOptions').innerHTML=(query?'':card(null))+matches.map(card).join('')||'<p class="empty">没有匹配的策略</p>';
}
$('strategyQuery').oninput=showStrategyOptions;
$('strategyOptions').onclick=e=>{
 const option=e.target.closest('[data-strategy]');
 if(!option)return;
 const name=option.dataset.strategy;
 if(name!==$('strategy').value){
   $('strategy').value=name;
   $('strategy').dispatchEvent(new Event('change'));
 }
 $('strategyPicker').open=false;
 $('strategySelected').focus({preventScroll:true});
};
$('strategy').onchange=()=>{command={used:false,round:1,target:null,tile:''};refresh()};
function strategyUI(){
 const s=strategiesByName.get($('strategy').value);
 $('strategySelected').innerHTML=strategyPortrait(s)+'<span><b>'+esc(s?.characterName||'选择策略')+'</b>'+(s?'<small>'+esc(s.name)+' · 初始生命值 '+s.initialLife+'</small>':'')+'</span>';
 showStrategyOptions();
 if(!s){$('command').innerHTML='';return}
 if(s.name==='重点监护'){
 const tiers=[...new Set(board.map(u=>profile(u).tier))];
 $('command').innerHTML='<p>'+esc(s.effect)+'</p><div class="controls">'+tiers.map(t=>'<label>'+t+'阶目标<select data-random="'+t+'">'+opt('','选择目标')+board.filter(u=>profile(u).tier===t).map(u=>opt(u.key,named(u),command.random?.[t]===u.key)).join('')+'</select></label>').join('')+'</div>';return
 }
 const active=s.active,tile=s.targetType==='MAP_TILE',unit=s.targetType==='COMMON_CHESS';
 $('command').innerHTML='<p>'+esc(s.effect)+'</p><div class="controls">'+(active?'<label><input id="used" type="checkbox" '+(command.used?'checked':'')+'>本回合已使用</label>':'')+(['条文修正','正直教官'].includes(s.name)?'<label>回合 <input id="roundNo" type="number" min="1" value="'+(command.round||1)+'"></label><label><input id="cool" type="checkbox" '+(command.cool?'checked':'')+'>冷却中</label>':'')+(active&&command.used&&(tile||unit)?'<select aria-label="指令目标" id="target">'+opt('','选择目标')+(tile?Array.from(boardEl.querySelectorAll('.tile:not(:disabled)'),t=>{const n=String.fromCharCode(65+(+t.dataset.x))+(+t.dataset.y+1);return opt(n,n,command.tile===n)}):board.map(u=>opt(u.key,named(u),command.target===u.key))).join('')+'</select>':'')+'</div>';
}
$('command').onchange=e=>{const t=e.target;if(t.dataset.random){command.random??={};command.random[t.dataset.random]=+t.value}if(t.id==='used')command.used=t.checked;if(t.id==='cool')command.cool=t.checked;if(t.id==='roundNo')command.round=Math.max(1,+t.value);if(t.id==='target'){command.target=+t.value;command.tile=t.value}refresh()};
function refresh(){grid();config();pools();strategyUI();results()}
$('clearBoard').onclick=()=>{
 if(!board.length||pending||!window.confirm('清空场上 '+board.length+' 名干员？'))return;
 board=[];
 importedAlliances.clear();
 importedMapName='';
 selected=null;
 candidate=null;
 drag=null;
 if(command.target){
   command.target=null;
   command.used=false;
 }
 delete command.random;
 refresh();
};
