const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.garrisonStandaloneCapture=true;window.chrome??={};window.chrome.webview=new EventTarget();chrome.webview.postMessage=()=>{}});
 if(process.argv[3]){
 await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({path:process.argv[2],contentType:'text/html; charset=utf-8'}):r.abort());
 await p.goto('https://garrison-calculator.local/');
 }else await p.goto(require('url').pathToFileURL(process.argv[2]||'源码/阵容规划器.html').href);
 console.log(await p.evaluate(()=>{
  function check(c,msg){if(!c)throw Error(msg)}
  function unit(n,x,y){return {id:catalog.find(o=>o.name===n).id,x,y,direction:2,elite:true}}
  const iron='special_ironhide';
  Object.assign(imageImportDraft,{standalone:true,readings:[],map:{name:'其他地图'}});
  let maps=0,high=0;
  for(const m of BattlefieldMaps.list)for(const mirror of m.id==='free'?[false]:[false,true]){
   selectBattlefieldMap(m.id,mirror);
   const cells=Array.from({length:9},(_,i)=>({id:iron,x:i%7,y:Math.floor(i/7),direction:1,elite:false}));
   applyScreenshotLineup(cells,'');
   check(currentMapId===m.id&&mapMirrored===mirror&&$('boardMapLabel').hidden,'地图改变');
   check(board.length===9&&new Set(board.map(u=>u.y*10+u.x)).size===9&&board.every(u=>legal(u.x,u.y,u)&&u.d===1),'阵容或朝向异常');
   rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(BattlefieldMaps.tileMeta(ch).elevated){
    check(!legal(x,y,iron)&&!legal(x,y,{id:iron})&&legal(x,y,unit('空弦',0,0)),'高台限制');high++;
   }}));maps++;
  }
  selectBattlefieldMap('bf-05');
  applyScreenshotLineup([{id:iron,x:1,y:2,direction:1},unit('空弦',2,2)],'');
  check(board[1].x===3&&board[1].y===2&&board[0].x===2&&board[0].y===3,'就近安置或保留合法位置');
  const t=document.querySelector('#board [data-x="1"][data-y="2"]');
  check(!planMove(board[0],t)&&!planMove({id:iron},t),'移动或新部署');
  place(board[1],t,true);
  check(!planMove(board.find(u=>u.id!==iron),document.querySelector('#board [data-x="2"][data-y="3"]')),'反向换位');
  selectBattlefieldMap('free');
  applyScreenshotLineup([{id:iron,x:2,y:2,direction:1}],'');
  check(board[0].x===2,'自由棋盘偏移');
  selectBattlefieldMap('bf-05');check(board[0].x===3&&board[0].y===2,'换地图就近移动');
  $('boardUndo').click();check(currentMapId==='free'&&board[0].x===2,'撤回');
  return {maps,high};
 }));
 if(process.argv[3]){
 const data=JSON.parse(fs.readFileSync(process.argv[3],'utf8').trim().split('\n').pop());
 delete data.fallbackFrame;
 const result=await p.evaluate(async data=>{
  selectBattlefieldMap('bf-06',true);$('openImageImport').click();
  chrome.webview.dispatchEvent(new MessageEvent('message',{data:{...data,type:'garrison.capture-result.v1'}}));
  await new Promise(r=>setTimeout(r,80));
  return [currentMapId,mapMirrored,board.length,board.every(u=>legal(u.x,u.y,u)),board.map(u=>u.x+','+u.y).sort()];
 },data);
 console.log(result);assert.deepEqual(result.slice(0,4),['bf-06',true,8,true]);
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})