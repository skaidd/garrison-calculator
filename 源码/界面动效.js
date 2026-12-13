'use strict';
const uiMotion=(()=>{
 const pref='garrisonMotionEnabled',toggle=$('motionEnabled');
 let enabled=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 try{const saved=localStorage.getItem(pref);if(saved!==null)enabled=saved==='1'}catch{}
 const active=new Set();
 function sync(){
  toggle.checked=enabled;
  document.body.classList.toggle('motionOn',enabled);
  if(!enabled)for(const a of active)a.cancel();
 }
 sync();
 toggle.onchange=()=>{enabled=toggle.checked;sync();try{localStorage.setItem(pref,enabled?'1':'0')}catch{}};
 function play(el,id,frames,ms,delay=0){
  if(!enabled||!el)return;
  const a=el.animate(frames,{id,duration:ms,delay,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'});
  active.add(a);a.onfinish=a.oncancel=()=>active.delete(a);return a;
 }
 function fold(open){
  const wrap=$('bondFold'),list=$('filter');
  if(open){
   const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length;
   const last=Math.ceil(list.childElementCount/cols)-1;
   [...list.children].forEach((el,i)=>el.style.setProperty('--cue',Math.round(22+94*(i%cols)/Math.max(1,cols-1)+68*Math.floor(i/cols)/Math.max(1,last))+'ms'));
  }
  if(!open&&list.contains(document.activeElement))$('toggle').focus({preventScroll:true});
  wrap.inert=!open;wrap.classList.toggle('unfold',open);
  $('toggle').setAttribute('aria-expanded',String(open));
 }
 $('toggle').onclick=()=>fold($('bondFold').inert);
 $('filter').addEventListener('keydown',e=>{if(e.key==='Escape')fold(false)});
 let lastFilter;
 function poolBefore(){
  const key=JSON.stringify([$('query').value,tier,[...chosen],favoritesOnly,$('fieldOnly').checked]);
  const changed=lastFilter!==undefined&&key!==lastFilter;
  lastFilter=key;
  if(!enabled||!changed)return;
  const pool=$('pool'),bounds=pool.getBoundingClientRect(),prev=new Map();
  for(const el of pool.querySelectorAll('.pick')){
   const b=el.getBoundingClientRect();
   if(b.top>bounds.bottom)break;
   if(b.bottom>bounds.top)prev.set(el.dataset.id,b);
  }
  pool.scrollTop=0;
  return prev;
 }
 function poolAfter(prev){
  if(!prev)return;
  const pool=$('pool'),bounds=pool.getBoundingClientRect();
  let k=0;
  for(const el of pool.querySelectorAll('.pick')){
   const b=el.getBoundingClientRect();
   if(b.top>bounds.bottom)break;
   const old=prev.get(el.dataset.id);
   const dx=old?old.left-b.left:0,dy=old?old.top-b.top:8;
   if(old&&Math.abs(dx)+Math.abs(dy)<1)continue;
   play(el.parentElement,'pool-reflow',[{opacity:old ? .55 : 0,transform:'translate('+dx+'px,'+dy+'px)'},{opacity:1,transform:'none'}],old?235:180,Math.min(k++*7,60));
  }
 }
 function land(u){
  if(!enabled||!u)return;
  const tile=$('board').querySelector('[data-x="'+u.x+'"][data-y="'+u.y+'"]');
  play(tile?.querySelector(':scope > img'),'deploy',[{transform:'translateY(-5px) scale(.76)',opacity:.44},{transform:'scale(1.055)',offset:.68},{transform:'none',opacity:1}],240);
 }
 function totals(previous){
  if(!enabled||!previous)return;
  for(const card of $('trialList').querySelectorAll('[data-trial]')){
   const label=card.querySelector('strong'),next=label.textContent,old=String(previous[card.dataset.trial]||0);
   if(+next===+old)continue;
   const dir=+next>+old?1:-1;
   // Keep the committed text readable by assistive technology during the roll.
   label.setAttribute('aria-label',next);
   label.replaceChildren();
   const prior=old.padStart(next.length,'0');
   for(let i=0;i<next.length;i++){
    const cell=document.createElement('span'),digit=document.createElement('span');
    cell.className='motionDigit';digit.textContent=next[i];
    cell.append(digit);label.append(cell);
    const from=prior[prior.length-next.length+i];
    if(from===next[i])continue;
    digit.dataset.previous=from;digit.style.setProperty('--beforeY',-dir*100+'%');
    play(digit,'roll',[{transform:'translateY('+dir*100+'%)'},{transform:'none'}],320,i*27);
   }
   const badge=card.querySelector('em.up');
   if(badge){
    play(badge,'gain',[{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],220);
    const ghost=document.createElement('i');
    ghost.className='gainFloat';ghost.dataset.gain=badge.textContent;ghost.setAttribute('aria-hidden','true');
    const b=badge.getBoundingClientRect(),bar=$('trialBar'),r=bar.getBoundingClientRect();
    if(b.left<$('trialList').getBoundingClientRect().left||b.right>$('trialList').getBoundingClientRect().right)continue;
    ghost.style.left=(b.left-r.left)+'px';ghost.style.top=(b.top-r.top)+'px';bar.append(ghost);
    const a=play(ghost,'gain-float',[{opacity:0,transform:'translateY(-3px)'},{opacity:1,offset:.27,transform:'translateY(-12px)'},{opacity:0,transform:'translateY(-25px)'}],720);
    a.finished.then(()=>ghost.remove(),()=>ghost.remove());
   }
  }
 }
 addEventListener('resize',()=>{for(const g of document.querySelectorAll('.gainFloat'))g.remove()});
 function strategyChosen(){
  const header=$('strategySelected');
  play(header.firstElementChild,'strategy-pick',[{transform:'scale(.8)',opacity:.5},{transform:'scale(1.05)',offset:.65},{transform:'none',opacity:1}],245);
  play(header.lastElementChild,'strategy-label',[{transform:'translateX(-5px)',opacity:.35},{transform:'none',opacity:1}],190);
 }
 return {strategyChosen,poolBefore,poolAfter,land,totals};
})();
