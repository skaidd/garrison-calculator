// 佩佩上限向上取整 9 × 205% = 18.45 → 19，阿米娅追加19，空弦另加3。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3500);
 await p.goto(require('url').pathToFileURL(process.argv[2]).href);
 await p.evaluate(()=>{
 board=[['华法琳',1,2,0],['佩佩',3,2,0],['凛御银灰',3,1,1],['阿米娅',3,3,3],['Mon3tr',2,1,0]].map(([name,x,y,d])=>Object.assign(make(catalog.find(o=>o.name===name).id),{x,y,d}));refresh()});
 const tile=x=>p.locator('[data-x="'+x+'"][data-y="2"]');
 const state=()=>p.evaluate(()=>board.map(u=>[named(u),u.x,u.y,u.d]));
 async function drag(src,t){
  const a=await src.boundingBox(),z=await t.boundingBox();
  await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
  await p.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:15});await p.mouse.move(z.x+z.width/2+1,z.y+z.height/2);
  console.log(await p.innerText('#feedback'))
 }
 await p.fill('#query','空弦');const pick=p.locator('.pick').first();
 await drag(pick,tile(2));assert.match(await p.innerText('#feedback'),/38 → 41/);assert.equal((await state()).length,5);
 await p.screenshot({path:'试放.png'});await p.mouse.up();await p.click('[data-dir="0"]');await p.click('#clear');
 const initial=await state();
 await p.hover('[data-trial="灵巧"]');assert.equal(await p.locator('.gainTag').count(),3);
 const tags=await p.locator('.gainTag').allTextContents();
 assert.deepEqual(tags,['3','19','19']);
 assert.ok(await p.locator('.gainTag').evaluateAll(tags=>tags.every(tag=>{
  const style=getComputedStyle(tag);
  return style.fontSize==='10px'&&style.left==='0px'&&style.bottom==='0px';
 })));
 console.log(tags);assert.equal(tags.reduce((a,v)=>a+Number(v),0),41);
 assert.ok(await p.isHidden('#feedback'));
 await p.screenshot({path:'紧凑数字.png'});
 await p.mouse.move(1,1);assert.equal(await p.locator('.gainTag').count(),0);
 await p.click('#nightView');await p.hover('[data-trial="灵巧"]');await p.screenshot({path:'夜间紧凑数字.png'});await p.click('#nightView');
 await p.click('[data-trial="灵巧"]');await p.locator('.member[data-owner]').first().click();assert.equal(await p.locator('.gainTag').count(),1);
 await p.fill('#query','忍冬');await drag(pick,tile(2));assert.match(await p.innerText('#feedback'),/替换/);await p.mouse.up();
 assert.equal((await state()).length,6);assert.match(await tile(2).getAttribute('aria-label'),/忍冬/);
 await p.click('#trialUndo');assert.deepEqual(await state(),initial);
 await drag(tile(2),tile(3));await p.mouse.up();
 assert.equal(await p.locator('[data-dir]').count(),0);
 assert.match(await tile(2).getAttribute('aria-label'),/佩佩/);assert.match(await tile(3).getAttribute('aria-label'),/空弦/);
 await p.evaluate(()=>{for(let x=0;x<3;x++)board.push(Object.assign(make(catalog[0].id),{x,y:0}));refresh()});
 await drag(pick,tile(3));await p.mouse.up();assert.equal((await state()).length,9);assert.match(await tile(3).getAttribute('aria-label'),/忍冬/);
 await p.click('#trialUndo');assert.match(await tile(3).getAttribute('aria-label'),/空弦/);
 await p.click('#trialRedo');assert.match(await tile(3).getAttribute('aria-label'),/忍冬/);
 await p.click('#clear');await p.click('#nightView');await p.click('#compactView');await p.screenshot({path:'深色.png'});
 assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}})()
