'use strict';

const screenshotSize = [1662, 978];
const screenshotDirections = ['右', '下', '左', '上'];
const imageImportCanvas = $('imageImportCanvas');
const imageImportDialog = $('imageImport');
const imageImportDraft = { cells: new Map() };
let imageImportJob = 0;

function screenshotProjection(points) {
  const [a, b, c, d] = points;
  if (points.some(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % 4];
    const [tx, ty] = points[(i + 2) % 4];
    return (nx - x) * (ty - ny) - (ny - y) * (tx - nx) <= 0;
  })) throw new Error('请沿棋盘边缘依次选择左上、右上、右下、左下四点。');
  const dx = b[0] - c[0], dy = b[1] - c[1];
  const ex = d[0] - c[0], ey = d[1] - c[1];
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1];
  const det = dx * ey - ex * dy;
  if (Math.abs(det) < 1) throw new Error('请沿棋盘边缘依次选择左上、右上、右下、左下四点。');
  const g = (sx * ey - ex * sy) / det, h = (dx * sy - sx * dy) / det;
  if (1 + g <= 0 || 1 + h <= 0 || 1 + g + h <= 0) {
    throw new Error('四个角点需要围成顺时针四边形。');
  }
  return (x, y) => {
    const u = x / 8, v = y / 5, w = 1 + g * u + h * v;
    return [
      (a[0] + ((1 + g) * b[0] - a[0]) * u + ((1 + h) * d[0] - a[0]) * v) / w,
      (a[1] + ((1 + g) * b[1] - a[1]) * u + ((1 + h) * d[1] - a[1]) * v) / w,
    ];
  };
}

function imageBytes(base64) {
  return Uint8Array.from(atob(base64), byte => byte.charCodeAt(0));
}

function sampleImage(image, x, y, channel) {
  x = Math.floor(x);
  y = Math.floor(y);
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return 0;
  return image.data[4 * (y * image.width + x) + channel];
}

function patchError(image, stamp, box, stride = 1) {
  const [left, top, right, bottom] = box;
  const [width, height] = stamp.size;
  const expected = stamp.bytes ??= imageBytes(stamp.rgb);
  let error = 0, count = 0;
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const px = left + (x + 0.5) * (right - left) / width;
      const py = top + (y + 0.5) * (bottom - top) / height;
      const at = (y * width + x) * 3;
      for (let c = 0; c < 3; c++) error += Math.abs(expected[at + c] - sampleImage(image, px, py, c));
      count += 3;
    }
  }
  return error / count;
}

function sourceFrame(bitmap, pack) {
  const context = imageImportCanvas.getContext('2d', { willReadFrequently: true });
  const [width, height] = screenshotSize;
  const full = [0, 0, width, height];
  const variants = [full, ...pack.maps.map(map => map.client)];
  const getFrame = ([x, y, r, b]) => {
    context.clearRect(0, 0, width, height);
    context.drawImage(bitmap, x, y, r - x, b - y);
    return context.getImageData(0, 0, width, height);
  };
  const rated = variants.flatMap(rect => {
    const image = getFrame(rect);
    return pack.maps.map(map => {
      const score = map.terrain.reduce((total, marker) => total + patchError(image, marker, marker.box), 0) / map.terrain.length;
      return { rect, score, map };
    });
  }).sort((a, b) => a.score - b.score);
  const best = rated[0];
  const other = rated.find(result => result.map !== best.map);
  const map = best.score < 22 && (other?.score ?? Infinity) - best.score > 6 ? best.map : null;
  return { image: getFrame(map ? best.rect : full), map };
}

function chessBadge(image, ranks, size, foot, tileWidth, tileHeight, threshold) {
  const [fx, fy] = foot;
  const [width, height] = size.map(value => value * tileWidth);
  let best = { error: Infinity };
  for (const rank of ranks) {
    for (let dx = -10; dx <= 10; dx += 2) {
      for (let dy = -10; dy <= 10; dy += 2) {
        const x = Math.round(fx - tileWidth * 0.57) + dx;
        const y = Math.round(fy - tileHeight * 1.39) + dy;
        const rect = [x - width / 2, y - height / 2, x + width / 2, y + height / 2];
        const error = patchError(image, rank, rect, 2);
        if (error < best.error) best = { rank: rank.name, error, x, y };
      }
    }
  }
  return best.error < threshold ? best : null;
}

function spriteDetails(sprite) {
  if (sprite.points) return sprite.points;
  const data = imageBytes(sprite.rgba);
  const points = [];
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 20; x++) {
      const i = (20 * y + x) * 4;
      if (data[i + 3] > 235) points.push([(x + 0.5) / 20 - 0.5, (y + 0.5) / 20 - 1, data[i], data[i + 1], data[i + 2]]);
    }
  }
  sprite.points = points;
  return points;
}

function rankSprites(image, pack, badge, foot, tileWidth, map) {
  const byOperator = new Map();
  const sprites = pack.sprites.filter(sprite => sprite.tiers.includes(badge.rank));
  const scales = map?.spriteScales ?? [0.94, 1.07, 1.20];
  const aspect = map?.spriteAspect ?? 1;
  const verticalShifts = map?.spriteVerticalShifts ?? [-7, 0, 7];
  for (const sprite of sprites) {
    const points = spriteDetails(sprite);
    if (points.length < 12) continue;
    const estimatedX = badge.x + tileWidth * 0.45;
    let best = Infinity;
    for (const scale of scales) {
      const height = tileWidth * scale, width = height * sprite.aspect * aspect;
      for (const xOffset of [-7, 0, 7]) {
        for (const yOffset of verticalShifts) {
          for (const mirror of [-1, 1]) {
            let error = 0, count = 0;
            for (let i = 0; i < points.length; i += 2) {
              const [dx, dy, r, g, b] = points[i];
              const x = estimatedX + xOffset + mirror * dx * width;
              const y = foot[1] + 0.12 * tileWidth + yOffset + dy * height;
              error += Math.abs(r - sampleImage(image, x, y, 0));
              error += Math.abs(g - sampleImage(image, x, y, 1));
              error += Math.abs(b - sampleImage(image, x, y, 2));
              count += 3;
            }
            best = Math.min(best, error / count);
          }
        }
      }
    }
    if (best < (byOperator.get(sprite.id)?.error ?? Infinity)) {
      byOperator.set(sprite.id, { id: sprite.id, name: sprite.name, error: best });
    }
  }
  // A client crop can anchor an identity when Spine poses and in-game poses differ.
  const calibrated = new Map();
  for (const stamp of pack.fieldAppearances) {
    if (stamp.rank !== badge.rank) continue;
    const scale = tileWidth / 93;
    for (let dx = -4; dx <= 4; dx++) {
      for (let dy = -4; dy <= 4; dy++) {
        const rect = stamp.offset.map((value, i) => value * scale
          + (i % 2 ? badge.y + dy : badge.x + dx));
        const error = patchError(image, stamp, rect);
        if (stamp.facing) {
          if (!calibrated.has(stamp.id)) calibrated.set(stamp.id, new Map());
          const scores = calibrated.get(stamp.id);
          scores.set(stamp.facing, Math.min(error, scores.get(stamp.facing) ?? Infinity));
        }
        if (error < 24 && error < (byOperator.get(stamp.id)?.error ?? Infinity)) {
          byOperator.set(stamp.id, { id: stamp.id, name: stamp.name, error });
        }
      }
    }
  }
  return [...byOperator.values()].sort((a, b) => a.error - b.error).slice(0, 3)
    .map(match => {
      const [best, other] = [...calibrated.get(match.id) ?? []].sort((a, b) => a[1] - b[1]);
      const facing = best && best[1] < 26 && (other?.[1] ?? Infinity) - best[1] >= 6 ? best[0] : null;
      return { ...match, facing };
    });
}

function inspectScreenshotCells(image, pack, project, map = null) {
  const occupied = [];
  const ranks = map?.ranks ?? pack.ranks;
  const size = map?.badgeSize ?? [0.29, 0.29];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 8; x++) {
      if (map?.blockedCells?.includes(x + ',' + y)) continue;
      const foot = project(x + 0.54, y + 0.77);
      const width = project(x + 1, y + 0.77)[0] - project(x, y + 0.77)[0];
      const height = project(x + 0.54, y + 1)[1] - project(x + 0.54, y)[1];
      const badge = chessBadge(image, ranks, size, foot, width, height, map?.rankError ?? 12);
      if (badge) occupied.push({ x, y, foot, width, badge });
    }
  }
  const cells = [];
  const used = [];
  for (const hit of occupied.sort((a, b) => a.badge.error - b.badge.error)) {
    if (used.some(badge => Math.hypot(badge.x - hit.badge.x, badge.y - hit.badge.y) < 20)) continue;
    used.push(hit.badge);
    const matches = rankSprites(image, pack, hit.badge, hit.foot, hit.width, map);
    const [first, second] = matches;
    const certain = first && first.error < 45 && (second?.error ?? Infinity) - first.error >= 5;
    const id = certain && byId.has(first.id) ? first.id : '';
    const facing = id ? first.facing ?? FacingRecognition.detect(byId.get(id).name, hit.badge.rank, image,
      hit.badge.x + hit.width * 0.45, hit.foot[1] + 0.12 * hit.width, hit.width, map?.spriteAspect ?? 1) : null;
    cells.push({ x: hit.x, y: hit.y, rank: hit.badge.rank, matches,
      id, elite: null, direction: FacingRecognition.toDirection(facing), facing });
  }
  return cells;
}

function screenshotAlliances(image, pack, map) {
  const readings = [];
  if (map?.allianceSamples) {
    for (const { icon, layers } of map.allianceSamples) {
      if (patchError(image, icon, icon.box) > 20) continue;
      readings.push({
        name: icon.name, state: '',
        layers: layers && patchError(image, layers, layers.box) < 19 ? layers.name : null,
      });
    }
    return readings;
  }
  for (const icon of pack.allianceIcons) {
    const [left, top, right, bottom] = icon.box;
    let best = { error: Infinity };
    for (let x = 475; x <= 1150; x += 2) {
      for (const dy of [-3, 0, 3]) {
        const rect = [x, top + dy, x + right - left, bottom + dy];
        const error = patchError(image, icon, rect, 2);
        if (error < best.error) best = { x, dy, error };
      }
    }
    if (best.error >= 20) continue;
    const x = best.x + (right - left) / 2;
    let zeroError = Infinity;
    for (const zero of pack.zero) {
      for (let dx = -4; dx <= 4; dx++) {
        for (let dy = -3; dy <= 3; dy++) {
          zeroError = Math.min(zeroError, patchError(image, zero, [
            x + dx - 6, 162 + best.dy + dy, x + dx + 6, 176 + best.dy + dy,
          ]));
        }
      }
    }
    readings.push({ name: icon.name, layers: zeroError < 21 ? 0 : null, state: '' });
  }
  return readings;
}

function drawScreenshot() {
  const { image, project, corners, focus, cells } = imageImportDraft;
  if (!image) return;
  const ctx = imageImportCanvas.getContext('2d');
  ctx.putImageData(image, 0, 0);
  if (project) {
    const chosen = cells.get(focus);
    const preview = chosen?.id && chosen.direction !== null
      ? new Set(range({ ...chosen, key: -1 }, chosen.direction).map(point => point.join(','))) : new Set();
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 8; x++) {
        const id = x + ',' + y;
        const cell = imageImportDraft.cells.get(id);
        ctx.beginPath();
        ctx.moveTo(...project(x, y));
        for (const [px, py] of [[x + 1, y], [x + 1, y + 1], [x, y + 1]]) ctx.lineTo(...project(px, py));
        ctx.closePath();
        ctx.strokeStyle = cell || focus === id ? '#70d9ff' : '#add9ee86';
        ctx.lineWidth = focus === id ? 4 : 2;
        if (cell || preview.has(id)) {
          ctx.fillStyle = cell ? '#2386b846' : '#77d4e84f';
          ctx.fill();
        }
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = '#8be4ff';
  for (const [x, y] of corners ?? []) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function printScreenshotDraft() {
  const { cells, focus, project, readings, standalone, skin } = imageImportDraft;
  const positioned = Boolean(project || standalone);
  imageImportCanvas.hidden = !imageImportDraft.image;
  $('standaloneTheme').hidden = !standalone && !skin;
  $('standaloneTheme').textContent = skin ? '游戏界面：' + skin.label : '游戏界面皮肤待确认';
  $('imageImportGrid').hidden = !positioned;
  if (positioned) {
    $('imageImportGrid').innerHTML = Array.from({ length: 40 }, (_, i) => {
      const x = i % 8, y = Math.floor(i / 8), key = x + ',' + y;
      const cell = cells.get(key);
      const label = String.fromCharCode(65 + x) + (y + 1);
      const name = cell?.id ? byId.get(cell.id).name : cell ? '待确认' : '';
      return '<button type="button" data-shot-cell="' + key + '" aria-pressed="' + (focus === key) + '">'
        + '<small>' + label + '</small>' + (name ? '<span>' + esc(name) + '</span>' : '') + '</button>';
    }).join('');
  }
  const cell = cells.get(focus);
  $('imageImportUnit').innerHTML = cell ? screenshotUnitControls(cell) : focus
    ? '<button type="button" data-shot-add>在此格添加干员</button>' : '';
  $('imageImportApply').disabled = !positioned || !cells.size || cells.size > maxBoardUnits
    || !$('imageImportBenchConfirmed').checked
    || [...cells.values()].some(unit => !unit.id || unit.elite === null || unit.direction === null)
    || (readings ?? []).some(row => row.name === '助力' && row.state === 'on' && !row.tier);
  $('imageImportPlace').disabled = !positioned || !cells.size || cells.size > maxBoardUnits;
  $('imageImportCounts').textContent = positioned ? cells.size + ' 个待导入格 · '
    + [...cells.values()].filter(unit => !unit.id || unit.elite === null || unit.direction === null).length + ' 个待校对'
    + (cells.size > maxBoardUnits ? ' · 请移除疑似误检格，场上最多 '+maxBoardUnits+' 人' : '') : '';
  $('imageImportMap').textContent = positioned ? '导入至手选地图 · ' + BattlefieldMaps.get(currentMapId).name + (mapMirrored ? '（镜像）' : '') : '';
  $('imageImportCalibrate').disabled = !imageImportDraft.image;
  $('imageImportOrdinary').disabled = ![...cells.values()].some(unit => unit.id && unit.elite === null);
  $('imageImportPacts').hidden = !imageImportDraft.image && !standalone;
  $('imageImportPactsList').innerHTML = (readings ?? []).map(reading =>
    '<div class="controls"><b>' + esc(reading.name) + '</b><label>起始层数 <input type="number" min="0" step="1" data-shot-layers="'
    + esc(reading.name) + '" value="' + (reading.layers ?? '') + '"></label><label>激活 <select data-shot-pact-state="'
    + esc(reading.name) + '">' + opt('', '未知', !reading.state) + opt('on', '已激活', reading.state === 'on')
    + opt('off', '未激活', reading.state === 'off') + '</select></label>'
    + (GARRISON_ALLIANCES[reading.name].thresholds.length > 1
      ? '<label>档位 <select data-shot-tier="' + esc(reading.name) + '">' + opt('', '未知', !reading.tier)
        + GARRISON_ALLIANCES[reading.name].thresholds.map((_, i) => opt(i + 1, (i + 1) + ' 档', reading.tier === i + 1)).join('')
        + '</select></label>' : '') + '</div>').join('');
  drawScreenshot();
}

function advanceScreenshotReview() {
  const { cells, focus } = imageImportDraft;
  const current = cells.get(focus);
  if (current && (!current.id || current.elite === null || current.direction === null)) return;
  for (const [key, unit] of cells) {
    if (!unit.id || unit.elite === null || unit.direction === null) {
      imageImportDraft.focus = key;
      break;
    }
  }
}

function screenshotUnitControls(cell) {
  const name = cell.id ? byId.get(cell.id).name : '待确认干员';
  const matches = cell.matches.map(match => byId.has(match.id)
    ? '<button type="button" data-shot-operator="' + esc(match.id) + '">' + face(byId.get(match.id)) + esc(match.name) + '</button>'
    : '<span>' + esc(match.name) + '（补位身份待接入）</span>');
  const options = cell.facing === 'left-or-down' ? [2, 1] : [0, 1, 2, 3];
  const direction = options.map(i => '<button type="button" data-shot-direction="' + i
    + '" aria-pressed="' + (cell.direction === i) + '">朝' + screenshotDirections[i] + '</button>').join('');
  return '<strong>' + esc(name) + '</strong><div class="shot-candidates">' + matches.join('') + '</div>'
    + '<div class="controls"><label>干员 <select data-shot-manual>' + opt('', '选择干员', !cell.id) + catalog.map(o => opt(o.id, o.name, o.id === cell.id)).join('') + '</select></label>'
    + '<label>精锐 <select data-shot-elite>' + opt('', '待确认', cell.elite === null) + opt('normal', '普通', cell.elite === false)
    + opt('elite', '精锐', cell.elite === true) + '</select></label>'
    + '<button type="button" data-shot-remove>标为空格</button></div><div class="controls">' + direction + '</div>'
    + '<p class="muted">需要计算方向相关叠层时，可按游戏里的实际朝向手动选择。</p>';
}

function detectScreenshotGrid(corners) {
  const project = screenshotProjection(corners);
  const hits = inspectScreenshotCells(imageImportDraft.image, screenshotPack, project, imageImportDraft.map);
  imageImportDraft.project = project;
  imageImportDraft.cells = new Map(hits.map(cell => [cell.x + ',' + cell.y, cell]));
  imageImportDraft.focus = imageImportDraft.cells.keys().next().value;
  $('imageImportStatus').textContent = '请对照截图校对识别结果。点格子可以修正或补上干员。';
  printScreenshotDraft();
}

async function readScreenshot(file) {
  const job = ++imageImportJob;
  $('imageImportStatus').textContent = '正在读取截图…';
  if (!screenshotPack) {
    $('imageImportStatus').textContent = '当前构建未包含本地识别数据，请使用截图导入预览版。';
    return;
  }
  if (file.size > 25 * 1024 * 1024 || !/^image\/(png|jpeg|webp|bmp)$/.test(file.type)) {
    $('imageImportStatus').textContent = '请选择不超过 25 MB 的 PNG、JPEG、WebP 或 BMP 截图。';
    return;
  }
  $('imageImportApply').disabled = true;
  $('imageImportPlace').disabled = true;
  try {
    const bitmap = await createImageBitmap(file);
    let frame;
    try {
      if (job !== imageImportJob) return;
      if (bitmap.width < 640 || bitmap.height < 360 || bitmap.width * bitmap.height > 32000000) {
        throw new Error('请使用完整游戏窗口截图。');
      }
      frame = sourceFrame(bitmap, screenshotPack);
    } finally { bitmap.close(); }
    Object.assign(imageImportDraft, {
      image: frame.image, corners: [], project: null, focus: null, map: frame.map, standalone: false, skin: null,
      cells: new Map(), readings: screenshotAlliances(frame.image, screenshotPack, frame.map),
    });
    const emptyBench = frame.map?.emptyBench?.every(marker => patchError(frame.image, marker, marker.box) < 11);
    $('imageImportBench').value = '';
    $('imageImportBenchConfirmed').checked = emptyBench;
    $('imageImportBenchStatus').textContent = emptyBench ? '整备区与空区参考匹配。' : '请按原图校对整备区后勾选确认。';
    $('imageImportPacts').open = !emptyBench;
    if (frame.map) {
      detectScreenshotGrid(frame.map.corners);
      return true;
    } else {
      $('imageImportStatus').textContent = '未识别出地图。可依次点选连续 8×5 格区域的左上、右上、右下、左下外角。';
      printScreenshotDraft();
    }
  } catch (error) {
    if (job === imageImportJob) {
      $('imageImportStatus').textContent = '导入失败。' + error.message;
      printScreenshotDraft();
    }
  }
}

const screenshotPack = globalThis.GARRISON_SCREENSHOT_DATA;
const gameWindow = location.hostname === 'garrison-calculator.local' ? globalThis.chrome?.webview : null;
const standaloneCapture = Boolean(gameWindow && globalThis.garrisonStandaloneCapture);
let capturePending = false;
let captureDirect = false;
let captureJob = 0;

function showBoardCaptureStatus(message) {
  $('boardCaptureStatus').textContent = message;
  $('boardCaptureStatus').hidden = !message;
}

function placeRecognizedScreenshot(automatic = false) {
  if (pending) {
    $('imageImportStatus').textContent = '请先完成当前摆位，再重新识别。';
    return false;
  }
  const cells = [...imageImportDraft.cells.values()];
  const recognized = cells.filter(unit => unit.id);
  if ((!imageImportDraft.project && !imageImportDraft.standalone) || !recognized.length || cells.length > maxBoardUnits) {
    $('imageImportStatus').textContent = cells.length > maxBoardUnits
      ? '发现超过 '+maxBoardUnits+' 个候选格，已保留当前阵容。' : '没有确认到场上干员，已保留当前阵容。';
    return false;
  }
  if (!automatic && board.length && !confirm('将截图阵容替换到地图上？')) return false;
  applyScreenshotLineup(recognized, $('imageImportBench').value.trim());
  const omitted = cells.length - recognized.length;
  const directed = recognized.filter(unit => unit.direction !== null).length;
  showBoardCaptureStatus([
    '已导入阵容，可撤回。',
    automatic ? '本次识别已自动调整 ' + directed + ' / ' + recognized.length + ' 名干员的朝向。' : '',
    omitted ? '有 ' + omitted + ' 格未能确认干员身份。' : '',
  ].filter(Boolean).join(' '));
  return true;
}

function requestGameRecognition(source = $('standaloneCaptureSource').value, direct = false) {
  if (!gameWindow || capturePending) return;
  capturePending = true;
  captureDirect = direct;
  captureJob = ++imageImportJob;
  $('imageImportApply').disabled = true;
  $('imageImportPlace').disabled = true;
  $('imageImportRetry').disabled = true;
  $('imageImportStatus').textContent = '正在识别游戏棋盘…';
  $('openImageImport').disabled = true;
  $('standaloneCaptureImage').disabled = true;
  if (direct) showBoardCaptureStatus($('imageImportStatus').textContent);
  $('standaloneTheme').hidden = true;
  gameWindow.postMessage(standaloneCapture ? 'garrison.capture.v1:' + source : 'capture-game-window');
}

gameWindow?.addEventListener('message', async event => {
  const standaloneReply = standaloneCapture && event.data?.type === 'garrison.capture-result.v1';
  const legacyReply = !standaloneCapture && typeof event.data === 'string'
    && /^game-capture-(ok|error):/.test(event.data);
  if (!capturePending || (!standaloneReply && !legacyReply)) return;
  const direct = captureDirect;
  let placed = false;
  try {
    if (captureJob !== imageImportJob || (!direct && !imageImportDialog.open)) return;
    if (standaloneReply) {
      if (event.data.error && event.data.fallbackFrame && screenshotPack) {
        const raw = imageBytes(event.data.fallbackFrame);
        const format = raw[0] === 137 ? 'png' : 'jpeg';
        const mapFound = await readScreenshot(new Blob([raw], { type: 'image/' + format }));
        if (!direct && !imageImportDialog.open) return;
        imageImportDraft.skin = CaptureFieldAdapter.parseTheme(event.data.uiTheme);
        if (mapFound) {
          $('imageImportStatus').textContent = '已用本地识别补读站位，请核对。';
          printScreenshotDraft();
          placed = placeRecognizedScreenshot(true);
        } else if (!imageImportDraft.image) {
          $('imageImportStatus').textContent = event.data.error;
        }
        return;
      }
      const snapshot = CaptureFieldAdapter.parse(event.data, catalog, bondNames, new Set(items.keys()), {
        '阿米娅(医疗)': 'char_1037_amiya3', '暴躁铁皮': 'special_ironhide',
      });
      if (!snapshot.units.length) throw new Error('未确认场上干员，当前棋盘已保留。');
      const cells = new Map(snapshot.units.map(unit => [unit.x + ',' + unit.y, {
        ...unit, direction: FacingRecognition.toDirection(unit.facing),
        matches: unit.choices.map(id => ({ id, name: byId.get(id).name })),
      }]));
      const readings = Object.entries(snapshot.covenants).map(([name, value]) => ({
        name, layers: value.layers, state: value.level > 0 ? 'on' : 'off', tier: value.level,
      }));
      Object.assign(imageImportDraft, {
        image: null, project: null, corners: [], focus: cells.keys().next().value,
        standalone: true, skin: snapshot.skin, cells, readings,
        map: { name: snapshot.mapId ? '游戏地图 · ' + snapshot.mapId : '游戏地图待确认' },
      });
      const uncertainBench = snapshot.bench.some(unit => !unit.id);
      $('imageImportBench').value = snapshot.bench.filter(unit => unit.id).map(unit => byId.get(unit.id).name+(unit.elite===true?'(精锐)':'')).join('、');
      $('imageImportBenchConfirmed').checked = !uncertainBench;
      $('imageImportBenchStatus').textContent = uncertainBench ? '整备区有待确认干员。' : '整备区已读取，可对照游戏核对。';
      $('imageImportStatus').textContent = snapshot.warnings.join('；') || '已识别站位，朝向可稍后手动校对。';
      $('imageImportPacts').open = uncertainBench;
      printScreenshotDraft();
      placed = placeRecognizedScreenshot(true);
    } else {
      const separator = event.data.indexOf(':');
      const data = event.data.slice(separator + 1);
      if (event.data.startsWith('game-capture-error:')) {
        $('imageImportStatus').textContent = data;
      } else {
        const mapFound = await readScreenshot(new Blob([imageBytes(data)], { type: 'image/png' }));
        if (mapFound && (direct || imageImportDialog.open)) placed = placeRecognizedScreenshot(true);
      }
    }
  } catch (error) {
    $('imageImportStatus').textContent = error.message || '没有收到有效的游戏画面，请重新识别。';
  } finally {
    capturePending = false;
    $('imageImportRetry').disabled = false;
    $('openImageImport').disabled = false;
    $('standaloneCaptureImage').disabled = false;
    if (direct && !placed) showBoardCaptureStatus($('imageImportStatus').textContent);
  }
});

$('openImageImport').onclick = () => {
  if (pending || capturePending) return;
  if (gameWindow) requestGameRecognition(undefined, true);
  else imageImportDialog.showModal();
};
if (gameWindow) $('openImageImport').title = '点击识别，游戏来源可在右上角设置中调整';
$('openImageImport').hidden = !screenshotPack && !standaloneCapture;
$('openImageImport').textContent = gameWindow ? '识别' : '导入截图';
$('standaloneCaptureOptions').hidden = !standaloneCapture;
$('imageImportFileLabel').hidden = !screenshotPack;
$('imageImportCalibrate').hidden = !screenshotPack;
try {
  const source = localStorage.getItem('garrisonCaptureSource');
  if (['auto', 'pc', 'mumu'].includes(source)) $('standaloneCaptureSource').value = source;
} catch {}
$('standaloneCaptureSource').onchange = () => {
  try { localStorage.setItem('garrisonCaptureSource', $('standaloneCaptureSource').value); } catch {}
};
$('standaloneCaptureImage').onclick = () => {
  if (pending || capturePending) return;
  printScreenshotDraft();
  requestGameRecognition('image');
};
$('imageImportRetry').hidden = !gameWindow;
$('imageImportRetry').onclick = () => requestGameRecognition();
$('imageImportClose').onclick = () => imageImportDialog.close();
$('imageImportPlace').onclick = () => {
  if (!$('imageImportPlace').disabled && !capturePending) placeRecognizedScreenshot();
};
imageImportDialog.onclose = () => { imageImportJob++; };
$('imageImportFile').onchange = e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) readScreenshot(file);
};
document.addEventListener('paste', event => {
  const file = Array.from(event.clipboardData?.files ?? []).find(item => item.type.startsWith('image/'));
  if (!screenshotPack || !file || !imageImportDialog.open) return;
  event.preventDefault();
  readScreenshot(file);
});
$('imageImportCalibrate').onclick = () => {
  if (!imageImportDraft.image) return;
  Object.assign(imageImportDraft, { corners: [], project: null, map: null, cells: new Map(), focus: null });
  $('imageImportStatus').textContent = '依次点击 8×5 区域的左上、右上、右下、左下外角。';
  printScreenshotDraft();
};
imageImportCanvas.onclick = event => {
  if (!imageImportDraft.image) return;
  const rect = imageImportCanvas.getBoundingClientRect();
  const point = [(event.clientX - rect.left) * screenshotSize[0] / rect.width,
    (event.clientY - rect.top) * screenshotSize[1] / rect.height];
  const { corners, project } = imageImportDraft;
  if (project) {
    let nearest = { distance: Infinity };
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 8; x++) {
        const center = project(x + 0.5, y + 0.5);
        const distance = Math.hypot(center[0] - point[0], center[1] - point[1]);
        if (distance < nearest.distance) nearest = { distance, key: x + ',' + y };
      }
    }
    if (nearest.distance < 56) imageImportDraft.focus = nearest.key;
    printScreenshotDraft();
    return;
  }
  corners.push(point);
  if (corners.length < 4) { drawScreenshot(); return; }
  try { detectScreenshotGrid(corners); }
  catch (error) {
    imageImportDraft.corners = [];
    $('imageImportStatus').textContent = error.message;
    drawScreenshot();
  }
};
$('imageImportGrid').onclick = e => {
  const button = e.target.closest('[data-shot-cell]');
  if (!button) return;
  imageImportDraft.focus = button.dataset.shotCell;
  printScreenshotDraft();
};
$('imageImportOrdinary').onclick = () => {
  for (const unit of imageImportDraft.cells.values()) {
    if (unit.id && unit.elite === null) unit.elite = false;
  }
  printScreenshotDraft();
};
$('imageImportUnit').onclick = e => {
  const button = e.target.closest('button');
  if (!button) return;
  const { cells, focus } = imageImportDraft;
  const cell = cells.get(focus);
  if ('shotAdd' in button.dataset) {
    const [x, y] = focus.split(',').map(Number);
    cells.set(focus, { x, y, id: '', matches: [], elite: null, direction: null });
  } else if ('shotRemove' in button.dataset) cells.delete(focus);
  else if ('shotOperator' in button.dataset && cell.id !== button.dataset.shotOperator) {
    Object.assign(cell, { id: button.dataset.shotOperator, direction: null, facing: null });
  }
  else if ('shotDirection' in button.dataset) {
    cell.direction = Number(button.dataset.shotDirection);
    cell.facing = null;
  }
  advanceScreenshotReview();
  printScreenshotDraft();
};
$('imageImportUnit').onchange = e => {
  const cell = imageImportDraft.cells.get(imageImportDraft.focus);
  if ('shotManual' in e.target.dataset && cell.id !== e.target.value) {
    Object.assign(cell, { id: e.target.value, direction: null, facing: null });
  }
  if ('shotElite' in e.target.dataset) cell.elite = e.target.value ? e.target.value === 'elite' : null;
  advanceScreenshotReview();
  printScreenshotDraft();
};
$('imageImportPactAdd').onclick = () => {
  const name = $('imageImportPact').value;
  if (!name || imageImportDraft.readings.some(row => row.name === name)) return;
  imageImportDraft.readings.push({ name, state: '', layers: null });
  printScreenshotDraft();
};
$('imageImportPact').innerHTML = opt('', '选择盟约') + bonds.map(name => opt(name, name)).join('');
$('imageImportBenchConfirmed').onchange = printScreenshotDraft;
$('imageImportPactsList').onchange = e => {
  const { shotLayers, shotPactState, shotTier } = e.target.dataset;
  const entry = imageImportDraft.readings.find(row => row.name === (shotLayers || shotPactState || shotTier));
  if (shotLayers) entry.layers = e.target.value === '' ? null : Math.max(0, Math.floor(Number(e.target.value)));
  if (shotPactState) entry.state = e.target.value;
  if (shotTier) entry.tier = Number(e.target.value) || null;
  printScreenshotDraft();
};
$('imageImportApply').onclick = () => {
  if ($('imageImportApply').disabled || pending) return;
  const bench = $('imageImportBench').value.trim();
  const unknown = bench.split(/[，,、\s]+/).filter(name => name && !catalog.some(operator => operator.name === name.replace(/[（(]精锐[）)]$/, '')));
  if (unknown.length) {
    $('imageImportStatus').textContent = '整备区尚有未找到的干员：' + unknown.join('、');
    return;
  }
  if (board.length && !confirm('将截图阵容替换到地图上？')) return;
  applyScreenshotLineup([...imageImportDraft.cells.values()], bench);
  showBoardCaptureStatus('');
};

function applyScreenshotLineup(cells, bench) {
  // 识别组件返回屏幕从左到右的 7 列，常规战场两侧各有一列边界。
  // 手动标定及自由棋盘继续使用原坐标，镜像地图也不二次翻转。
  const offset = imageImportDraft.standalone && currentMapId !== 'free' ? 1 : 0;
  board = cells.map(({ id, x, y, elite, direction, facing }) => ({
    ...make(id), x: x + offset, y, elite, d: direction, facing,
  }));
  relocateIllegalUnits();
  selected = null;
  candidate = null;
  drag = null;
  command = {};
  $('strategy').value = '';
  importedBench = bench.split(/[，,、\s]+/).filter(Boolean)
    .map(token => {
      const name=token.replace(/[（(]精锐[）)]$/, '');
      const operator=catalog.find(o=>o.name===name);
      return operator && {id:operator.id, elite:name===token?null:true, gear:[]};
    }).filter(Boolean);
  $('allBonds').checked = false;
  const investment = imageImportDraft.readings.find(row => row.name === '投资人');
  importedInvestmentStart = investment?.layers ?? null;
  Object.keys(roundValues).forEach(key => delete roundValues[key]);
  importedAlliances = new Map();
  const { people } = calculate();
  importedAlliances = new Map(imageImportDraft.readings.map(row => [row.name, {
    ...row, people: people.get(row.name),
  }]));
  importedMapName = '';
  refresh();
  if (imageImportDialog.open) imageImportDialog.close();
}
