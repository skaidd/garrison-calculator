'use strict';

const FacingRecognition = (() => {
  const templates = globalThis.GARRISON_FACING_TEMPLATES ?? {};
  const sampleSide = 128;
  // Orange ground chevrons sampled at two board rows. Use the silhouette as well as the color.
  const markerPatterns = [
    ['......##..', '......###.', '......####', '..###.###.', '..######..', '..#####...',
      '.#####....', '.####.....', '.###......', '###.......', '.##.......', '.#........'],
    ['.....##.....', '.....####...', '.....#####..', '......######', '......##..##',
      '......##..##', '.....#######', '.....######.', '.....#####..', '....####....',
      '....###.....', '...###......', '...###......', '..###.......', '.###........',
      '###.........', '.#..........'],
    ['...##........', '..####.......', '...####......', '...######....', '...#######...',
      '...########..', '...###..###..', '...####.##...', '...#####.....', '...####......',
      '...##........'],
  ];

  function groundMarker(image, footX, footY, cellWidth) {
    const { width, height, data } = image;
    const mask = new Uint8Array(width * height);
    for (let i = 0; i < mask.length; i++) {
      const at = i * 4, r = data[at], g = data[at + 1], b = data[at + 2];
      mask[i] = r >= 216 && g >= 112 && g <= 183 && r - g >= 65 && g - b >= 87 && b <= 65;
    }
    const best = [0, 0];
    const scale = cellWidth / 58;
    for (const [side, mirror] of [1, -1].entries()) {
      const centerX = footX + (4 + 20 * mirror) * scale;
      for (const pattern of markerPatterns) {
        const size = pattern[0].length;
        for (let dy = 3; dy <= 15; dy++) for (let dx = -5; dx <= 5; dx++) {
          let overlap = 0, total = 0;
          for (let y = 0; y < pattern.length; y++) for (let x = 0; x < size; x++) {
            const px = Math.round(centerX + (dx + (x - size / 2) * mirror) * scale);
            const py = Math.round(footY + (dy + y - pattern.length / 2) * scale);
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            const expected = pattern[y][x] === '#';
            const orange = mask[py * width + px];
            overlap += expected && orange;
            total += expected || orange ? 1 : 0;
          }
          if (total >= 30) best[side] = Math.max(best[side], overlap / total);
        }
      }
    }
    if (best[0] >= 0.64 && best[0] - best[1] >= 0.16) return 'right';
    if (best[1] >= 0.64 && best[1] - best[0] >= 0.16) return 'left-or-down';
    return null;
  }

  function detect(name, tier, image, footX, footY, cellWidth, stretch = 1, native = false) {
    if (!Object.hasOwn(templates, name) || !(cellWidth >= 15)) return null;
    const frames = templates[name].filter(frame => frame[0] === tier || frame[0] === 0);
    if (!frames.some(frame => frame[1] === 0) || !frames.some(frame => frame[1] === 1)) return null;
    const scores = [Infinity, Infinity, Infinity, Infinity, Infinity];
    const { width, height, data } = image;
    const sizes = native ? [0.74, 0.84, 0.94, 1.04, 1.14, 1.24] : [0.72, 0.84, 0.96, 1.08, 1.20];
    const xShifts = native ? [-0.09, -0.04, 0, 0.04, 0.08, 0.12, 0.16] : [-0.16, -0.08, 0, 0.08, 0.16];
    // The desktop patch anchor is on the projected cell. Visible feet are lower in the tilted camera.
    const yShifts = native ? [0, 0.07, 0.14, 0.18, 0.21, 0.25, 0.28, 0.32] : [-0.18, -0.09, 0, 0.09, 0.18];
    const aspects = native ? [0.90, 1, 1.10] : [stretch];
    for (const frame of frames) {
      const [, view, anchorX, anchorY, encoded] = frame;
      const points = typeof encoded === 'string'
        ? frame[4] = Uint8Array.from(atob(encoded), char => char.charCodeAt(0))
        : encoded;
      for (const mirror of [1, -1]) {
        const kind = view < 0 ? 4 : view === 0 ? (mirror === 1 ? 0 : 2) : (mirror === -1 ? 3 : 4);
        for (const size of sizes) {
          const scaleY = cellWidth * size / 95;
          for (const aspect of aspects) {
            const scaleX = scaleY * aspect * mirror;
            const offsets = new Int16Array(points.length / 5 * 2);
            for (let i = 0, j = 0; i < points.length; i += 5, j += 2) {
              offsets[j] = Math.round((points[i] - anchorX) * scaleX);
              offsets[j + 1] = Math.round((points[i + 1] - anchorY) * scaleY);
            }
            for (const xShift of xShifts) for (const yShift of yShifts) {
              const x = Math.round(footX + cellWidth * xShift);
              const y = Math.round(footY + cellWidth * yShift);
              let error = 0, count = 0;
              for (let i = 0, j = 0; i < points.length; i += 5, j += 2) {
                const px = x + offsets[j];
                const py = y + offsets[j + 1];
                if (px < 0 || py < 0 || px >= width || py >= height) continue;
                const at = (py * width + px) * 4;
                error += Math.abs(data[at] - points[i + 2])
                  + Math.abs(data[at + 1] - points[i + 3])
                  + Math.abs(data[at + 2] - points[i + 4]);
                count++;
              }
              if (count * 5 < points.length * 0.85) continue;
              scores[kind] = Math.min(scores[kind], error / (count * 3));
            }
          }
        }
      }
    }
    const [best, next] = scores.map((error, index) => ({ error, index })).sort((a, b) => a.error - b.error);
    if (best.index === 4 || best.error > (native ? 43 : 37) || next.error - best.error < 5) return null;
    return best.index === 2 ? 'left-or-down' : best.index === 0 ? 'right' : 'up';
  }

  function fromSample(name, tier, sample) {
    if (!sample || typeof sample.rgb !== 'string' || sample.rgb.length !== sampleSide * sampleSide * 4
      || !Number.isFinite(sample.footX) || !Number.isFinite(sample.footY)
      || !Number.isFinite(sample.cellWidth) || sample.cellWidth > sampleSide) return null;
    const rgb = atob(sample.rgb);
    const rgba = new Uint8Array(sampleSide * sampleSide * 4);
    for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
      rgba[j] = rgb.charCodeAt(i);
      rgba[j + 1] = rgb.charCodeAt(i + 1);
      rgba[j + 2] = rgb.charCodeAt(i + 2);
    }
    const image = { width: sampleSide, height: sampleSide, data: rgba };
    const marker = groundMarker(image, sample.footX, sample.footY, sample.cellWidth);
    const facing = detect(name, tier, image, sample.footX, sample.footY, sample.cellWidth, 1, true);
    return marker && facing && marker !== facing ? null : marker ?? facing;
  }

  function toDirection(facing) {
    return facing === 'right' ? 0 : facing === 'up' ? 3 : null;
  }

  return { detect, fromSample, toDirection };
})();
