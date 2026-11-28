import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function drawAshokaChakra(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color = '#000080'
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, radius * 0.11);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = Math.max(1, radius * 0.055);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * radius * 0.18, cy + Math.sin(a) * radius * 0.18);
    ctx.lineTo(cx + Math.cos(a) * radius * 0.94, cy + Math.sin(a) * radius * 0.94);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIndianFlag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const bandH = h / 3;
  ctx.fillStyle = '#FF9933';
  ctx.fillRect(x, y, w, bandH);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y + bandH, w, bandH);
  ctx.fillStyle = '#138808';
  ctx.fillRect(x, y + bandH * 2, w, bandH);
  drawAshokaChakra(ctx, x + w / 2, y + h / 2, bandH * 0.42, '#000080');
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function drawLouverPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  slatCount: number
) {
  ctx.save();
  ctx.fillStyle = '#d3d9e0';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#626b75';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  const pad = 5;
  const slatStep = (h - pad * 2) / slatCount;
  for (let i = 0; i < slatCount; i++) {
    const sy = y + pad + i * slatStep;
    ctx.fillStyle = '#2f3640';
    ctx.fillRect(x + pad, sy, w - pad * 2, Math.max(2, slatStep * 0.48));
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(x + pad, sy + slatStep * 0.48, w - pad * 2, Math.max(1, slatStep * 0.2));
  }
  ctx.restore();
}

/**
 * High-resolution Amrit Mahotsav commemorative livery for WAP-7 side flanks.
 */
export function createSideLiveryTexture(maxAnisotropy: number, mirror = false): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const [canvas, ctx] = createCanvas(W, H);

  if (mirror) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }

  // Pearl white / subtle cool-sky base gradient (iconic AKAM WAP-7 finish)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#f3f6fa');
  bgGrad.addColorStop(0.55, '#e8eef5');
  bgGrad.addColorStop(1, '#dce4ee');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle metallic lower sill band
  ctx.fillStyle = '#2d333b';
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = '#4a525d';
  ctx.fillRect(0, H - 49, W, 3);

  // Sweeping Azadi Ka Amrit Mahotsav Tricolour Ribbons across flank
  const drawRibbon = (yOffset: number, thickness: number, color: string, amp = 22) => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, yOffset);
    for (let x = 0; x <= W; x += 32) {
      const t = x / W;
      const wave =
        Math.sin(t * Math.PI * 2.1 - 0.5) * amp +
        (t < 0.18 ? (0.18 - t) * 140 : 0) +
        (t > 0.82 ? (t - 0.82) * 140 : 0);
      ctx.lineTo(x, yOffset + wave);
    }
    for (let x = W; x >= 0; x -= 32) {
      const t = x / W;
      const wave =
        Math.sin(t * Math.PI * 2.1 - 0.5) * amp +
        (t < 0.18 ? (0.18 - t) * 140 : 0) +
        (t > 0.82 ? (t - 0.82) * 140 : 0);
      ctx.lineTo(x, yOffset + wave + thickness);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawRibbon(215, 36, '#FF9933', 18); // Saffron
  drawRibbon(251, 34, '#FFFFFF', 18); // Pure White
  drawRibbon(285, 36, '#138808', 18); // India Green

  // Deep Navy blue commemorative upper accent stripe along roof eaves
  ctx.fillStyle = '#0f2850';
  ctx.fillRect(0, 14, W, 12);

  // If mirrored for opposite flank, un-flip before drawing readable text & emblems
  if (mirror) {
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }

  // Machine room recessed louver grilles (positioned along mid-body)
  drawLouverPanel(ctx, 560, 108, 130, 86, 12);
  drawLouverPanel(ctx, 730, 108, 130, 86, 12);
  drawLouverPanel(ctx, 1188, 108, 130, 86, 12);
  drawLouverPanel(ctx, 1358, 108, 130, 86, 12);

  // Lower maintenance louvers
  drawLouverPanel(ctx, 595, 355, 110, 68, 9);
  drawLouverPanel(ctx, 1345, 355, 110, 68, 9);

  // Large signature "P 7" graphic on left-center section
  ctx.fillStyle = '#1c2430';
  ctx.font = '700 185px "Barlow Condensed", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 395, 250);
  ctx.fillText('7', 475, 250);

  // Centerpiece Ashoka Chakra + Azadi Ka Amrit Mahotsav 75 medallion
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(1024, 252, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f2850';
  ctx.lineWidth = 4;
  ctx.stroke();
  drawAshokaChakra(ctx, 1024, 252, 52, '#000080');
  ctx.restore();

  // Commemorative Bilingual Lettering
  ctx.fillStyle = '#0f2850';
  ctx.textAlign = 'center';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('भारतीय रेल', 1024, 96);

  ctx.fillStyle = '#c2410c';
  ctx.font = '700 30px "Barlow Condensed", sans-serif';
  ctx.fillText('75 · AZADI KA AMRIT MAHOTSAV · आज़ादी का अमृत महोत्सव', 1024, 146);

  ctx.fillStyle = '#1e293b';
  ctx.font = '600 28px "Barlow Condensed", sans-serif';
  ctx.fillText('INDIAN RAILWAYS  •  संतरागाछी / SANTRAGACHI  •  30764', 1024, 412);

  // Cab 1 & Cab 2 road numbers near doors
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText('30764', 112, 232);
  ctx.font = '600 20px "Barlow Condensed", sans-serif';
  ctx.fillText('WAP-7 · SRC', 115, 260);

  ctx.textAlign = 'right';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText('30764', W - 112, 232);
  ctx.font = '600 20px "Barlow Condensed", sans-serif';
  ctx.fillText('WAP-7 · SRC', W - 115, 260);

  // Vertical body panel seams & cab door outlines
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
  ctx.lineWidth = 2;
  const seamXs = [215, 340, 520, 900, 1148, 1528, 1708, W - 215];
  for (const sx of seamXs) {
    ctx.beginPath();
    ctx.moveTo(sx, 26);
    ctx.lineTo(sx, H - 46);
    ctx.stroke();
  }

  // Cab door frames
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.strokeRect(228, 72, 92, 348);
  ctx.strokeRect(W - 320, 72, 92, 348);

  if (mirror) {
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Front/Rear Cab Nose texture with Tricolour band, Indian flag, road number & shed code.
 */
export function createCabFrontTexture(maxAnisotropy: number, cabLabel: 'CAB-1' | 'CAB-2'): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const [canvas, ctx] = createCanvas(W, H);

  // Pearl white cab face
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#f4f7fb');
  grad.addColorStop(1, '#e2e9f2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Tricolour chevron / horizontal band across mid-nose
  ctx.fillStyle = '#FF9933';
  ctx.fillRect(0, 470, W, 62);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 532, W, 62);
  ctx.fillStyle = '#138808';
  ctx.fillRect(0, 594, W, 62);

  // Subtle navy border accents
  ctx.fillStyle = '#0f2850';
  ctx.fillRect(0, 464, W, 6);
  ctx.fillRect(0, 656, W, 6);

  // Indian National Flag centered-left on nose band
  drawIndianFlag(ctx, 215, 514, 128, 86);

  // Ashoka Chakra & 75 Years badge centered-right
  drawAshokaChakra(ctx, 745, 557, 44, '#000080');

  // Top zone & cab ID
  ctx.fillStyle = '#0f2850';
  ctx.textAlign = 'center';
  ctx.font = '700 44px "Barlow Condensed", sans-serif';
  ctx.fillText('SER  •  भारतीय रेल', W / 2, 430);

  // Lower nose lettering: WAP-7 | SRC | 30764
  ctx.fillStyle = '#111827';
  ctx.font = '700 54px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WAP-7', 110, 775);

  ctx.textAlign = 'center';
  ctx.font = '700 56px "Barlow Condensed", sans-serif';
  ctx.fillText('SRC', W / 2, 775);

  ctx.textAlign = 'right';
  ctx.font = '700 56px "JetBrains Mono", monospace';
  ctx.fillText('30764', W - 110, 775);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText(cabLabel, W / 2, 855);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural Side Bump Map (linear NoColorSpace) for louver slats and panel seams.
 */
export function createSideBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 256;
  const [canvas, ctx] = createCanvas(W, H);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, W, H);

  const drawLouverBump = (x: number, y: number, w: number, h: number, slats: number) => {
    ctx.strokeStyle = '#303030';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    const step = (h - 6) / slats;
    for (let i = 0; i < slats; i++) {
      ctx.fillStyle = '#252525';
      ctx.fillRect(x + 3, y + 3 + i * step, w - 6, step * 0.5);
      ctx.fillStyle = '#d0d0d0';
      ctx.fillRect(x + 3, y + 3 + i * step + step * 0.5, w - 6, step * 0.3);
    }
  };

  drawLouverBump(280, 54, 65, 43, 12);
  drawLouverBump(365, 54, 65, 43, 12);
  drawLouverBump(594, 54, 65, 43, 12);
  drawLouverBump(679, 54, 65, 43, 12);

  // Panel seam grooves
  ctx.strokeStyle = '#404040';
  ctx.lineWidth = 2;
  for (const sx of [108, 170, 260, 450, 574, 764, 854, W - 108]) {
    ctx.beginPath();
    ctx.moveTo(sx, 12);
    ctx.lineTo(sx, H - 24);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Crushed granite railway ballast texture (repeating).
 */
export function createBallastTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 512;
  const [canvas, ctx] = createCanvas(S, S);
  const [bumpCanvas, bumpCtx] = createCanvas(S, S);

  ctx.fillStyle = '#5e6268';
  ctx.fillRect(0, 0, S, S);
  bumpCtx.fillStyle = '#606060';
  bumpCtx.fillRect(0, 0, S, S);

  const stoneColors = ['#4d5157', '#6c7076', '#7d8086', '#56595f', '#898680', '#42464c'];

  // Deterministic PRNG so ballast looks crisp and consistent
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 3 + rand() * 7;
    const col = stoneColors[Math.floor(rand() * stoneColors.length)];
    const shade = Math.floor(110 + rand() * 130);

    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const px = x + ox;
        const py = y + oy;
        if (px < -15 || px > S + 15 || py < -15 || py > S + 15) continue;

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * (0.65 + rand() * 0.45), rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();

        bumpCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
        bumpCtx.beginPath();
        bumpCtx.ellipse(px, py, r * 0.9, r * 0.65, rand() * Math.PI, 0, Math.PI * 2);
        bumpCtx.fill();
      }
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 40);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 40);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Daylight embankment earth & dry grass trackside ground texture.
 */
export function createGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = createCanvas(S, S);

  ctx.fillStyle = '#9b9583';
  ctx.fillRect(0, 0, S, S);

  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 3000; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 2 + rand() * 14;
    const tones = ['#8b8571', '#a8a28e', '#7c8168', '#908874', '#b2ac98'];
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 36);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Soft radial ground contact shadow beneath locomotive and bogies.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 512);
  const grad = ctx.createRadialGradient(128, 256, 20, 128, 256, 128);
  grad.addColorStop(0, 'rgba(10, 14, 20, 0.78)');
  grad.addColorStop(0.55, 'rgba(10, 14, 20, 0.42)');
  grad.addColorStop(1, 'rgba(10, 14, 20, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
