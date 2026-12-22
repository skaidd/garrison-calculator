const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
 const p=await b.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(require('url').pathToFileURL(process.argv[2]||'源码/阵容规划器.html').href);
 const checks=await p.evaluate(()=>{
 function u(name,x=2,e=false,d=0){return {...make(catalog.find(o=>o.name===name).id),x,y:2,elite:e,d}}function run(bs,opt={}){board=bs;return calculate({mode:'round',assumeActive:true,investmentMode:'off',...opt})}
function events(t){let sums={};for(let e of t.events)sums[e.pact]=(sums[e.pact]||0)+e.amount*e.times;return sums}
function strat(n='',a,round=6){$('strategy').value=n;command={target:a?.key,used:true,round,cool:false}}

 let checks=0;
 function check(label,bs,n,stage,pact,expected,opt={},manual=false){
   strat(n,bs[0]);
   if(manual)command.random={[profile(bs[0]).tier]:bs[0].key};
   const got=run(bs,opt).events.filter(e=>e.pact===pact&&e.stage===stage).reduce((v,e)=>v+e.amount*e.times,0);
   if(got!==expected)throw Error(label+' '+pact+' '+got+' != '+expected);
   checks++;
 }
 for(const elite of [false,true]){
   const k=elite?2:1;
   for(const pact of ['精准','远见']){
     check('对向',[u('空弦',2,elite),u('空弦',3,elite,2)],'','nextPrep',pact,12*k);
     check('背向',[u('空弦',2,elite,2),u('空弦',3,elite)],'','nextPrep',pact,6*k);
   }
   const q=[u('青枳',2,elite),u('慕斯',1),u('空弦',3)];
   check('身后',q,'','nextPrep','维多利亚',3*k);
   check('身前',q,'','nextPrep','精准',3);
   check('镜匠',[u('慕斯')],'','prepEnd','精准',Number(elite),{bench:[u('镜匠',1,elite)]});
   check('荒芜',[u('荒芜拉普兰德',2,elite),u('拉普兰德',1)],'','battle','叙拉古',elite?80:20);
   for(const stage of ['operation','nextPrep'])check('铃兰',[u('忍冬',3,elite),u('铃兰')],'御守之力',stage,'迅捷',6*k);
 }
 check('转职',[u('荒芜拉普兰德',2,true),{...u('慕斯',1),gear:['变形同构体','叙拉古正装']}],'','battle','叙拉古',80);
 check('上取整',[u('霍尔海雅',2,true),u('Mon3tr',3,true)],'','battle','精准',26);
 check('战斗精锐',[u('霍尔海雅')],'全场聚焦','battle','精准',16);
 check('休整结束',[u('慕斯')],'全场聚焦','prepEnd','维多利亚',3);
 check('下次休整',[u('空弦')],'全场聚焦','nextPrep','精准',3);
 check('苏苏洛',[{...u('帕拉斯',2,true),gear:['变形同构体','精准狙击镜']},u('空弦',3)],'强制休整','prepEnd','精准',72);
 check('铃兰投资人',[u('忍冬')],'御守之力','operation','迅捷',18,{investmentMode:'on',investmentStart:100});
 for(const gainCenter of [1,2,3,4,5,6]){
   check('华法琳',[u('慕斯')],'重点监护','battle','维多利亚',Math.ceil(gainCenter/2),{values:{gainCenter}});
 }
 check('同阶指定',[u('慕斯'),u('慕斯',3)],'重点监护','battle','维多利亚',1,{values:{gainCenter:1}},true);
 check('未激活',[u('空弦'),u('空弦',3,false,2)],'','nextPrep','精准',0,{assumeActive:false});
 strat('');
 for(const [a,b,bonus] of [[false,false,4],[false,true,6],[true,true,8]]){
   const top={...u('阿米娅',2,a,1),y:1},bottom={...u('阿米娅',2,b,3),y:3};
   const actor=u('霍尔海雅',2,true);
   const gains=()=>run([actor,top,bottom]).events.filter(e=>e.pact==='精准'&&e.stage==='battle');
   const sum=who=>gains().filter(e=>!who||e.who===who).reduce((n,e)=>n+e.times*e.amount,0);
   if(sum()!==16+bonus||sum(top)!==(a?4:2)||sum(bottom)!==(b?4:2))throw Error('阿米娅同目标叠加 '+sum());
   checks++;
   bottom.d=1;
   if(sum()!==16+(a?4:2)||sum(bottom))throw Error('阿米娅转向');
   checks++;
 }
 return checks;
 });
 assert.deepEqual(errors,[]);console.log('PASS 结算修订',checks);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
