// 佩佩上限向上取整 9 × 205% = 18.45 → 19，阿米娅追加19，空弦另加3。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{let b=await chromium.launch();try{
let p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(3000);
await p.goto(require('url').pathToFileURL(process.argv[2]||'试阵预览.html').href);
for(let [name,x,y,d] of [['华法琳',1,2,0],['佩佩',3,2,0],['凛御银灰',3,1,1],['阿米娅',3,3,3],['Mon3tr',2,1,0],['空弦',2,2,0]]){
 await p.fill('#query',name);await p.locator('.pick').filter({hasText:name}).first().click();
 await p.click('[data-x="'+x+'"][data-y="'+y+'"]');await p.click('[data-dir="'+d+'"]')
}
let card='[data-trial="灵巧"]';
async function check(n,d){assert.equal(await p.innerText(card+' strong'),String(n));assert.equal(await p.innerText(card+' em'),d)}
await check(41,'+3');await p.click('#clear');await p.evaluate(()=>window.scrollTo(0,0));
await p.screenshot({path:'试阵首屏.png'});
await p.click('#trialUndo');await check(38,'-3');await p.click('#trialRedo');await check(41,'+3');
await p.click('#trialPhase');await check(38,'-3');await p.keyboard.press('Control+z');await check(41,'+3');
await p.keyboard.press('Control+y');await check(38,'-3');await p.click('#trialPhase');
await p.check('#allBonds');assert.equal(await p.innerText('[data-trial="精准"] strong'),'51');
await p.click(card);assert.ok(await p.locator('details[data-name="灵巧"]').evaluate(d=>d.open));
await p.click('#clearBoard');assert.equal(await p.evaluate(()=>board.length),0);await p.click('#trialUndo');assert.equal(await p.evaluate(()=>board.length),6);
await p.selectOption('#gainCenter','3');assert.ok(await p.isDisabled('#trialRedo'));await p.click('#trialUndo');assert.equal(await p.inputValue('#gainCenter'),'1');
for(let width of [900,1093,1366,1920,2560]){
 await p.setViewportSize({width,height:width===1093?614:768});await p.evaluate(()=>window.scrollTo(0,0));
 let layout=await p.evaluate(()=>[document.body.scrollWidth,$('board').getBoundingClientRect().bottom,$('trialBar').getBoundingClientRect().bottom,Array.from(document.images).filter(i=>i.complete&&!i.naturalWidth).length]);
 console.log(width,layout);assert.equal(layout[0],width);assert.ok(layout[1]<614);assert.equal(layout[3],0);
 if(width===1093)await p.screenshot({path:'试阵小窗.png'})
}
await p.click('[data-x="2"][data-y="2"]');
await p.click('.more-config > summary');
await p.click('[data-gear-slot="0"] summary');
await p.click('[data-gear-choice="维式重锤"]');
assert.equal(await p.evaluate(()=>selected.gear[0]),'维式重锤');
await p.click('#trialUndo');assert.equal(await p.evaluate(()=>selected.gear[0]),'');
await p.click('#trialRedo');assert.equal(await p.evaluate(()=>selected.gear[0]),'维式重锤');
await p.click('[data-elite]');await p.click('#trialUndo');assert.equal(await p.evaluate(()=>selected.elite),false);
await p.click('[data-remove]');assert.equal(await p.evaluate(()=>board.length),5);
await p.click('#trialUndo');assert.equal(await p.evaluate(()=>board.length),6);
assert.deepEqual(errors,[]);console.log('PASS manual trial')
}finally{await b.close()}})()
