const assert=require('node:assert/strict');
async function check(p,out,on=true){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 await p.click('#openSettings');
 await p.locator('#motionEnabled').setChecked(false);
 await p.reload();await p.click('#openSettings');
 assert(!await p.isChecked('#motionEnabled'));
 assert(await p.evaluate(()=>!document.body.classList.contains('motionOn')&&!$('imageImport').getAnimations().length));
 await p.click('#motionEnabled');await p.reload();await p.click('#openSettings');
 assert(await p.isChecked('#motionEnabled'));
 await p.waitForTimeout(300);await p.locator('#imageImport').screenshot({path:out});
 if(!on)await p.click('#motionEnabled');
 await p.click('#imageImportClose');
 await p.evaluate(()=>{
  window.logFX=[];const orig=Element.prototype.animate;
  Element.prototype.animate=function(f,o){logFX.push(o.id);return orig.call(this,f,o)};
  for(const id of ['imageImport','updateNotice']){
   $(id).showModal();logFX.push(...$(id).getAnimations().map(a=>a.animationName));$(id).close()
  }
 });
 await p.click('#toggle');await p.waitForTimeout(450);
 assert(await p.evaluate(()=>{const tags=[...$('filter').children];return tags.every(t=>+getComputedStyle(t).opacity===1)&&$('bondFold').clientHeight>0}));
 assert.equal(await p.evaluate(()=>parseFloat(getComputedStyle($('filter').lastElementChild).transitionDelay)>0),on);
 await p.click('.badge[data-bond="精准"]');console.log('精准',await p.locator('.pick').count());
 await p.click('#toggle');
 await p.evaluate(()=>{
 function seed(data){board=data.map(([name,x,y,d])=>Object.assign(make(catalog.find(o=>o.name===name).id),{x,y,d}));selected=board[0];refresh()}
 seed([['华法琳',1,2,0],['佩佩',3,2,0],['凛御银灰',3,1,1],['阿米娅',3,3,3],['Mon3tr',2,1,0]]);
 const tile=()=>document.querySelector('.tile[data-x="2"][data-y="2"]');
 place({id:catalog.find(o=>o.name==='空弦').id},tile());finish(0);
 place(board[0],tile());finish(0);

 });
 const ids=await p.evaluate(()=>logFX);console.log(ids,errors);
 assert.deepEqual(errors,[]);if(!on){assert.deepEqual(ids,[]);return}assert.equal(ids.filter(s=>s==='deploy').length,1);
 for(const key of ['settings-in','notice-in','pool-reflow','gain-float','roll'])assert(ids.includes(key),key);
}
module.exports=check;
if(require.main===module)(async()=>{const b=await require('playwright').chromium.launch();try{
 const p=await b.newPage({viewport:{width:1366,height:850}});
 await p.goto(require('url').pathToFileURL(process.argv[2]).href);
 await check(p,'发布/动效设置.png');
 await p.reload();await check(p,'发布/动效设置.png',false)
}finally{await b.close()}})()
