const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{let b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3500);
 await p.goto(require('url').pathToFileURL(process.argv[2]).href);
 await p.fill('#query','铃兰');await p.click('[aria-label="收藏铃兰"]');await p.reload();
 await p.click('#starsOnly');assert.equal(await p.locator('.pick').count(),1);await p.click('#clear');
 for(const [x,name] of [[3,'铃兰'],[4,'忍冬']]){
 await p.fill('#query',name);await p.locator('.pick').filter({hasText:name}).first().click();
 await p.click('[data-x="'+x+'"][data-y="2"]');await p.click('[data-dir="0"]')}
 await p.click('#clear');await p.check('#fieldOnly');assert.equal(await p.locator('.pick').count(),2);
 async function verify(n){let v=await p.innerText('[data-trial="迅捷"] strong');console.log(await p.innerText('#investStatus'),v);assert.equal(+v,n)}
 await verify(6);await p.selectOption('#investPick','double');await verify(12);
 assert.deepEqual(await p.locator('#investPick option').allTextContents(),['关闭','开启','开启（100层）']);
 assert.equal(await p.locator('#investStart').count(),0);
 await p.selectOption('#investPick','triple');await verify(18);
 await p.click('#trialUndo');await verify(12);await p.click('#trialRedo');await verify(18);
 await p.selectOption('#investPick','off');await verify(6);
 await p.selectOption('#investPick','triple');await verify(18);
 await p.screenshot({path:'投资人实测.png'});
 await p.click('.more-config > summary');await p.click('[data-gear-slot="0"] summary');await p.fill('.gearSearch input','重锤');
 await p.screenshot({path:'装备实测.png'});await p.click('[data-gear-choice="维式重锤"]');
 await p.click('#expandAll');assert.equal(await p.locator('#results details:not([open])').count(),0);
 assert.ok(await p.locator('.portion').count()>0);await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await p.screenshot({path:'明细实测.png'});
 await p.click('#expandAll');assert.equal(await p.locator('#results details[open]').count(),0);assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}})()
