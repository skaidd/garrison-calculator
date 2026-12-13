const {chromium}=require('playwright'),assert=require('node:assert/strict');
async function check(p){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
 await p.evaluate(()=>{
 if(!$('motionEnabled').checked)$('motionEnabled').click();
 board=[['华法琳',1,2,0],['佩佩',3,2,0],['凛御银灰',3,1,1],['阿米娅',3,3,3],['Mon3tr',2,1,0],['空弦',2,2,0]].map(([name,x,y,d])=>Object.assign(make(catalog.find(o=>o.name===name).id),{x,y,d}));$('allBonds').checked=true;refresh()});
 for(const sel of ['#results details','#strategyPicker']){
 const el=p.locator(sel).first(),title=el.locator('summary');
 const h=()=>el.evaluate(d=>d.getBoundingClientRect().height);
 const low=await h();await title.click();await p.waitForTimeout(72);const mid=await h();
 await p.waitForTimeout(330);const high=await h();await title.click();await p.waitForTimeout(45);const exit=await h();
 await p.waitForTimeout(230);console.log(sel,low,mid,high,exit,await h());assert(low<mid&&mid<high&&exit>low&&exit<high);
 await title.evaluate(b=>{b.click();b.click();b.click()});await p.waitForTimeout(400);assert(Math.abs(await h()-high)<1);
 }
 await p.locator('#strategyOptions button').nth(1).click();
 console.log(await p.evaluate(()=>$('strategySelected').getAnimations({subtree:true}).map(a=>a.id)));
 await p.waitForTimeout(350);assert(await p.inputValue('#strategy'));assert(!await p.evaluate(()=>$('strategyPicker').open));
 for(let i=0;i<2;i++){await p.click('#expandAll');await p.waitForTimeout(360);assert(await p.evaluate(i=>[...document.querySelectorAll('#results details')].every(d=>d.open===!i),i))}
 await p.evaluate(()=>{$('motionEnabled').click();$('strategySelected').click();$('expandAll').click()});
 assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>a.effect.target.closest('#results,#strategyPicker')).length),0);
 assert.deepEqual(errors,[]);console.log('PASS')
}
module.exports=check;
if(require.main===module)(async()=>{const b=await chromium.launch();try{const p=await b.newPage({viewport:{width:1580,height:910}});await p.goto(require('url').pathToFileURL(process.argv[2]).href);await check(p)}finally{await b.close()}})()
