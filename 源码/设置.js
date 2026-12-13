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
