'use strict';
const roundValues={};
$('allBonds').onchange=()=>results();
const roundLabels={gains:'获得干员数',refreshes:'主动刷新次数',coins:'消耗资金',benchCount:'整备区人数'};
$('roundInputs').onchange=e=>{
 const input=e.target;
 if(!input.name)return;
 roundValues[input.name]=input.value===''?undefined:input.type==='number'?Math.max(0,Math.floor(Number(input.value))):input.value;
 results();
};
function calculate(){
 const round=$('phase').value==='round',events=[],notes=new Set(),fields=new Set();
 const assumeActive=$('allBonds').checked;
 const active=new Set(assumeActive?bonds:[]);
 for(const n of assumeActive?[]:bonds){
 const list=board.filter(u=>memberBonds(u).includes(n)&&(n!=='绝技'||u.elite));
 if(new Set(list.map(u=>u.id)).size>=(GARRISON_ALLIANCES[n].thresholds[0]??1))active.add(n);
 }
 // 同一目标只接收一份普通和一份精锐的同名额外特质。
 function grantedTraits(name){
   const grants=new Map();
   for(const source of board){
     if(named(source)!==name)continue;
     const target=front(source);
     if(!target)continue;
     if(!grants.has(target))grants.set(target,new Map());
     const variants=grants.get(target),elite=effectiveElite(source);
     if(!variants.has(elite))variants.set(elite,source);
   }
   return grants;
 }
 const warfarinGrants=grantedTraits('华法琳');
 const amiyaGrants=grantedTraits('阿米娅');
 function add(who,ns,times,amount,detail,battleActor=null){
 for(const pact of new Set(ns))if(active.has(pact)&&Number.isFinite(times)&&Number.isFinite(amount)&&times>0&&amount>0){
 events.push({pact,who,times,amount,detail,battleActor});
 for(const a of amiyaGrants.get(battleActor)?.values()??[])
 events.push({pact,who:a,times,amount:effectiveElite(a)?2:1,detail:'身前干员每次有效叠层时追加'});
 }}
 function capFor(actor,cap){
 let flat=0,percent=0;
 for(const u of board){const n=named(u),k=effectiveElite(u)?2:1;
 if(n==='Mon3tr'&&u!==actor&&Math.max(Math.abs(u.x-actor.x),Math.abs(u.y-actor.y))<=1)percent+=.3*k;
 if(n==='薇薇安娜'&&u!==actor&&memberBonds(u).some(n=>memberBonds(actor).includes(n)))flat+=7*k;
 if(n==='凛御银灰'&&(u===actor||front(u)===actor)&&memberBonds(actor).some(n=>['谢拉格','灵巧'].includes(n)))percent+=.75*k;
 }if($('strategy').value==='正直教官'&&command.used&&!command.cool&&command.target===actor.key)flat+=command.round||1;return Math.floor(cap*(1+percent)+flat)}
 function input(key,u,defaultValue){
   fields.add(key);
   const value=roundValues[key]??defaultValue;
   if(value===undefined||value==='')notes.add(named(u)+'需要'+(roundLabels[key]||'当前层数最多的盟约'));
   return value;
 }
 const namesFor=ids=>(ids||'').split(',').map(id=>bondNames[id]).filter(Boolean);
 const rulesFor=u=>garrisonRules[named(u)]?.[effectiveElite(u)?'elite':'normal']||[];
 const sale=u=>rulesFor(u).find(rule=>rule[1]==='SERVER_SELF_SELL_PRICE_FIXED')?.[2].price
   ??modeInfo[u.id]?.[effectiveElite(u)?'elite':'normal']?.price??1;
 const side=(u,dir)=>front(u,dir==='back'?-1:1);
 function battleContribution(u,actor,targets,amount,cap,detail){
   const limit=cap===undefined?amount:capFor(actor,cap);
   const remainder=limit%amount;
   add(u,targets,Math.floor(limit/amount),amount,detail,actor);
   if(remainder)add(u,targets,1,remainder,detail,actor);
 }
 function applyRule(u,rule,copiedFrom){
   const [phase,effect,num,meta]=rule;
   const own=memberBonds(u), targets=namesFor(meta.bond||meta.bond_id);
   const detail=copiedFrom?'复制'+named(copiedFrom)+'的休整特质':'休整特质';
   if(phase==='IN_BATTLE'){
     if(effect==='ADD_BOND'&&num.bond_add_count&&(num.max_add_count_per_battle||meta.garrison_event_key==='gar_event_battlestart')){
       if(meta.garrison_event_key==='gar_event_useskill'&&combatData[u.id]?.passive?.[u.skill])return;
       const back=front(u,-1);
       let ns=targets;
       if(meta.bond_type==='bond_self')ns=own;
       if(meta.bond_type==='bond_allinrange')ns=back?memberBonds(back):[];
       if(num.bond_add_as_tmp){
         if(ns.some(n=>active.has(n)))notes.add(named(u)+'产生临时层数，固定增量需按转化结果计算');
       }else battleContribution(u,u,ns,num.bond_add_count,num.max_add_count_per_battle,'战斗特质满触发');
     }else if(effect==='ADD_BOND'&&(meta.switch_bond_id||meta.give_garrison_id&&named(u)==='荒芜拉普兰德'||num.ex_bond_cnt)){
       notes.add(named(u)+'的联动需要额外战况');
     }
     return;
   }
   if(effect==='SERVER_ADD_ACTIVATED_BOND_BY_ALIVE_CHAR'){
     add(u,targets.length?targets:own,board.length,num.count,'战斗结束 · 假设场上干员均存活');
     return;
   }
   if(!round||!['SERVER_PREP_START','SERVER_PREP_FIN','SERVER_BATTLE_FIN','SERVER_REFRESH_SHOP'].includes(phase))return;
   let count=1,amount=num.count??0,ns=targets;
   switch(effect){
     case 'SERVER_ADD_BOND':break;
     case 'SERVER_ADD_BOND_CHESS_ALL':ns=own;break;
     case 'SERVER_ADD_BOND_POSITION': {
       const v=side(u,meta.dir);
       ns=own.concat(v?memberBonds(v):[]);
       break;
     }
     case 'SERVER_ADD_BOND_POSITION_COUNT_SELL_PRICE':{
       for(const v of [u,side(u,meta.dir)].filter(Boolean))add(u,memberBonds(v),1,sale(v)*num.multi,detail+' · '+named(v)+'售价');
       return;
     }
     case 'SERVER_ADD_BOND_BOARD_SELL_PRICE':
       amount=Math.min(num.max,board.reduce((sum,v)=>sum+sale(v),0)*num.multi);
       break;
     case 'SERVER_ADD_BOND_BOARD_EQUIP_CHAR':
       count=board.filter(v=>v.gear.some(Boolean)).length;
       break;
     case 'SERVER_ADD_BOND_METHOD':
       amount=num.multi;
       if(meta.add_method==='same_row')count=board.filter(v=>v.y===u.y).length;
       else if(meta.add_method==='same_bond_diff_lv')count=new Set(board.filter(v=>memberBonds(v).includes('维多利亚')).map(v=>profile(v).tier)).size;
       else if(meta.add_method==='hand_count')count=input('benchCount',u);
       else if(meta.add_method==='round_gain_char'){amount=Math.min(num.max??Infinity,input('gains',u,Number.isFinite(num.max)?Math.ceil(num.max/num.multi):undefined)*num.multi);count=1}
       else return;
       break;
     case 'SERVER_FRONT_SAME_EFFECT_PREP_FIN':{
       const v=front(u);
       if(v&&named(v)!=='塞雷娅')for(const r of rulesFor(v).filter(r=>r[0]==='SERVER_PREP_FIN'))applyRule(u,r,v);
       return;
     }
     case 'SERVER_ADD_BOND_ACTIVATED_MOST_LAYER':
       ns=[input('highest',u)];break;
     case 'SERVER_ADD_BOND_IN_HAND':
       notes.add(named(u)+'需要整备区阵容');return;
     case 'SERVER_ADD_BOND_ROUND_COIN_COST':
       amount=Math.min(num.max,Math.floor(input('coins',u,Math.ceil(num.max/num.layer)*num.count)/num.count)*num.layer);break;
     case 'SERVER_GAIN_BOND_LAYER_BY_REFRESH_CNT':
       amount=input('refreshes',u,num.refresh_cnt)>=num.refresh_cnt?num.layer:0;break;
     case 'SERVER_ADD_REFRESH_CNT_MULTIPLIER_BOND_LAYER':
       amount=Math.min(num.max_layer,input('refreshes',u,Math.ceil(num.max_layer/num.multiplier))*num.multiplier);break;
     case 'SERVER_CONVERT_TEMP_BOND':
     case 'SERVER_CONVERT_TEMP_BOND_BY_BOND_CHAR':
       notes.add(named(u)+'需要乌萨斯临时层数');return;
     case 'SERVER_TRIGGER_ANOTHER':
     case 'SERVER_TRIGGER_FRONT_COUNT':
       notes.add(named(u)+'需要核对被触发干员的获得时效果');return;
     default:return;
   }
   add(u,ns,count,amount,detail);
 }
 for(const u of board){
   if(round&&u.gear.includes('卫戍推荐信'))add(u,memberBonds(u),u.gear.filter(g=>g==='卫戍推荐信').length,1,'装备 · 卫戍推荐信');
   for(const rule of rulesFor(u))applyRule(u,rule);
 }
 for(const [target,variants] of warfarinGrants){
   if(combatData[target.id]?.passive?.[target.skill])continue;
   for(const [elite,source] of variants){
     const amount=elite?2:1;
     battleContribution(source,target,memberBonds(target),amount,7*amount,named(target)+'开启技能（满触发）');
   }
 }
 const strat=$('strategy').value,target=board.find(u=>u.key===command.target);
 if(strat==='重点监护'){
 for(const tier of new Set(board.map(u=>profile(u).tier))){
 const group=board.filter(u=>profile(u).tier===tier);
 const u=group.length===1?group[0]:group.find(u=>u.key===command.random?.[tier]);
 if(u)add('策略 · 华法琳',memberBonds(u),1,1+Number(command.center>=3)+Number(command.center>=5),'重点监护 → '+named(u));
 else notes.add('重点监护：请选择 '+tier+' 阶随机目标');
 }
 }else if(strat==='条文修正'&&round&&command.used){
 if(command.round>=4&&!command.cool&&target)add('策略 · 但书',memberBonds(target),1,9,'条文修正 → '+named(target));
 else notes.add('条文修正需要第 4 回合起、已冷却且已选目标');
 }else if(strat&&!['条文修正','全场聚焦','至纯凝结','正直教官'].includes(strat)){
 const desc=GARRISON_STRATEGIES.find(s=>s.name===strat)?.effect||'';
 if(/层数|叠层|复制体|盟约人数|召唤/.test(desc))notes.add('策略「'+strat+'」的条件效果待核算');
 }
 return {events,notes,active,fields};
}
function results(){
 const {events,notes,active,fields}=calculate(),open=new Set([...$('results').querySelectorAll('details[open]')].map(d=>d.dataset.name));
 const cards=bonds.map(n=>{const rows=events.filter(e=>e.pact===n);return {n,rows,total:rows.reduce((s,e)=>s+e.times*e.amount,0)}}).filter(c=>c.total).sort((a,b)=>b.total-a.total);
 const activation=$('allBonds').checked?'按全部盟约已激活结算':active.size?'已激活：'+[...active].join('、'):'按已确认的阵容判定盟约激活';
 $('summary').textContent=activation+($('phase').value==='round'?' · 有上限的休整事件默认满触发':'');
 $('results').innerHTML=cards.map(({n,rows,total})=>{
 const groups=new Map();
 for(const e of rows){if(!groups.has(e.who))groups.set(e.who,{v:0,detail:[]});const g=groups.get(e.who);g.v+=e.times*e.amount;g.detail.push(e.detail)}
 const name=w=>{
   if(typeof w==='string')return w;
   const n=named(w);
   return (n==='华法琳'||n==='阿米娅')&&board.filter(u=>named(u)===n).length>1
     ?n+'（'+(effectiveElite(w)?'精锐':'普通')+'）'
     :n;
 };
 const terms=[];
 for(let i=0;i<rows.length;i++){
   const e=rows[i],next=rows[i+1];
   if(e.times>1&&next?.times===e.times&&next.detail==='身前干员每次有效叠层时追加'){
     terms.push(e.times+' × ('+e.amount+' + '+next.amount+')');i++;
   }else if(e.times>1&&next?.times===e.times&&e.battleActor===next.battleActor&&e.detail===next.detail&&typeof e.who!=='string'&&typeof next.who!=='string'&&named(e.who)==='华法琳'&&named(next.who)==='华法琳'){
     terms.push(e.times+' × ('+e.amount+' + '+next.amount+')');i++;
   }else terms.push(e.times===1?String(e.amount):e.times+' × '+e.amount);
 }
 const formula=terms.join(' + ');
 return '<details data-name="'+n+'" '+(open.has(n)?'open':'')+'><summary class="card" title="'+esc(GARRISON_ALLIANCES[n].description)+'"><figure>'+orb(n)+'<figcaption>'+n+'</figcaption></figure><div><strong>+'+total+' <small>层</small></strong><p>'+formula+' = '+total+'</p><span class="muted">'+[...groups].map(([w,g])=>esc(name(w))+' +'+g.v).join('　·　')+'</span></div></summary>'+[...groups].map(([w,g])=>'<div class="member"><figure>'+(typeof w==='string'?'':face(profile(w)))+'<figcaption>'+esc(name(w))+'</figcaption></figure><div><span class="chip">'+n+' +'+g.v+'</span><p>'+esc(typeof w==='string'?g.detail.join('；'):trait(w))+'</p></div></div>').join('')+'</details>';
 }).join('')||'<p class="empty">'+(board.length?'当前阵容在此阶段没有已确认的叠层贡献。':'部署干员后，在这里查看本回合的盟约增量和来源。')+'</p>';
 $('roundInputs').innerHTML=[...fields].map(key=>{
   const value=roundValues[key];
   if(key==='highest')return '<label>当前层数最多 <select name="highest">'+opt('','选择盟约')+[...active].map(n=>opt(n,n,n===value)).join('')+'</select></label>';
   return '<label>'+roundLabels[key]+' <input name="'+key+'" type="number" min="0" step="1" value="'+esc(value)+'" placeholder="'+(key==='benchCount'?'待填写':'满触发')+'"></label>';
 }).join('');
 $('notes').textContent=[...notes].join('；');
}
refresh();
