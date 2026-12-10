'use strict';
const CaptureFieldAdapter=(()=>{
 const maxBoardUnits=9;
 const fact=v=>v&&typeof v==='object'&&'value' in v&&v.source!=='unknown'?v.value:null;
 const key=(x,y)=>x+','+y;
 const validLayer=v=>Number.isInteger(v)&&v>=0;
 const themeNames=Object.freeze({terminal:'卫戍协议终端',ursus:'乌萨斯齐心团',closure:'「全能的」可露希尔'});
 function parseTheme(raw){
  const id=raw?.id;
  return raw?.status==='detected'&&typeof id==='string'&&Object.hasOwn(themeNames,id)
   ? {id,label:themeNames[id]} : null;
 }
 const nameKey=v=>typeof v==='string'?v.normalize('NFKC').trim().replace(/[“”「」]/g,''):'';
 function parse(bundle, operators, covenantNames, equipmentNames, aliases={}){
  if(bundle?.error)throw new Error(String(bundle.error).slice(0,240));
  const field=bundle?.field??bundle;
  if(!field||!Array.isArray(field.units)||field.units.length>40)throw new Error('不是有效的棋盘快照。');
  const names=new Map();
  for(const o of operators){
   const n=nameKey(o.name);
   names.set(n,names.has(n)?null:o.id);
  }
  const ids=new Set(operators.map(o=>o.id));
  function op(v){
   const n=nameKey(v);
   return (ids.has(aliases[n])?aliases[n]:names.get(n))??null;
  }
  const seen=new Set(),units=[],bench=[], warnings=bundle?.warning?[String(bundle.warning).slice(0,160)]:[];
  const independent=['auto','pc','mumu','image'].includes(bundle?.source);
  for(const u of field.units){
   if(u?.zone!=='board'&&u?.zone!=='bench')continue;
   const src=u.zone==='board'?units:bench;
   const x=u.col,y=u.row;
   // Upstream FieldReader v1.3.15: 0..6 columns and rows 0..3. Bench uses 1..10.
   if(!Number.isInteger(x)||!Number.isInteger(y)||(u.zone==='board'?(x<0||x>6||y<0||y>3):(x<1||x>10||y!==0)))
    throw new Error('识别结果含不适用的格位，未覆盖原阵容。');
   const k=u.zone+':'+key(x,y);
   if(seen.has(k))throw new Error('同一格有重复识别，未覆盖原阵容。');
   seen.add(k);
   const actual=op(u.operator);
   const trusted=u.status==='sure'||u.status==='auto';
   const choices=[...new Set([u.operator,...(Array.isArray(u.candidates)?u.candidates.map(c=>c.operator):[])].map(op).filter(Boolean))].slice(0,5);
   const equip=Array.isArray(u.equipment)?u.equipment:[];
   const gear=equip.map(x=>x.name).filter(n=>equipmentNames.has(n));
   if(equip.length!==gear.length)warnings.push('部分装备在计算器名录中没有匹配，请核对。');
   let facing=null;
   if(u.zone==='board'&&trusted&&actual&&u.facingSample&&typeof FacingRecognition!=='undefined'){
    try{facing=FacingRecognition.fromSample(u.operator,u.tier,u.facingSample)}catch{}
   }
   src.push({x,y,id:trusted?actual:null,original:u.operator??null,choices,elite:typeof u.elite==='boolean'?u.elite:null,dir:null,gear,facing});
  }
  if(units.length>maxBoardUnits)throw new Error('识别结果超过 '+maxBoardUnits+' 名场上干员，请核对是否读到正确的休整棋盘。');
  const state=bundle?.state;
  const sameRound=Number.isInteger(field.round)&&field.round===fact(state?.round);
  if(independent&&!units.length&&!bench.length)throw new Error('没有确认到干员格，未覆盖原阵容。');
  const otherMap=fact(state?.mapId);
  const covenants={};
  for(const c of sameRound&&(!otherMap||!field.mapId||otherMap===field.mapId)?(fact(state?.covenants)??[]):[]){
   const n=covenantNames[fact(c.id)],level=fact(c.level),layers=fact(c.layers);
   if(!n||!validLayer(level))continue; // Unknown or unreported is never treated as 0.
   covenants[n]={level,layers:validLayer(layers)?layers:null};
  }
  if(Object.keys(covenants).length===0)warnings.push('没有同回合的盟约读数；请在计算器核对盟约，不能当作全部开启。');
  return {units,bench,covenants,skin:parseTheme(bundle?.uiTheme),nativeCapture:independent,warnings:[...new Set(warnings)],round:field.round??null,mapId:field.mapId??null};
 }
 return Object.freeze({maxBoardUnits,parse,parseTheme});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CaptureFieldAdapter;
