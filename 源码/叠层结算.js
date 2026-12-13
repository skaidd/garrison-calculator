'use strict';
const roundValues={};
let importedBench=[];
let importedInvestmentStart=null;
let importedAlliances=new Map();
let importedMapName='';
const nonStacking=new Set(['调和','协防干员','独行','绝技']);
const stageLabel={operation:'本轮操作',prepEnd:'休整结束',battle:'战斗中',battleEnd:'战斗结束',nextPrep:'下轮休整开场'};
const nonLayerGains=new Set(['SERVER_GAIN_FREE_REFRESH_UPGRADE_COUNT','SERVER_POOL_EQUIP','SERVER_SELF_SELL_PRICE_FIXED','SERVER_GAIN_EQUIP','SERVER_GAIN_SPECIAL_REFRESH_BOND_CHAR']);
function stageFor(phase){
 return {SERVER_REFRESH_SHOP:'operation',SERVER_PREP_FIN:'prepEnd',IN_BATTLE:'battle',SERVER_BATTLE_FIN:'battleEnd',SERVER_PREP_START:'nextPrep'}[phase];
}
function orderedRoundEvents(mode){
 return mode==='battle'?['battle']:mode==='battleEnd'?['battle','battleEnd']:Object.keys(stageLabel);
}
$('allBonds').onchange=$('gainCenter').onchange=()=>results();
const roundLabels={gains:'获得干员数',refreshes:'主动刷新次数',coins:'消耗资金',benchCount:'整备区人数',survivors:'战斗存活人数'};
$('roundInputs').onchange=e=>{
 const input=e.target;
 if(!input.name)return;
 roundValues[input.name]=input.value===''?undefined:input.type==='number'?Math.max(0,Math.floor(Number(input.value))):input.value;
 results();
};
function calculate(options={}){
 const mode=options.mode??$('trialPhase').value, stages=orderedRoundEvents(mode);
 const round=mode==='round',events=[],notes=new Set(),fields=new Set();
 const assumeActive=options.assumeActive??$('allBonds').checked;
 const investmentMode=options.investmentMode;
 const center=options.values?.gainCenter??Number($('gainCenter').value);
 const gains=options.gains??[];
 const bench=options.bench??importedBench;
 const start=Object.hasOwn(options,'investmentStart')?options.investmentStart:importedInvestmentStart;
 const levels=new Map(), people=new Map();
 const fieldMembers=n=>board.filter(u=>memberBonds(u).includes(n));
 const distinct=list=>new Set(list.map(u=>u.id)).size;
 const harmonized=fieldMembers('调和').length>0;
 const coreBonds=new Set(['炎','萨尔贡','维多利亚','谢拉格','阿戈尔','叙拉古','卡西米尔','乌萨斯','伊比利亚','莱塔尼亚']);
 for(const n of bonds){
   const onField=fieldMembers(n), onFieldDistinct=distinct(onField);
   const core=coreBonds.has(n);
   let count=n==='绝技'?board.filter(u=>effectiveElite(u,'battle')).length
      :['投资人','远见','奇迹'].includes(n)?distinct([...onField,...bench.filter(u=>memberBonds(u).includes(n))])
      :onFieldDistinct+(core&&onFieldDistinct>0&&harmonized?1:0);
   const thresholds=GARRISON_ALLIANCES[n].thresholds;
   if(n==='助力'){
     const qualified=new Set(onField.map(u=>u.id+':'+Number(effectiveElite(u,'prepEnd')))).size;
     people.set(n,qualified);
     levels.set(n,count>=thresholds[0]?(qualified>=3?2:1):0);
     continue;
   }
   people.set(n,count);
   levels.set(n,n==='独行'?Number(count===1):thresholds.filter(t=>count>=t).length);
 }
 const active=new Set(bonds.filter(n=>levels.get(n)>0||(assumeActive&&!nonStacking.has(n))));
 if(!assumeActive){
   for(const [name,snapshot] of importedAlliances){
     if(snapshot.people!==people.get(name)||!snapshot.state)continue;
     if(snapshot.state==='on'){
       active.add(name);
       levels.set(name,snapshot.tier??Math.max(1,levels.get(name)));
     }else{
       active.delete(name);
       levels.set(name,0);
     }
   }
 }
 if(investmentMode==='on') active.add('投资人');
 if(investmentMode==='off') active.delete('投资人');
 let stage='operation',investmentDelta=0,laplandGranted=false;
 const gainCounts=new Map();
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
 function add(who,ns,times,amount,detail,battleActor=null,ignoreActivation=false,confidence=battleActor?'battle':'fixed'){
 for(const pact of new Set(ns))if(levels.has(pact)&&!nonStacking.has(pact)&&(ignoreActivation||active.has(pact))&&Number.isFinite(times)&&Number.isFinite(amount)&&times>0&&amount>0){
 events.push({pact,who,times,amount,detail,battleActor,stage,confidence});
 if(pact==='投资人')investmentDelta+=times*amount;
 for(const a of amiyaGrants.get(battleActor)?.values()??[])
 events.push({pact,who:a,times,amount:effectiveElite(a)?2:1,detail:'身前干员每次有效叠层时追加',confidence,stage});
 }}
 function capFor(actor,cap){
 let flat=0,percent=0; // 整数百分比，避免组合增幅产生浮点误进位
 for(const u of board){const n=named(u),k=effectiveElite(u)?2:1;
 if(n==='Mon3tr'&&u!==actor&&Math.max(Math.abs(u.x-actor.x),Math.abs(u.y-actor.y))<=1)percent+=30*k;
 if(n==='薇薇安娜'&&u!==actor&&memberBonds(u).some(n=>memberBonds(actor).includes(n)))flat+=7*k;
 if(n==='凛御银灰'&&(u===actor||front(u)===actor)&&memberBonds(actor).some(n=>['谢拉格','灵巧'].includes(n)))percent+=75*k;
 }if($('strategy').value==='正直教官'&&command.used&&!command.cool&&command.target===actor.key)flat+=command.round||1;return Math.ceil(cap*(100+percent)/100)+flat}
 function input(key,u,defaultValue){
   fields.add(key);
   const value=(options.values??roundValues)[key]??defaultValue;
   if((value===undefined||value==='')&&!key.startsWith('gainHistory:'))notes.add(named(u)+'需要'+(roundLabels[key]||'当前层数最多的盟约'));
   return value;
 }
 const namesFor=ids=>(ids||'').split(',').map(id=>bondNames[id]).filter(Boolean);
 const rulesFor=u=>garrisonRules[named(u)]?.[effectiveElite(u,stage)?'elite':'normal']||[];
 function gainTrait(who,u,detail){
   const rs=rulesFor(u).filter(r=>r[0]==='SERVER_GAIN'&&r[1]!=='SERVER_SELF_SELL_PRICE_FIXED');
   if(!rs.length){
     if(detail.includes('御守之力'))notes.add('御守之力：'+named(u)+'没有可计层的获得时特质');
     return;
   }
   const repeatUnknown=active.has('投资人')&&start===null&&investmentDelta<100;
   if(repeatUnknown){
     notes.add('投资人已激活，需填起始层数才能确认触发倍率；相关获得时效果未计入');
     return;
   }
   const repeat=active.has('投资人')?((start??0)+investmentDelta>=100?3:2):1;
   for(let i=0;i<repeat;i++)for(const [,effect,num,meta] of rs){
     const label=detail+' → '+named(u)+(repeat>1?'（投资人 '+(i+1)+'/'+repeat+'）':'');
     const targets=namesFor(meta.bond||meta.bond_id);
     const text=trait(u,stage);
     const ignoreActivation=effect==='SERVER_ADD_BOND_CHESS_ALL'||/无需激活盟约/.test(text);
     if(effect==='SERVER_ADD_BOND_CHESS_ALL')add(who,memberBonds(u),1,num.count,label,null,ignoreActivation);
     else if(effect==='SERVER_ADD_BOND')add(who,targets,1,num.count,label,null,ignoreActivation);
     else if(effect==='SERVER_ADD_BOND_METHOD'&&meta.add_method==='shoplv'){
       if(Number.isInteger(center)&&center>=1&&center<=6)add(who,targets,1,center*num.multi,label+'（调度中心 '+center+' 级）',null,ignoreActivation);
       else notes.add('获得时按调度中心等级结算：请填 1–6');
     }else if(effect==='SERVER_ADD_BOND_UPGRADE_LAYER'){
       const key=named(u);
       const history=input('gainHistory:'+key,u);
       if(history===undefined){notes.add(key+'的成长型特质未计入，需填本段开始前的累计触发次数');continue}
       const n=gainCounts.get(key)??history;
       gainCounts.set(key,n+1);
       add(who,targets,1,num.count+Math.min(num.max_count,n*num.delta_count),label,null,ignoreActivation);
     }else if(nonLayerGains.has(effect))notes.add(named(u)+'有非叠层的获得效果，不折算进盟约层数');
     else notes.add(named(u)+'的获得时效果未计入：'+effect);
   }
 }
 const sale=u=>rulesFor(u).find(rule=>rule[1]==='SERVER_SELF_SELL_PRICE_FIXED')?.[2].price
   ??modeInfo[u.id]?.[effectiveElite(u,stage)?'elite':'normal']?.price??1;
 const side=(u,dir)=>front(u,dir==='back'||dir==='behind'?-1:1);
 function battleContribution(u,actor,targets,amount,cap,detail,kind='battle'){
   const limit=cap===undefined?amount:capFor(actor,cap);
   const remainder=limit%amount;
   add(u,targets,Math.floor(limit/amount),amount,detail,actor,false,kind);
   if(remainder)add(u,targets,1,remainder,detail,actor,false,kind);
 }
 function applyRule(u,rule,copiedFrom,extra=false){
   const [phase,effect,num,meta]=rule;
   if(stageFor(phase)!==stage)return;
   const own=memberBonds(u), targets=namesFor(meta.bond||meta.bond_id);
   const detail=extra?'策略 · 苏苏洛「强制休整」 → '+named(u):copiedFrom?'复制'+named(copiedFrom)+'的休整特质':'休整特质';
   if(phase==='IN_BATTLE'){
     if(effect==='ADD_BOND'&&num.bond_add_count&&(num.max_add_count_per_battle||meta.garrison_event_key==='gar_event_battlestart')){
       if(meta.garrison_event_key==='gar_event_useskill'&&combatData[u.id]?.passive?.[u.skill])return;
       const back=front(u,-1);
       let ns=targets;
       if(meta.bond_type==='bond_self')ns=own;
       if(meta.bond_type==='bond_allinrange')ns=back?memberBonds(back):[];
       if(num.bond_add_as_tmp){
         if(ns.some(n=>active.has(n)))notes.add(named(u)+'产生临时层数，固定增量需按转化结果计算');
       }else battleContribution(u,u,ns,num.bond_add_count,num.max_add_count_per_battle,meta.garrison_event_key==='gar_event_battlestart'?'战斗开始':'战斗特质',meta.garrison_event_key==='gar_event_battlestart'?'fixed':'battle');
     }else if(effect==='ADD_BOND'&&meta.give_garrison_id&&named(u)==='荒芜拉普兰德'){
       // 群体赋予只挂一次；叙拉古成员包括变形同构获得该盟约的干员。
       if(!laplandGranted&&active.has('叙拉古')){
         laplandGranted=true;
         notes.add('精锐荒芜拉普兰德：按每名场上叙拉古干员独立估算最大叠层，基础上限各40层');
         for(const ally of fieldMembers('叙拉古')){
           battleContribution(ally,ally,['叙拉古'],4,40,'荒芜拉普兰德赋予 · '+named(ally)+'击倒');
         }
       }
     }else if(effect==='ADD_BOND'&&(meta.switch_bond_id||num.ex_bond_cnt)){
       notes.add(named(u)+'的联动需要额外战况');
     }
     return;
   }
   if(effect==='SERVER_ADD_ACTIVATED_BOND_BY_ALIVE_CHAR'){
     const survivors=input('survivors',u);
     if(survivors!==undefined&&survivors<=board.length)add(u,targets.length?targets:own,1,Math.min(num.max_count??Infinity,survivors*num.count),'战斗结束 · 按输入的存活人数',null,false,'input');
     else notes.add(named(u)+'的战斗结束效果未计入：需填写不超过场上人数的存活数');
     return;
   }
   let count=1,amount=num.count??0,ns=targets;
   switch(effect){
     case 'SERVER_ADD_BOND':break;
     case 'SERVER_ADD_BOND_CHESS_ALL':ns=own;break;
     case 'SERVER_ADD_BOND_POSITION': {
       const v=side(u,meta.dir);
       // 每个受益者独立结算，只在同一个人的盟约内去重。
       add(u,own,1,amount,detail+' · 自身');
       if(v)add(u,memberBonds(v),1,amount,detail+' → '+named(v));
       return;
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
       else if(meta.add_method==='hand_count')count=input('benchCount',u,bench.length||undefined);
       else if(meta.add_method==='round_gain_char'){amount=Math.min(num.max??Infinity,input('gains',u,Number.isFinite(num.max)?Math.ceil(num.max/num.multi):undefined)*num.multi);count=1}
       else return;
       break;
     case 'SERVER_FRONT_SAME_EFFECT_PREP_FIN':{
       const v=front(u);
       if(v&&named(v)!=='塞雷娅')for(const r of rulesFor(v).filter(r=>r[0]==='SERVER_PREP_FIN'))applyRule(u,r,v,extra);
       return;
     }
     case 'SERVER_ADD_BOND_ACTIVATED_MOST_LAYER':
       const highest=input('highest',u);
       if(highest&&(!active.has(highest)||nonStacking.has(highest)))notes.add('请重新选择已激活且可叠层的最高盟约');
       ns=[highest];break;
     case 'SERVER_ADD_BOND_IN_HAND':
       if(!bench.length)notes.add(named(u)+'未提供整备区阵容，未计入整备区加层');
       for(const v of bench)add(u,memberBonds(v),1,num.count,detail+' · 整备区 '+named(v));
       return;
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
     case 'SERVER_TRIGGER_FRONT_COUNT': {
       if(meta.event!=='SERVER_GAIN'||stage!=='nextPrep'){notes.add(named(u)+'的联动尚未计入');return}
       const offset=dirs[u.d];
       if(!offset)return;
       const [dx,dy]=offset;
       for(let distance=1,max=effect==='SERVER_TRIGGER_FRONT_COUNT'?num.count:1;distance<=max;distance++){
         const v=board.find(t=>t.x===u.x+dx*distance&&t.y===u.y+dy*distance);
         if(v)gainTrait(u,v,'站位 · '+named(u));
       }
       return;
     }
     default:return;
   }
   const key=({SERVER_ADD_BOND_ROUND_COIN_COST:'coins',SERVER_GAIN_BOND_LAYER_BY_REFRESH_CNT:'refreshes',SERVER_ADD_REFRESH_CNT_MULTIPLIER_BOND_LAYER:'refreshes'})[effect]||
     (effect==='SERVER_ADD_BOND_METHOD'&&meta.add_method==='round_gain_char'?'gains':null);
   const kind=key?((options.values??roundValues)[key]==null?'estimate':'input'):'fixed';
   add(board.includes(u)?u:'整备区 · '+named(u),ns,count,amount,detail,null,false,kind);
 }
 const strat=$('strategy').value,target=board.find(u=>u.key===command.target);
 for(const step of stages){
   stage=step;
   if(step==='battle'&&strat==='重点监护'){
     for(const tier of new Set(board.map(u=>profile(u).tier))){
       const group=board.filter(u=>profile(u).tier===tier);
       const u=group.length===1?group[0]:group.find(u=>u.key===command.random?.[tier]);
       if(u)add('策略 · 华法琳',memberBonds(u),1,1+Number(center>=3)+Number(center>=5),'重点监护 → '+named(u));
       else notes.add('重点监护：请选择 '+tier+' 阶随机目标');
     }
   }
   if(step==='operation'){
     const strategyAt=Math.min(gains.length,Math.max(0,Math.floor(Number(options.strategyAt)||0)));
     if(active.has('投资人')&&(gains.length||strat==='御守之力'&&command.used))notes.add('投资人倍率按每个获得事件开始时的层数取值，跨阈值规则待实测');
     for(let i=0;i<=gains.length;i++){
       if(i===strategyAt&&strat==='御守之力'&&command.used){
         if(target){
           const before=events.length,prior=notes.size;
           gainTrait(target,target,'策略 · 铃兰「御守之力」');
           if(events.length===before&&notes.size===prior)notes.add('御守之力：'+named(target)+'未产生层数，请检查目标盟约激活条件');
         }
         else notes.add('御守之力：尚未选择目标，未计入');
       }
       if(i<gains.length){
         const purchase=gains[i];
         const o=byId.get(purchase.id);
         if(o){
           const unit={id:o.id,elite:purchase.elite,gear:[]};
           gainTrait((purchase.actual?'已发生':'计划操作')+' · '+o.name,unit,'获得干员');
         }
       }
     }
     if(strat==='条文修正'&&command.used){
       if(command.round>=4&&!command.cool&&target)add('策略 · 但书',memberBonds(target),1,9,'条文修正 → '+named(target));
       else notes.add('条文修正需要第 4 回合起、冷却结束且已选目标');
     }else if(strat&&!['重点监护','强制休整','御守之力','条文修正','全场聚焦','至纯凝结','正直教官'].includes(strat)){
       const desc=GARRISON_STRATEGIES.find(s=>s.name===strat)?.effect||'';
       if(/层数|叠层|复制体|盟约人数|召唤/.test(desc))notes.add('策略「'+strat+'」的条件效果待核算');
     }
   }
   for(const u of board){
     if(step==='prepEnd'&&u.gear.includes('卫戍推荐信'))add(u,memberBonds(u),u.gear.filter(g=>g==='卫戍推荐信').length,1,'装备 · 卫戍推荐信');
     for(const rule of rulesFor(u))applyRule(u,rule);
   }
   if(step==='prepEnd'&&strat==='强制休整'&&command.used){
     const extra=target?rulesFor(target).filter(r=>r[0]==='SERVER_PREP_FIN'):[];
     if(!target)notes.add('强制休整：尚未选择目标');
     else if(!extra.length)notes.add('强制休整：'+named(target)+'没有休整期结束时特质');
     else{
       const before=events.length;
       for(const r of extra)applyRule(target,r,null,true);
       if(events.length===before)notes.add('强制休整：'+named(target)+'未产生额外层数，请检查盟约激活及触发条件');
     }
   }
   if(step==='operation'||step==='prepEnd')for(const u of bench){
     if(step==='prepEnd'&&named(u)==='镜匠'&&u.elite==null)notes.add('整备区镜匠按普通估算，精锐请填写「镜匠(精锐)」');
     for(const r of rulesFor(u)){
       if(!['SERVER_ADD_BOND_ACTIVATED_MOST_LAYER','SERVER_GAIN_BOND_LAYER_BY_REFRESH_CNT','SERVER_ADD_BOND'].includes(r[1])||stageFor(r[0])!==stage)continue;
       if(!trait(u,stage).includes('整备区也生效'))continue;
       if(u.elite==null)notes.add('整备区'+named(u)+'未指定精锐状态，按普通估算');
       applyRule(u,r);
     }
   }
   if(step==='prepEnd'&&active.has('助力')){
     if(assumeActive&&levels.get('助力')===0)notes.add('全开试算不会虚构助力人数；助力群体加层未计入');
     else add('盟约 · 助力',[...active],1,levels.get('助力')===2?4:2,'休整期结束时助力加层');
   }
   if(step==='battle')for(const [u,variants] of warfarinGrants){
     if(combatData[u.id]?.passive?.[u.skill])continue;
     for(const [elite,source] of variants){
       const amount=elite?2:1;
       battleContribution(source,u,memberBonds(u),amount,7*amount,named(u)+'开启技能');
     }
   }
 }
 if(board.some(u=>u.d===null))notes.add('朝向未知的干员，其朝向相关效果暂未计入');
 if(board.some(u=>u.elite===null))notes.add('未识别精锐状态的干员按普通估算');
 if(round&&board.length)notes.add('各时点使用当前棋盘快照估算，未模拟中途换位、出售或整备区变动。上一场后的休整开场不重复计算');
 return {events,notes,active,fields,levels,people};
}
function results(){

 const {events,notes,active,fields,levels,people}=calculate({investmentMode:toolkit.mode(),investmentStart:toolkit.start()}),open=new Set([...$('results').querySelectorAll('details[open]')].map(d=>d.dataset.name));
 const cards=bonds.map(n=>{const rows=events.filter(e=>e.pact===n);return {n,rows,total:rows.reduce((s,e)=>s+e.times*e.amount,0)}}).filter(c=>c.total).sort((a,b)=>b.total-a.total);
 interaction.update(events);trial.render(cards);toolkit.status();
 const activation=$('allBonds').checked
   ? '沙盘假设：可叠层盟约全开'
   : (active.size?'已激活：'+[...active].join('、'):'尚无已激活盟约');
 const capturedLayers=[...importedAlliances].filter(([name,snapshot])=>snapshot.layers!==null&&snapshot.people===people.get(name))
   .map(([name,snapshot])=>name+' '+snapshot.layers);
 const snapshotLabel=capturedLayers.length?' · 截图起始层数 '+capturedLayers.join('、'):'';
 $('summary').textContent=activation+snapshotLabel+($('trialPhase').value==='round'?' · 全回合为已支持规则估算，含下轮开场':' · 战斗触发按规则估算');
 if(cards.length)$('summary').textContent+=' · 确定收益按当前设置计算，战斗最大叠层取决于实际触发次数';
 $('stateOnly').textContent='不计层状态：'+[...nonStacking].map(n=>n+' '+(levels.get(n)?'生效'+(n==='绝技'?'（'+people.get(n)+'名精锐／'+(levels.get(n)===2?5:2)+'人档）':''):'未生效')).join(' · ');
 $('results').innerHTML=cards.map(({n,rows,total})=>{
 const sums={fixed:0,battle:0,input:0,estimate:0};
 for(const e of rows)sums[e.confidence]+=e.amount*e.times;
 const confidence='<div class="yieldSplit" title="按当前阵容、激活状态和已选条件计算。战斗最大叠层取决于实际触发次数，未计入的效果见下方提示。">'+
   '<span>确定收益 +'+sums.fixed+'</span><span>战斗最大叠层 +'+sums.battle+'</span>'+
   (sums.input?'<span>按输入 +'+sums.input+'</span>':'')+
   (sums.estimate?'<span>其他最大叠层 +'+sums.estimate+'</span>':'')+'</div>';
 const groups=new Map();
 for(const e of rows){if(!groups.has(e.who))groups.set(e.who,{v:0,detail:[]});const g=groups.get(e.who);g.v+=e.times*e.amount;g.detail.push(({battle:'战斗最大叠层',fixed:'确定收益',input:'按输入',estimate:'其他最大叠层'})[e.confidence]+' · '+stageLabel[e.stage]+' · '+e.detail+'（+'+(e.times*e.amount)+'）')}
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
 const phases=Object.keys(stageLabel).map(k=>[k,rows.filter(e=>e.stage===k).reduce((sum,e)=>sum+e.times*e.amount,0)]).filter(([,v])=>v);
 const phaseText=phases.map(([k,v])=>stageLabel[k]+' +'+v).join(' · ');
 const next=phases.find(([k])=>k==='nextPrep')?.[1]??0;
 const split=$('trialPhase').value==='round'?'本轮 +'+(total-next)+' / 下轮开场 +'+next:'';
 return '<details data-name="'+n+'" '+(open.has(n)?'open':'')+'><summary class="card" title="'+esc(GARRISON_ALLIANCES[n].description)+'"><figure>'+orb(n)+'<figcaption>'+n+'</figcaption></figure><div><strong>+'+total+' <small>层</small></strong>'+confidence+'<p>'+formula+' = '+total+'</p><p class="muted">'+esc(split||phaseText)+'</p><span class="muted">'+[...groups].map(([w,g])=>esc(name(w))+' +'+g.v).join('　·　')+'</span></div></summary>'+[...groups].sort((a,b)=>b[1].v-a[1].v).map(([w,g])=>'<div class="member" '+(w?.key?'data-owner="'+w.key+'" title="点击定位贡献干员"':'')+'><figure>'+(typeof w==='string'?'':face(profile(w)))+'<figcaption>'+esc(name(w))+'</figcaption></figure><div><span class="chip">'+n+' +'+g.v+'</span> <small class="share">'+Math.round(g.v/total*100)+'%</small><div class="portion"><i style="width:'+Math.min(100,100*g.v/total)+'%"></i></div><p>'+g.detail.map(line=>'<span class="sourceLine">'+esc(line)+'</span>').join('')+'</p></div></div>').join('')+'</details>';
 }).join('')||'<p class="empty">'+(board.length?'当前阵容在此阶段没有已确认的叠层贡献。':'部署干员后，在这里查看本回合的盟约增量和来源。')+'</p>';
 $('roundInputs').innerHTML=[...fields].map(key=>{
   const value=roundValues[key]??(key==='benchCount'&&importedBench.length?importedBench.length:undefined);
   if(key==='highest')return '<label>当前层数最多 <select name="highest">'+opt('','选择盟约')+[...active].filter(n=>!nonStacking.has(n)).map(n=>opt(n,n,n===value)).join('')+'</select></label>';
   return '<label>'+esc(roundLabels[key]??(key.startsWith('gainHistory:')?key.slice(12)+' · 先前触发次数':key))+' <input name="'+key+'" type="number" min="0" step="1" value="'+esc(value)+'" placeholder="'+(['benchCount','survivors'].includes(key)||key.startsWith('gainHistory:')?'待填写':'最大叠层估算')+'"></label>';
 }).join('');
 toolkit.sync();$('notes').textContent=[...notes].join('；');
}
refresh();
