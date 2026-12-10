'use strict';
if (gameWindow) {
  const settings = imageImportDialog, proxy = $('updateProxy'), check = $('checkUpdate'), status = $('updateStatus');
  try { proxy.value = localStorage.getItem('garrisonUpdateProxy') || ''; } catch {}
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
  proxy.onchange = () => {
    try { localStorage.setItem('garrisonUpdateProxy', proxy.value.trim()); } catch {}
  };
  check.onclick = () => {
    check.disabled = proxy.disabled = true;
    status.textContent = '正在检查更新…';
    gameWindow.postMessage('garrison.update.check:' + proxy.value.trim());
  };
  gameWindow.addEventListener('message', ({data}) => {
    if (data?.type !== 'garrison.update') return;
    if (data.version) $('appVersion').textContent = '当前版本 v' + data.version;
    if (data.status) {
      status.textContent = data.status;
      check.disabled = proxy.disabled = data.busy;
    }
  });
}
