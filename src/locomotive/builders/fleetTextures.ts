import * as THREE from 'three';
import { LocomotiveConfiguration } from '../../types/simulation';

export function createFleetSideTexture(
  config: LocomotiveConfiguration,
  maxAnisotropy: number,
  mirrored = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (mirrored) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  // Base body paint
  ctx.fillStyle = config.primaryColor;
  ctx.fillRect(0, 0, 2048, 512);

  // Subtle top & bottom grime/shading
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(255,255,255,0.12)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 512);

  switch (config.id) {
    case 'wap5': {
      // Sleek white body with dual vermilion aero stripes & red lower skirt
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 250, 2048, 54);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, 304, 2048, 12);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 446, 2048, 66);

      // Swept forward arrow graphics near cabs
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(180, 120);
      ctx.lineTo(310, 250);
      ctx.lineTo(250, 250);
      ctx.lineTo(120, 120);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(1868, 120);
      ctx.lineTo(1738, 250);
      ctx.lineTo(1798, 250);
      ctx.lineTo(1928, 120);
      ctx.closePath();
      ctx.fill();

      // Big class lettering
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 84px "Barlow Condensed", sans-serif';
      ctx.fillText('WAP-5', 430, 215);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 40px "JetBrains Mono", monospace';
      ctx.fillText(`${config.roadNumber} · ${config.shedCode}`, 435, 290);
      ctx.fillStyle = '#334155';
      ctx.font = '600 44px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('INDIAN RAILWAYS · GHAZIABAD', 960, 210);
      break;
    }

    case 'wap4': {
      // Classic vermilion red with wide cream waist band & amber pinstripe
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, 200, 2048, 124);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 192, 2048, 10);
      ctx.fillRect(0, 324, 2048, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 452, 2048, 60);

      // Painted louver recess markings
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(460 + i * 190, 95, 130, 82);
      }

      ctx.fillStyle = '#7f1d1d';
      ctx.font = '700 66px "Barlow Condensed", sans-serif';
      ctx.fillText(`INDIAN RAILWAYS · ${config.shedCode}`, 520, 275);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 46px "JetBrains Mono", monospace';
      ctx.fillText(config.roadNumber, 150, 410);
      ctx.fillText(config.roadNumber, 1740, 410);
      break;
    }

    case 'wag9': {
      // Olive green with bold yellow waist stripe & freight corrugation
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 245, 2048, 64);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 309, 2048, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 450, 2048, 62);

      // Vertical heavy body stiffener shading
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let x = 360; x < 1680; x += 92) {
        ctx.fillRect(x, 40, 14, 410);
      }

      ctx.fillStyle = '#fef08a';
      ctx.font = '700 72px "Barlow Condensed", sans-serif';
      ctx.fillText('WAG-9H', 420, 185);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.fillText(`${config.roadNumber}  ${config.shedCode}`, 425, 292);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 46px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('INDIAN RAILWAYS FREIGHT', 990, 185);
      break;
    }

    case 'wag7': {
      // Electric royal blue with crisp white mid band & orange-black safety chevrons
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 210, 2048, 110);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 198, 2048, 14);
      ctx.fillRect(0, 320, 2048, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 452, 2048, 60);

      ctx.fillStyle = '#1e3a8a';
      ctx.font = '700 64px "Barlow Condensed", sans-serif';
      ctx.fillText(`WAG-7 · ${config.roadNumber} · ${config.shedCode}`, 520, 286);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 42px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('INDIAN RAILWAYS', 810, 145);
      break;
    }

    case 'wdp4d': {
      // Azure blue, saffron & silver lightning bands
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 225, 2048, 88);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 205, 2048, 22);
      ctx.fillRect(0, 313, 2048, 18);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 452, 2048, 60);

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 62px "Barlow Condensed", sans-serif';
      ctx.fillText('INDIAN RAILWAYS', 680, 286);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.fillText(`WDP-4D ${config.roadNumber}`, 140, 145);
      ctx.fillText(config.shedCode, 1780, 145);
      break;
    }

    case 'wdm3a': {
      // Royal blue with crimson belt & silver pinstripes
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 210, 2048, 96);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 202, 2048, 10);
      ctx.fillRect(0, 306, 2048, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 58px "Barlow Condensed", sans-serif';
      ctx.fillText(`WDM-3A · ${config.roadNumber} · ${config.shedCode}`, 520, 276);
      break;
    }

    case 'wdg4': {
      // Rust orange with dark slate upper hood & yellow stripe
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 2048, 180);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 176, 2048, 24);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 450, 2048, 62);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 66px "Barlow Condensed", sans-serif';
      ctx.fillText(`WDG-4 · ${config.roadNumber} · ${config.shedCode}`, 520, 315);
      break;
    }
  }

  // Subtle panel seam lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 3;
  for (let x = 256; x < 2048; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 30);
    ctx.lineTo(x, 445);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFleetCabFrontTexture(
  config: LocomotiveConfiguration,
  maxAnisotropy: number,
  cabLabel: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = config.primaryColor;
  ctx.fillRect(0, 0, 512, 256);

  // Horizontal band across nose
  ctx.fillStyle = config.accentColor;
  ctx.fillRect(0, 96, 512, 54);
  ctx.fillStyle = config.bandColor;
  ctx.fillRect(0, 150, 512, 16);

  // Tiger-face safety chevrons for WAG-7 & WDG-4
  if (config.id === 'wag7' || config.id === 'wdg4') {
    ctx.fillStyle = '#facc15';
    for (let i = -2; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 72, 256);
      ctx.lineTo(i * 72 + 34, 256);
      ctx.lineTo(i * 72 + 78, 178);
      ctx.lineTo(i * 72 + 44, 178);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Number & shed plate
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(140, 176, 232, 50);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.strokeRect(140, 176, 232, 50);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${config.roadNumber} ${config.shedCode}`, 256, 212);

  ctx.fillStyle = config.id === 'wap5' ? '#0f172a' : '#f8fafc';
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.fillText(`${config.model} · ${cabLabel}`, 256, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
