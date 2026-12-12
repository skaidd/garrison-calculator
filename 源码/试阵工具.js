'use strict';
const toolkit=(()=>{
 const bag=$('pool');
 let starred=new Set();
 try{starred=new Set(JSON.parse(localStorage.getItem('trialStars')||'[]'))}catch{}
 function accepts(o){
  return (!$('starsOnly').checked||starred.has(o.id))&&(!$('fieldOnly').checked||board.some(u=>u.id===o.id))
 }
 function decorate(){
  for(const btn of bag.querySelectorAll('.pick')){
   const id=btn.dataset.id, count=board.filter(u=>u.id===id).length;
   const wrap=document.createElement('div');
   wrap.className='pickWrap';btn.replaceWith(wrap);wrap.append(btn);
   const star=document.createElement('button');
   star.className='starOp';star.textContent=starred.has(id)?'★':'☆';
   star.setAttribute('aria-label','收藏'+byId.get(id).name);
   star.setAttribute('aria-pressed',starred.has(id));star.title='切换常用干员';
   star.onclick=e=>{
    e.stopPropagation();if(starred.has(id))starred.delete(id);else starred.add(id);
    try{localStorage.setItem('trialStars',JSON.stringify([...starred]))}catch{}
    pools()
   };
   wrap.append(star);
   if(count)wrap.insertAdjacentHTML('beforeend','<span class="fieldNum">×'+count+'</span>');
  }
  $('activeFilters').innerHTML=[...chosen].map(n=>'<button data-unfilter="'+esc(n)+'">'+esc(n)+' ×</button>').join('');
 }
 $('activeFilters').onclick=e=>{if(e.target.dataset.unfilter){chosen.delete(e.target.dataset.unfilter);pools()}};
 $('starsOnly').onchange=$('fieldOnly').onchange=()=>{pools();bag.scrollTop=0};
 $('query').addEventListener('input',()=>bag.scrollTop=0);
 function gear(list){
  const box=document.createElement('div');box.className='gearSearch';
  box.innerHTML='<input type="search" placeholder="搜装备名或效果" aria-label="搜索装备"><small></small>';
  list.prepend(box);
  const input=box.firstChild,buttons=[...list.querySelectorAll('button')];
  for(const btn of buttons){
   const item=items.get(btn.dataset.gearChoice);
   if(item){
    const hint=document.createElement('small');hint.textContent=item.effect||item.grantAlliance||'';
    btn.lastElementChild.append(hint);
   }else btn.lastElementChild.textContent='卸下装备';
  }
  input.oninput=()=>{
   const q=input.value.trim().toLowerCase();
   let found=0;
   for(const b of buttons){
    b.hidden=!b.textContent.toLowerCase().includes(q);
    if(!b.hidden)found++;
   }
   box.lastElementChild.textContent=found?found+' 项':'无匹配';list.scrollTop=0;
  };
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();buttons.find(b=>!b.hidden)?.click()}};
  input.oninput();input.focus({preventScroll:true});
 }
 function mode(){return $('investPick').value==='off'?'off':'on'}
 function start(){return $('investPick').value==='triple'?100:0}
 function status(){
  const pick=$('investPick').value;
  $('investStatus').textContent=pick==='off'?'':'获得时 ×'+(pick==='triple'?3:2);
  $('investStatus').classList.toggle('forced',pick!=='off');
 }
 $('investPick').onchange=()=>results();
 $('expandAll').onclick=()=>{const ds=[...$('results').querySelectorAll('details')];const open=ds.some(d=>!d.open);ds.forEach(d=>d.open=open);sync()};
 function sync(){
  const ds=[...$('results').querySelectorAll('details')];
  $('expandAll').disabled=!ds.length;
  $('expandAll').textContent=ds.length&&ds.every(d=>d.open)?'全部收起':'全部展开'
 }
 $('results').addEventListener('toggle',sync,true);
 return {accepts,decorate,gear,mode,start,status,sync}
})();
