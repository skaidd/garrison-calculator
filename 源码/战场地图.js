'use strict';
// 卫戍协议·规程 常规战场地形与地图数据（4×9 俯视布局 + 5×8 自由棋盘，附游戏内实景地图预览）。
const BattlefieldMaps = (() => {
  const terrain = {
    '.': { kind: 'free', label: '可部署格', deployable: true, mark: '' },
    '-': { kind: 'void', label: '不可部署', deployable: false, mark: '' },
    r: { kind: 'ground', label: '地面', deployable: true, mark: '' },
    b: { kind: 'fence', label: '围栏地面', deployable: true, mark: '' },
    h: { kind: 'high', label: '高台', deployable: true, elevated: true, mark: '高台' },
    P: { kind: 'high', label: '高台', deployable: true, elevated: true, mark: '高台' },
    D: { kind: 'obstacle', label: '阻隔工事', deployable: false, mark: '工事' },
    f: { kind: 'passage', label: '通道', deployable: false, mark: '通道' },
    E: { kind: 'goal', label: '蓝门', deployable: false, mark: '蓝门' },
    S: { kind: 'spawn', label: '红门', deployable: false, mark: '红门' },
    v: { kind: 'special', label: '排气格栅', deployable: true, mark: '▦' },
    w: { kind: 'special', label: '深水区', deployable: true, mark: '≈' },
    x: { kind: 'special', label: '活性源石', deployable: true, mark: '◇' },
    a: { kind: 'special', label: '气流路径', deployable: true, mark: '↓' },
    m: { kind: 'special', label: '沼泽地段', deployable: true, mark: '≋' },
    g: { kind: 'special', label: '隐匿模块', deployable: true, mark: '◌' },
    c: { kind: 'special', label: '炮击落点', deployable: true, mark: '⊕' },
    u: { kind: 'special', label: '优化模块', deployable: true, mark: '»' },
    W: { kind: 'device', label: '源石流发生装置', deployable: false, mark: '↻' },
    C: { kind: 'device', label: '盐坨子炮', deployable: false, mark: '⊕' },
  };

  function makeMap(id, name, desc, preview, rawRows, devices = '') {
    const rows = rawRows.slice();
    let deployableCount = 0;
    for (const r of rows) for (const ch of r) if (terrain[ch]?.deployable) deployableCount++;
    return { id, name, desc, preview, rows, devices, cols: rows[0].length, height: rows.length, deployableCount };
  }

  const list = [
    makeMap('free', '自由棋盘', '5×8 全空网格，适合自由试阵与截图导入', '', Array(5).fill('........')),
    makeMap('bf-01', '战场 #01', '排气格栅 · 阻隔工事', '07', ['-DrrvrrfS', '-DrbbbbD-', '-brbvrrf-', 'Errrr--rS']),
    makeMap('bf-02', '战场 #02', '深水区 · 围栏通道', '08', ['-brrwrrfS', '-brrwbbD-', '-brbwbbD-', 'ErrbrrrrS']),
    makeMap('bf-03', '战场 #03', '双工事中路', '01', ['-brrrrrfS', '-brDbbrf-', '-brDDbrf-', 'Err---rrS']),
    makeMap('bf-04', '战场 #04', '开阔平地', '02', ['-rrrrrrfS', '-rbbrrrf-', '-rbbr--f-', 'Errrr--rS']),
    makeMap('bf-05', '战场 #05', '双高台阶梯', '03', ['---brrrfS', '---DrPPD-', '-PPrrbbD-', 'ErrrrrrrS']),
    makeMap('bf-06', '战场 #06', '活性源石双线', '04', ['-DD---DfS', '-brrxrrf-', '-brrxrrf-', 'Err---rrS']),
    makeMap('bf-07', '战场 #07', '气流路径 · 源石流装置', '05', ['--harr-fS', '--habr-f-', '--ha-r-f-', 'Errr-rrrS'], '---W---W-'),
    makeMap('bf-07-boss', '战场 #07（首领）', '气流路径 · 首领变体', '05', ['--harrbfS', '--habrbf-', '--ha-rbf-', 'Errr-rrrS'], '---W---W-'),
    makeMap('bf-08', '战场 #08', '沼泽地段 · 斜向高台', '06', ['----hmrfS', '---hbmbD-', '--hbbmbD-', 'ErrrrrrrS']),
    makeMap('bf-09', '战场 #09', '隐匿模块 · 中心高台', '09', ['-rrrrrrfS', '-rbrgg-D-', '-r-rhg-D-', 'Errr-grrS']),
    makeMap('bf-10', '战场 #10', '盐坨子炮 · 炮击落点', '10', ['-hrrrrrfS', '-hrbrrr--', '-hrbrbrf-', 'Errrcb-rS'], '----C----'),
    makeMap('bf-11', '战场 #11', '中路高台 · 双出入口', '11', ['-bbbrrrfS', '-rrrrbb--', '-rh-rrrf-', 'Errrrb-fS']),
    makeMap('bf-12', '战场 #12', '优化模块 · 纵深走廊', '12', ['-bbrru-fS', '-rrr-urf-', '-rrr-b---', 'ErbrrurrS']),
  ];

  const byId = new Map(list.map(m => [m.id, m]));
  const get = id => byId.get(id) || list[0];
  const tileMeta = ch => terrain[ch] || terrain['-'];
  const isDeployable = ch => Boolean(terrain[ch]?.deployable);
  const previewUrl = m => {
    const key = typeof m === 'string' ? m : m?.preview;
    if (!key) return '';
    return globalThis.embeddedBattlefieldMaps?.[key] ?? ('assets/battlefields/' + key + '.webp');
  };
  const buildRows = (id, mirrored = false) => {
    const m = get(id);
    if (!mirrored || m.id === 'free') return m.rows.slice();
    return m.rows.map(r => [...r].reverse().join(''));
  };
  const buildDevices = (id, mirrored = false) => {
    const m = get(id);
    if (!m.devices) return '';
    return mirrored && m.id !== 'free' ? [...m.devices].reverse().join('') : m.devices;
  };

  return Object.freeze({ list, get, tileMeta, isDeployable, previewUrl, buildRows, buildDevices });
})();
