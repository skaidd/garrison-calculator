const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
 await p.route('https://garrison-calculator.local/app.html',r=>r.fulfill({path:process.argv[2],contentType:'text/html'}))
 await p.addInitScript(()=>{
  const bus=new EventTarget();window.calls=[];
  bus.postMessage=command=>calls.push(command);
  window.chrome=window.chrome||{};window.chrome.webview=bus;
  window.emit=data=>bus.dispatchEvent(new MessageEvent('message',{data:{type:'garrison.update',version:'1.0.6',busy:false,...data}}))
 })
 await p.goto('https://garrison-calculator.local/app.html');
 console.log(errors, await p.evaluate(()=>[location.hostname,typeof gameWindow,window.calls?.slice(0,3)]));const send=(tag,automatic=true)=>p.evaluate(({tag,automatic})=>emit({tag,automatic,notes:'- 中文提醒\n- <b>文本</b>'}),{tag,automatic})
 const visible=()=>p.isVisible('#updateNotice');
 assert.equal(await p.locator('#updateProxy').count(),0)
 assert.equal(await p.evaluate(()=>calls.filter(c=>c==='garrison.update.startup').length),1)
 await p.evaluate(()=>emit({status:'当前已是最新正式版。'}));assert(!await visible());
 await send('v1.0.7');await p.click('#laterUpdate');assert(!await visible());
 await p.reload();await send('v1.0.7');await p.click('#skipVersion')
 await p.reload();await send('v1.0.7');assert(!await visible());
 await p.click('#openSettings');await p.click('#checkUpdate');await send('v1.0.7',false);assert(await visible());
 await p.click('#laterUpdate');await p.click('#imageImportClose')
 await send('v1.0.8');assert(await visible());assert.equal(await p.locator('#noticeNotes b').count(),0)
 assert(!await p.evaluate(()=>calls.some(c=>c.startsWith('garrison.update.install:'))))
 await p.click('#installUpdate');assert.equal(await p.evaluate(()=>calls.at(-1)),'garrison.update.install:v1.0.8')
 await p.evaluate(()=>emit({status:'校验失败'}));assert(await p.isEnabled('#installUpdate'))
 assert.deepEqual(errors,[]);console.log('PASS startup/later/skip/manual/next version/confirm/retry');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
