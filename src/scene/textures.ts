import * as THREE from 'three';
import type { GiftWrapTheme } from '../data/themes';

export interface WrapPaperMaps {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface RibbonMaps {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawDamaskMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle symmetrical leaf-diamond medallion
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(18, -26, 22, -52, 0, -68);
    ctx.bezierCurveTo(-22, -52, -18, -26, 0, -10);
    ctx.closePath();
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Inner vein
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, -56);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Delicate flanking curls
    ctx.beginPath();
    ctx.moveTo(8, -24);
    ctx.quadraticCurveTo(26, -34, 28, -18);
    ctx.quadraticCurveTo(29, -8, 20, -10);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-8, -24);
    ctx.quadraticCurveTo(-26, -34, -28, -18);
    ctx.quadraticCurveTo(-29, -8, -20, -10);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Corner dot
    ctx.beginPath();
    ctx.arc(0, -78, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Central gilded star
  drawFourPointStar(ctx, 0, 0, 14, 4.5);
  ctx.fill();
  ctx.restore();
}

function drawStarburstMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Eight long alternating rays
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    const len = i % 2 === 0 ? 58 : 34;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -len);
    ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -len - 7, i % 2 === 0 ? 3.2 : 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fine concentric diamond halo
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  drawFourPointStar(ctx, 0, 0, 11, 4);
  ctx.fill();
  ctx.restore();
}

function drawHollyMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(18, -22, 11, -36);
    ctx.quadraticCurveTo(22, -46, 0, -64);
    ctx.quadraticCurveTo(-22, -46, -11, -36);
    ctx.quadraticCurveTo(-18, -22, 0, -10);
    ctx.closePath();
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  // Three tiny berry pearls
  const berries = [
    [0, -7],
    [-6, 4],
    [6, 4],
  ];
  for (const [bx, by] of berries) {
    ctx.beginPath();
    ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDiamondMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(76, 0);
  ctx.lineTo(0, 76);
  ctx.lineTo(-76, 0);
  ctx.closePath();
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(52, 0);
  ctx.lineTo(0, 52);
  ctx.lineTo(-52, 0);
  ctx.closePath();
  ctx.lineWidth = 1.2;
  ctx.stroke();

  drawFourPointStar(ctx, 0, 0, 18, 5.5);
  ctx.fill();
  ctx.restore();
}

export function createWrappingPaperMaps(
  theme: GiftWrapTheme,
  maxAnisotropy: number
): WrapPaperMaps {
  const size = 512;

  // Color (Albedo) Canvas
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  // Roughness Canvas (white = matte velvet, darker = metallic foil)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Bump Canvas (dark = velvet base, white = raised foil embossing)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich velvet base gradient
  const grad = cCtx.createRadialGradient(size * 0.5, size * 0.5, 40, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, theme.paperHighlight);
  grad.addColorStop(0.65, theme.paperBase);
  grad.addColorStop(1, theme.paperShadow);
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  const roughVal = Math.round(theme.roughnessBase * 255);
  rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(75,75,75)';
  bCtx.fillRect(0, 0, size, size);

  // Subtle diagonal velvet weave & micro fiber texture
  cCtx.save();
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 1 + Math.random() * 4;
    const bright = Math.random() > 0.5;
    cCtx.fillStyle = bright ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.045)';
    cCtx.fillRect(x, y, len, 1);

    const bShade = bright ? 92 : 64;
    bCtx.fillStyle = `rgba(${bShade},${bShade},${bShade},0.35)`;
    bCtx.fillRect(x, y, len, 1);
  }
  cCtx.restore();

  // Subtle fine diagonal silk ribs
  cCtx.strokeStyle = 'rgba(255, 255, 255, 0.018)';
  cCtx.lineWidth = 1;
  for (let d = -size; d < size * 2; d += 6) {
    cCtx.beginPath();
    cCtx.moveTo(d, 0);
    cCtx.lineTo(d + size * 0.5, size);
    cCtx.stroke();
  }

  // Draw embossed antique gold pattern tiled smoothly
  const drawPatternLayer = (
    ctx: CanvasRenderingContext2D,
    strokeColor: string,
    fillColor: string
  ) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawFn =
      theme.pattern === 'damask'
        ? drawDamaskMotif
        : theme.pattern === 'starburst'
        ? drawStarburstMotif
        : theme.pattern === 'holly'
        ? drawHollyMotif
        : drawDiamondMotif;

    const centers = [
      [128, 128],
      [384, 128],
      [128, 384],
      [384, 384],
      [256, 256],
      [0, 256],
      [512, 256],
      [256, 0],
      [256, 512],
    ];
    for (let i = 0; i < centers.length; i++) {
      const [cx, cy] = centers[i];
      const sc = i < 4 ? 0.68 : 0.42;
      drawFn(ctx, cx, cy, sc);
    }

    // Subtle delicate scatter specks
    const dots = [
      [64, 64], [192, 64], [320, 64], [448, 64],
      [64, 192], [192, 192], [320, 192], [448, 192],
      [64, 320], [192, 320], [320, 320], [448, 320],
      [64, 448], [192, 448], [320, 448], [448, 448],
    ];
    for (const [dx, dy] of dots) {
      drawFourPointStar(ctx, dx, dy, 5.5, 1.8);
      ctx.fill();
    }
    ctx.restore();
  };

  // Paint delicate gold embossing on albedo, low roughness on foil, raised bump on foil
  cCtx.save();
  cCtx.globalAlpha = 0.34;
  drawPatternLayer(cCtx, theme.foilColor, theme.foilColor);
  cCtx.restore();

  drawPatternLayer(rCtx, 'rgb(70,70,70)', 'rgb(60,60,60)');
  drawPatternLayer(bCtx, 'rgb(205,205,205)', 'rgb(225,225,225)');

  // Gentle vignette edge darkening for tactile depth on each wrapped panel
  const edgeGrad = cCtx.createRadialGradient(size * 0.5, size * 0.5, size * 0.25, size * 0.5, size * 0.5, size * 0.72);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  cCtx.fillStyle = edgeGrad;
  cCtx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export function createGoldRibbonMaps(maxAnisotropy: number): RibbonMaps {
  const w = 256;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich champagne-gold satin ribbon base gradient across width
  const grad = cCtx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#a87d2e');
  grad.addColorStop(0.08, '#f0d27d');
  grad.addColorStop(0.16, '#cfa048');
  grad.addColorStop(0.5, '#e6c268');
  grad.addColorStop(0.84, '#cfa048');
  grad.addColorStop(0.92, '#f0d27d');
  grad.addColorStop(1, '#a87d2e');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = 'rgb(74,74,74)';
  rCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = 'rgb(120,120,120)';
  bCtx.fillRect(0, 0, w, h);

  // Fine woven silk horizontal weft lines
  for (let y = 0; y < h; y += 2) {
    const shade = (y % 4 === 0) ? 1 : -1;
    cCtx.fillStyle = shade > 0 ? 'rgba(255,248,220,0.06)' : 'rgba(90,60,15,0.06)';
    cCtx.fillRect(0, y, w, 1);

    const bVal = shade > 0 ? 136 : 108;
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, w, 1);
  }

  // Delicate stitched metallic edge piping
  const drawEdgeStitch = (xPos: number) => {
    cCtx.strokeStyle = 'rgba(255,244,205,0.75)';
    cCtx.lineWidth = 3;
    cCtx.setLineDash([8, 6]);
    cCtx.beginPath();
    cCtx.moveTo(xPos, 0);
    cCtx.lineTo(xPos, h);
    cCtx.stroke();

    bCtx.strokeStyle = 'rgb(235,235,235)';
    bCtx.lineWidth = 4;
    bCtx.setLineDash([8, 6]);
    bCtx.beginPath();
    bCtx.moveTo(xPos, 0);
    bCtx.lineTo(xPos, h);
    bCtx.stroke();

    rCtx.strokeStyle = 'rgb(36,36,36)';
    rCtx.lineWidth = 5;
    rCtx.setLineDash([]);
    rCtx.beginPath();
    rCtx.moveTo(xPos, 0);
    rCtx.lineTo(xPos, h);
    rCtx.stroke();
  };

  drawEdgeStitch(22);
  drawEdgeStitch(w - 22);

  // Subtle center satin sheen stripe
  cCtx.setLineDash([]);
  cCtx.fillStyle = 'rgba(255,250,230,0.08)';
  cCtx.fillRect(w * 0.42, 0, w * 0.16, h);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export function createInteriorSilkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.7);
  grad.addColorStop(0, '#c89e47');
  grad.addColorStop(0.55, '#7a5a1e');
  grad.addColorStop(1, '#322209');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 224, 148, 0.16)';
  ctx.lineWidth = 1;
  for (let i = -size; i < size * 2; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGiftTagTexture(
  maxAnisotropy: number,
  line1 = 'For You',
  line2 = 'open gently',
  inkColor = '#591019'
): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm ivory cotton card
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#faf4e6');
  grad.addColorStop(1, '#e8dcc0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Delicate double gold border
  ctx.strokeStyle = '#b98b34';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Tiny gold eyelet hole decoration near top
  ctx.beginPath();
  ctx.arc(w / 2, 58, 12, 0, Math.PI * 2);
  ctx.fillStyle = inkColor;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c89d47';
  ctx.stroke();

  // Four-point star flourish
  ctx.fillStyle = '#b98b34';
  drawFourPointStar(ctx, w / 2, 132, 18, 5);
  ctx.fill();

  // Refined italic calligraphy text
  ctx.fillStyle = inkColor;
  ctx.textAlign = 'center';
  const fontSize = line1.length > 9 ? 34 : 42;
  ctx.font = `italic ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(line1, w / 2, 224);

  ctx.strokeStyle = 'rgba(185, 139, 52, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 44, 248);
  ctx.lineTo(w / 2 + 44, 248);
  ctx.stroke();

  ctx.fillStyle = '#8b6826';
  ctx.font = 'italic 22px "Lora", Georgia, serif';
  ctx.fillText(line2, w / 2, 286);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 250, 232, 1)');
  grad.addColorStop(0.22, 'rgba(248, 222, 146, 0.85)');
  grad.addColorStop(0.55, 'rgba(218, 174, 82, 0.25)');
  grad.addColorStop(1, 'rgba(218, 174, 82, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 252, 245, 0.96)');
  grad.addColorStop(0.4, 'rgba(235, 244, 242, 0.55)');
  grad.addColorStop(1, 'rgba(235, 244, 242, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(2, 10, 7, 0.68)');
  grad.addColorStop(0.45, 'rgba(2, 12, 9, 0.35)');
  grad.addColorStop(1, 'rgba(2, 12, 9, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createSparkleStarTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.45);
  halo.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
  halo.addColorStop(0.3, 'rgba(238, 200, 104, 0.45)');
  halo.addColorStop(1, 'rgba(238, 200, 104, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(255, 253, 240, 0.98)';
  drawFourPointStar(ctx, cx, cy, 46, 5);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
