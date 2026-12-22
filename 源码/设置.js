'use strict';
if (gameWindow) {
  const settings = imageImportDialog, check = $('checkUpdate'), status = $('updateStatus');
  const notice = $('updateNotice'), skip = $('skipVersion'), later = $('laterUpdate'), install = $('installUpdate');
  const skipKey = 'garrisonSkippedRelease';
  let tag = '', installing = false;
  $('settingsTitle').textContent = '设置';
  $('updateSettings').hidden = false;
  $('recognitionSettings').hidden = !standaloneCapture && !screenshotPack;
  settings.classList.toggle('settings-only', $('recognitionSettings').hidden);
  $('openSettings').hidden = false;
  $('openSettings').onclick = () => {
    if (settings.open) return;
    if (!$('recognitionSettings').hidden) printScreenshotDraft();
    settings.showModal();
    gameWindow.postMessage('garrison.update.version');
  };
  check.onclick = () => {
    check.disabled = true;
    status.textContent = '正在检查更新…';
    gameWindow.postMessage('garrison.update.check');
  };
  function displayNotes(raw) {
    const clean = (raw || '').replace(/<!--[\s\S]*?-->/g,'').split(/\n\s*(?:#+\s*)?(?:下载与更新|下载方式|安装说明|Downloads?)\s*(?:\n|$)/i)[0];
    const lines = clean.split(/\r?\n/).map(line=>line.trim().replace(/^#{1,6}\s*/,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*|`/g,'')).filter(Boolean);
    const area = $('noticeNotes');
    area.replaceChildren();
    for(const line of lines){
      const p=document.createElement('p');
      p.textContent=line.replace(/^[-*+]\s+/,'• ');
      area.append(p);
    }
    if (!lines.length) area.textContent='暂时无法读取更新说明，可点击「查看发布页」了解详情。';
    area.scrollTop=0;
  }
  function showUpdate(data) {
    if(!/^v\d+\.\d+\.\d+$/.test(data.tag))return;
    if(data.automatic){
      try { if(localStorage.getItem(skipKey)===data.tag)return; } catch {}
    }
    tag=data.tag;
    $('noticeTag').textContent=tag;
    $('noticeVersions').textContent='当前版本 v'+data.version+'  →  '+tag;
    $('noticeLink').href='https://github.com/skaidd/garrison-calculator/releases/tag/'+tag;
    displayNotes(data.notes);
    $('noticeProgress').textContent='更新完成后将自动重启，当前试阵可能丢失。';
    if(!notice.open)notice.showModal();
  }
  skip.onclick=()=>{
    try { localStorage.setItem(skipKey,tag); } catch {
      $('noticeProgress').textContent='无法保存跳过记录，请选择稍后提醒。';return;
    }
    notice.close();
  };
  later.onclick=()=>notice.close();
  notice.oncancel=e=>{if(installing)e.preventDefault()};
  install.onclick=()=>{
    if(!tag||installing)return;
    installing=true;
    check.disabled=skip.disabled=later.disabled=install.disabled=true;
    $('noticeProgress').textContent='正在准备下载…';
    gameWindow.postMessage('garrison.update.install:'+tag);
  };
  gameWindow.addEventListener('message', ({data}) => {
    if (data?.type !== 'garrison.update') return;
    if (data.version) $('appVersion').textContent = '当前版本 v' + data.version;
    check.disabled=!!data.busy;
    if(data.status)status.textContent=data.status;
    if(installing && data.status){
      $('noticeProgress').textContent=data.status;
      if(!data.busy)installing=skip.disabled=later.disabled=install.disabled=false;
    }
    if(data.tag)showUpdate(data);
  });
  gameWindow.postMessage('garrison.update.startup');
}

if (!gameWindow) {
  $('openSettings').hidden=false;
  $('openSettings').onclick=()=>{
    $('settingsTitle').textContent='设置';
    $('recognitionSettings').hidden=!screenshotPack;
    imageImportDialog.classList.toggle('settings-only',!screenshotPack);
    if(!imageImportDialog.open)imageImportDialog.showModal();
  };
}

if(gameWindow){
 const pin=$('pinWindow'),small=$('miniWindow');
 pin.hidden=small.hidden=false;
 pin.onclick=()=>gameWindow.postMessage('window.pin');
 small.onclick=()=>{if(!pending)gameWindow.postMessage('window.mini')};
 gameWindow.addEventListener('message',e=>{
  if(!/^window\.state:[01]{2}$/.test(e.data))return;
  const mini=e.data.endsWith('10')||e.data.endsWith('11'), pinned=e.data.endsWith('1');
  document.body.classList.toggle('miniMode',mini);
  small.textContent=mini?'恢复':'小窗';pin.setAttribute('aria-pressed',pinned);
  pin.title=pinned?'取消置顶':'窗口置顶';
  pin.setAttribute('aria-label',pin.title);
  for(const b of document.querySelectorAll('[data-trial]'))b.tabIndex=mini?-1:0;
  if(!mini)clearSmallAction();if(mini){syncFormation();window.scrollTo(0,0)}
 });
 $('miniRead').hidden=$('openImageImport').hidden;
 $('miniRead').onclick=()=>$('openImageImport').click();
 $('miniUndo').onclick=()=>$('boardUndo').click();
 const formation=document.createElement('section');
 formation.id='smallFormation';
 $('trialBar').before(formation);
 // 小窗与主棋盘共用落点校验、换位方案和撤回记录。
 let held=null,turnMenu=null;
 const editable=()=>document.body.classList.contains('miniMode')&&!pending&&!capturePending;
 function clearSmallAction(){
  turnMenu?.remove();turnMenu=null;
  if(!held)return;
  const {id,origin,ghost,target}=held;
  held=null;
  origin.classList.remove('lifting');
  target?.classList.remove('allowed','blocked');
  ghost?.remove();
  if(formation.hasPointerCapture(id))formation.releasePointerCapture(id);
 }
 function hit(e){
  return document.elementFromPoint(e.clientX,e.clientY)?.closest('#smallFormation .sq');
 }
 formation.onpointerdown=e=>{
  if(!editable()||held||e.button!==0||!e.isPrimary||e.target.closest('button'))return;
  const origin=e.target.closest('.occupied');
  if(!origin)return;
  const unit=atTile(origin);
  if(!unit)return;
  e.preventDefault();
  held={origin,unit,id:e.pointerId,x:e.clientX,y:e.clientY};
  formation.setPointerCapture(e.pointerId);
 };
 formation.onpointermove=e=>{
  if(!held||held.id!==e.pointerId)return;
  if(!held.ghost){
   if(Math.hypot(e.clientX-held.x,e.clientY-held.y)<4)return;
   const ghost=held.ghost=document.createElement('div');
   ghost.id='smallGhost';
   ghost.innerHTML=face(profile(held.unit));
   formation.append(ghost);
   held.origin.classList.add('lifting');
  }
  held.ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';
  const target=hit(e);
  if(target===held.target)return;
  held.target?.classList.remove('allowed','blocked');
  held.target=target;
  if(target&&target!==held.origin)target.classList.add(moveBlockReason(held.unit,target)?'blocked':'allowed');
 };
 formation.onpointerup=e=>{
  if(!held||held.id!==e.pointerId)return;
  const {unit,origin,ghost}=held,target=hit(e);
  clearSmallAction();
  if(!ghost||!target||target===origin||!editable()||!board.includes(unit))return;
  const reason=moveBlockReason(unit,target);
  if(reason){$('miniStatus').textContent=reason;$('miniStatus').title=reason;return}
  if(Number.isInteger(unit.d))return place(unit,target,true);
  // 保留识别后尚未确认的朝向，避免进入仅主窗口可见的选向步骤。
  const plan=planMove(unit,target);
  if(!plan)return;
  board=plan.units;command=plan.nextCommand;selected=plan.unit;candidate=null;refresh();
 };
 formation.onlostpointercapture=formation.onpointercancel=clearSmallAction;
 formation.onclick=e=>{
  const arrow=e.target.closest('.smallTurn');
  if(!arrow||!editable())return;
  const unit=atTile(arrow.closest('.sq'));
  if(!unit)return;
  clearSmallAction();
  const menu=turnMenu=document.createElement('div');
  menu.id='smallDirections';
  const choices=unit.facing==='left-or-down'?[2,1]:[2,3,1,0];
  for(const d of choices){
   const btn=document.createElement('button');
   btn.textContent=arrows[d];btn.dataset.facing=d;
   btn.setAttribute('aria-label','朝'+['右','下','左','上'][d]);
   btn.setAttribute('aria-pressed',unit.d===d);
   btn.onclick=()=>{
    clearSmallAction();
    if(!editable()||!board.includes(unit)||unit.d===d)return;
    unit.d=d;unit.facing=null;selected=unit;candidate=null;refresh();
   };
   menu.append(btn);
  }
  formation.append(menu);
  const r=arrow.getBoundingClientRect();
  menu.style.left=Math.max(5,Math.min(innerWidth-menu.offsetWidth-5,r.left+r.width/2-menu.offsetWidth/2))+'px';
  menu.style.top=(r.bottom+5+menu.offsetHeight<innerHeight?r.bottom+5:r.top-menu.offsetHeight-5)+'px';
  menu.querySelector('button').focus({preventScroll:true});
 };
 document.addEventListener('pointerdown',e=>{if(turnMenu&&!turnMenu.contains(e.target))clearSmallAction()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')clearSmallAction()});
 window.addEventListener('blur',clearSmallAction);
 window.addEventListener('resize',clearSmallAction);

 function syncFormation(){ clearSmallAction();
  if(!document.body.classList.contains('miniMode'))return;
  const map=BattlefieldMaps.get(currentMapId);
  const cols=rows[0].length;
  let grid='<i></i>'+Array.from(rows[0],(_,i)=>'<i>'+String.fromCharCode(65+i)+'</i>').join('');
  rows.forEach((row,y)=>{
   grid+='<i>'+(y+1)+'</i>';
   Array.from(row,(code,x)=>{
    const u=board.find(a=>a.x===x&&a.y===y),meta=BattlefieldMaps.tileMeta(code);
    const text=u?named(u)+' '+(arrows[u.d]||'待定'):meta.label;
    const content=u?face(profile(u))+(effectiveElite(u)?'<b class="rank">精</b>':'')+'<button class="smallTurn" aria-label="调整'+esc(named(u))+'朝向" title="调整朝向">'+(arrows[u.d]||'?')+'</button>':esc(meta.mark||'');
    grid+='<span data-x="'+x+'" data-y="'+y+'" class="sq '+meta.kind+(u?' occupied':'')+'" title="'+String.fromCharCode(65+x)+(y+1)+' '+esc(text)+'">'+content+'</span>';
   });
  });
  formation.innerHTML='<div><b>当前阵容</b><span>'+esc(map.name)+(mapMirrored?' · 镜像':'')+'　'+board.length+' 人</span></div><div class="smallGrid" style="--cols:'+cols+';--rows:'+rows.length+'">'+grid+'</div>';
 }
 new MutationObserver(syncFormation).observe($('board'),{childList:true});

 const phase=document.createElement('button');
 phase.id='miniPhase';
 phase.title='切换全回合与仅战斗';
 phase.onclick=()=>$('trialPhase').click();
 $('miniRead').before(phase);
 const sync=()=>{
  $('miniUndo').disabled=$('boardUndo').disabled;
  $('miniRead').disabled=$('openImageImport').disabled;
  phase.textContent=$('trialPhase').value==='round'?'全回合 ⇄':'仅战斗 ⇄';
  phase.disabled=$('trialPhase').disabled||!!pending;
  const status=$('miniStatus'),capture=$('boardCaptureStatus');
  status.textContent=(!capture.hidden&&capture.textContent)||board.length+' 人 · '+$('trialMode').textContent+'　增减与上次对比';
  status.title=status.textContent;
 };
 const watch=new MutationObserver(sync);
 for(const id of ['boardUndo','openImageImport','boardCaptureStatus','trialPhase','trialMode','miniWindow'])watch.observe($(id),{attributes:true,childList:true});
 sync();
}
