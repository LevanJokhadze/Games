// @ts-nocheck
// Ported from the uploaded georgian_joker_3d_2002.tsx (procedural art, no image files).
import * as THREE from "three";

function srgb(t) {
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ============================================================================
// SAFE CANVAS ROUNDED RECTANGLE HELPER (CROSS-BROWSER PREVIEW COMPATIBILITY)
// ============================================================================
export function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
// ============================================================================
// 2. PROCEDURAL PBR TEXTURES & HIGH-RESOLUTION CARD ATLAS
// ============================================================================
function createConcreteFloorTextures() {
  const size = 512;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  dCtx.fillStyle = '#3c3e42';
  dCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 4;
    const shade = 45 + Math.floor(Math.random() * 42);
    dCtx.fillStyle = `rgba(${shade},${shade + 1},${shade + 3},0.32)`;
    dCtx.fillRect(x, y, r, r);

    const bVal = 100 + Math.floor(Math.random() * 65);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, y, r, r);
  }

  for (let s = 0; s < 5; s++) {
    const sx = 60 + Math.random() * (size - 120);
    const sy = 60 + Math.random() * (size - 120);
    const rad = 30 + Math.random() * 55;
    const grad = dCtx.createRadialGradient(sx, sy, 4, sx, sy, rad);
    grad.addColorStop(0, 'rgba(18, 17, 15, 0.58)');
    grad.addColorStop(0.6, 'rgba(28, 26, 22, 0.25)');
    grad.addColorStop(1, 'rgba(28, 26, 22, 0)');
    dCtx.fillStyle = grad;
    dCtx.beginPath();
    dCtx.arc(sx, sy, rad, 0, Math.PI * 2);
    dCtx.fill();
  }

  dCtx.strokeStyle = 'rgba(20, 20, 22, 0.55)';
  bCtx.strokeStyle = '#202020';
  for (let c = 0; c < 4; c++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    dCtx.lineWidth = 1.5;
    bCtx.lineWidth = 2.2;
    dCtx.beginPath();
    bCtx.beginPath();
    dCtx.moveTo(cx, cy);
    bCtx.moveTo(cx, cy);
    for (let seg = 0; seg < 10; seg++) {
      cx += (Math.random() - 0.5) * 65;
      cy += (Math.random() - 0.5) * 65;
      dCtx.lineTo(cx, cy);
      bCtx.lineTo(cx, cy);
    }
    dCtx.stroke();
    bCtx.stroke();
  }

  const map = srgb(new THREE.CanvasTexture(diffCanvas));
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  bumpMap.repeat.set(4, 4);
  return { map, bumpMap };
}

function createCinderblockWallTextures() {
  const size = 512;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  dCtx.fillStyle = '#47574c';
  dCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const bh = size / rows;
  const bw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const tint = Math.floor((Math.random() - 0.5) * 18);
      dCtx.fillStyle = `rgb(${68 + tint}, ${84 + tint}, ${73 + tint})`;
      dCtx.fillRect(x + 3, y + 3, bw - 6, bh - 6);

      dCtx.strokeStyle = 'rgba(34, 38, 35, 0.75)';
      dCtx.lineWidth = 4;
      dCtx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);

      bCtx.strokeStyle = '#303030';
      bCtx.lineWidth = 5;
      bCtx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  }

  for (let p = 0; p < 16; p++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const pw = 24 + Math.random() * 65;
    const ph = 18 + Math.random() * 45;
    dCtx.fillStyle = 'rgba(135, 132, 124, 0.42)';
    dCtx.beginPath();
    dCtx.ellipse(px, py, pw * 0.5, ph * 0.5, Math.random() * Math.PI, 0, Math.PI * 2);
    dCtx.fill();

    bCtx.fillStyle = '#555555';
    bCtx.beginPath();
    bCtx.ellipse(px, py, pw * 0.5, ph * 0.5, 0, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = srgb(new THREE.CanvasTexture(diffCanvas));
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  bumpMap.repeat.set(3, 2);
  return { map, bumpMap };
}

function createCorrugatedMetalTextures() {
  const size = 256;
  const diff = document.createElement('canvas');
  diff.width = size;
  diff.height = size;
  const ctx = diff.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d');

  for (let x = 0; x < size; x++) {
    const wave = Math.sin((x / size) * Math.PI * 20);
    const shade = Math.floor(62 + wave * 24);
    ctx.fillStyle = `rgb(${shade - 6}, ${shade + 4}, ${shade + 10})`;
    ctx.fillRect(x, 0, 1, size);

    const bVal = Math.floor(128 + wave * 110);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, 0, 1, size);
  }

  for (let r = 0; r < 45; r++) {
    const rx = Math.random() * size;
    const ry = Math.random() * size;
    const rad = 5 + Math.random() * 24;
    const grad = ctx.createRadialGradient(rx, ry, 1, rx, ry, rad);
    grad.addColorStop(0, 'rgba(118, 52, 22, 0.65)');
    grad.addColorStop(1, 'rgba(118, 52, 22, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = srgb(new THREE.CanvasTexture(diff));
  const bumpMap = new THREE.CanvasTexture(bump);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  bumpMap.repeat.set(3, 2);
  return { map, bumpMap };
}

function createBaizeTableTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#1f5e3b');
  grad.addColorStop(0.75, '#17472c');
  grad.addColorStop(1, '#0f301d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(218, 184, 102, 0.38)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32, 32, size - 64, size - 64);

  ctx.fillStyle = 'rgba(218, 184, 102, 0.22)';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ჯოკერი • თბილისი', size / 2, size / 2 + 10);

  return srgb(new THREE.CanvasTexture(canvas));
}

function createGeorgianFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(0, 0, 512, 340);
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(226, 0, 60, 340);
  ctx.fillRect(0, 140, 512, 60);
  const bolnur = (cx, cy) => {
    ctx.fillRect(cx - 7, cy - 30, 14, 60);
    ctx.fillRect(cx - 30, cy - 7, 60, 14);
  };
  bolnur(113, 70);
  bolnur(399, 70);
  bolnur(113, 270);
  bolnur(399, 270);
  // Old cloth: a little grime and fold lines.
  ctx.fillStyle = 'rgba(60, 45, 30, 0.12)';
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 340, 10 + Math.random() * 35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 113);
  ctx.lineTo(512, 113);
  ctx.moveTo(0, 226);
  ctx.lineTo(512, 226);
  ctx.stroke();
  return srgb(new THREE.CanvasTexture(canvas));
}

export function createLegendaryBoardTexture(names: string[] = []) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 768, 512);
  grad.addColorStop(0, '#1c1917');
  grad.addColorStop(0.5, '#262320');
  grad.addColorStop(1, '#181614');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 512);

  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * 768, Math.random() * 512, 3, 3);
  }

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 732, 476);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 712, 456);

  ctx.font = 'bold 26px serif';
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'center';
  ctx.fillText('♠', 52, 60);
  ctx.fillText('♣', 716, 60);
  ctx.fillStyle = '#ef4444';
  ctx.fillText('♥', 52, 468);
  ctx.fillText('♦', 716, 468);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('★ ლეგენდარული მოთამაშეები ★', 384, 72);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, 92);
  ctx.lineTo(678, 92);
  ctx.stroke();

  const legends = names.slice(0, 9);

  const suits = ['♠', '♥', '♦', '♣', '★', '♠', '♥', '♦', '♣'];
  const startY = 168;
  const rowGap = 108;
  const colX = [175, 384, 593];

  legends.forEach((name, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = colX[col];
    const y = startY + row * rowGap;

    ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
    drawRoundedRect(ctx, x - 86, y - 38, 172, 64, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '18px serif';
    ctx.fillStyle = suits[idx] === '♥' || suits[idx] === '♦' ? '#f87171' : '#fbbf24';
    ctx.fillText(suits[idx], x, y - 16);

    ctx.fillStyle = '#fafaf9';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.fillText(name, x, y + 16, 160);
  });

  ctx.fillStyle = 'rgba(214, 211, 209, 0.65)';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('თბილისი • გარაჟის დიდების დაფა • 2002', 384, 464);

  return srgb(new THREE.CanvasTexture(canvas));
}

const cardTextureCache = {};

function drawOldSchoolCardCanvas(card) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  // Aged yellowed parchment base
  const paperGrad = ctx.createRadialGradient(128, 180, 30, 128, 180, 220);
  paperGrad.addColorStop(0, '#efe5cd');
  paperGrad.addColorStop(0.7, '#e5d6b5');
  paperGrad.addColorStop(1, '#d3be94');
  ctx.fillStyle = paperGrad;
  drawRoundedRect(ctx, 3, 3, 250, 354, 16);
  ctx.fill();

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 360;
    ctx.fillStyle =
      Math.random() > 0.45 ? 'rgba(110, 82, 48, 0.06)' : 'rgba(255, 250, 238, 0.14)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  for (let s = 0; s < 5; s++) {
    ctx.fillStyle = 'rgba(120, 85, 45, 0.055)';
    ctx.beginPath();
    ctx.arc(20 + Math.random() * 216, 20 + Math.random() * 320, 8 + Math.random() * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = card.isJoker ? '#7c2d12' : '#443627';
  ctx.lineWidth = card.isJoker ? 4.5 : 3;
  drawRoundedRect(ctx, 6, 6, 244, 348, 13);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(120, 88, 52, 0.45)';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, 13, 13, 230, 334, 9);
  ctx.stroke();

  const suitSymbols = { spades: '♠', clubs: '♣', hearts: '♥', diamonds: '♦' };
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const inkColor = isRed ? '#8f1d1d' : '#1c1917';
  const goldAccent = '#a16207';
  const navyAccent = '#1e3a5f';

  const drawPip = (x, y, size, inverted = false) => {
    ctx.save();
    ctx.translate(x, y);
    if (inverted) ctx.rotate(Math.PI);
    ctx.fillStyle = inkColor;
    ctx.font = `${size}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(suitSymbols[card.suit], 0, 0);
    ctx.restore();
  };

  if (card.isJoker) {
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 46, 172, 268);
    ctx.strokeStyle = goldAccent;
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 50, 164, 260);

    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', 26, 36);
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(card.suit === 'spades' ? '6♠' : '6♣', 26, 58);

    ctx.save();
    ctx.translate(230, 324);
    ctx.rotate(Math.PI);
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('★', 0, 0);
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(card.suit === 'spades' ? '6♠' : '6♣', 0, 22);
    ctx.restore();

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(82, 226);
    ctx.lineTo(104, 206);
    ctx.lineTo(128, 222);
    ctx.lineTo(152, 206);
    ctx.lineTo(174, 226);
    ctx.lineTo(156, 244);
    ctx.lineTo(128, 234);
    ctx.lineTo(100, 244);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#f5ebd6';
    ctx.beginPath();
    ctx.ellipse(128, 178, 28, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(117, 170, 3.2, 0, Math.PI * 2);
    ctx.arc(139, 170, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#8f1d1d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(128, 184, 14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = '#8f1d1d';
    ctx.beginPath();
    ctx.moveTo(96, 156);
    ctx.quadraticCurveTo(78, 118, 68, 134);
    ctx.quadraticCurveTo(88, 138, 108, 146);
    ctx.lineTo(128, 92);
    ctx.lineTo(148, 146);
    ctx.quadraticCurveTo(168, 138, 188, 134);
    ctx.quadraticCurveTo(178, 118, 160, 156);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#d97706';
    [
      [66, 135],
      [128, 88],
      [190, 135]
    ].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = '#292524';
    ctx.fillRect(54, 256, 148, 36);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 258, 144, 32);

    ctx.fillStyle = '#f5ebd6';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('ჯოკერი • JOKER', 128, 279);
  } else {
    ctx.fillStyle = inkColor;
    ctx.font = 'bold 31px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.label, 29, 44);
    ctx.font = '26px Georgia, serif';
    ctx.fillText(suitSymbols[card.suit], 29, 71);

    ctx.save();
    ctx.translate(227, 316);
    ctx.rotate(Math.PI);
    ctx.font = 'bold 31px Georgia, "Times New Roman", serif';
    ctx.fillText(card.label, 0, 0);
    ctx.font = '26px Georgia, serif';
    ctx.fillText(suitSymbols[card.suit], 0, 27);
    ctx.restore();

    if (card.rank >= 11 && card.rank <= 13) {
      const frameX = 48;
      const frameY = 44;
      const frameW = 160;
      const frameH = 272;

      ctx.fillStyle = '#f3ead6';
      ctx.fillRect(frameX, frameY, frameW, frameH);
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(frameX, frameY, frameW, frameH);
      ctx.strokeStyle = goldAccent;
      ctx.lineWidth = 1;
      ctx.strokeRect(frameX + 4, frameY + 4, frameW - 8, frameH - 8);

      [false, true].forEach((isBottom) => {
        ctx.save();
        if (isBottom) {
          ctx.translate(128, 180);
          ctx.rotate(Math.PI);
          ctx.translate(-128, -180);
        }

        ctx.beginPath();
        ctx.rect(frameX + 4, frameY + 4, frameW - 8, frameH / 2 - 4);
        ctx.clip();

        ctx.fillStyle = isRed ? '#8f1d1d' : navyAccent;
        ctx.beginPath();
        ctx.moveTo(64, 180);
        ctx.lineTo(76, 126);
        ctx.lineTo(180, 126);
        ctx.lineTo(192, 180);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.moveTo(92, 126);
        ctx.lineTo(148, 180);
        ctx.lineTo(164, 180);
        ctx.lineTo(108, 126);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f3e5c8';
        ctx.beginPath();
        ctx.ellipse(128, 102, 19, 23, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (card.rank === 13) {
          ctx.fillStyle = '#44403c';
          ctx.beginPath();
          ctx.arc(128, 110, 17, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.fill();
        }

        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.arc(121, 98, 2, 0, Math.PI * 2);
        ctx.arc(135, 98, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.moveTo(108, 84);
        ctx.lineTo(112, 66);
        ctx.lineTo(121, 77);
        ctx.lineTo(128, 62);
        ctx.lineTo(135, 77);
        ctx.lineTo(144, 66);
        ctx.lineTo(148, 84);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (card.rank === 13) {
          ctx.strokeStyle = '#57534e';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(168, 176);
          ctx.lineTo(168, 82);
          ctx.stroke();
          ctx.strokeStyle = '#d97706';
          ctx.beginPath();
          ctx.moveTo(158, 148);
          ctx.lineTo(178, 148);
          ctx.stroke();
        } else if (card.rank === 12) {
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.arc(166, 122, 8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(168, 178);
          ctx.lineTo(168, 76);
          ctx.stroke();
        }

        drawPip(frameX + 18, frameY + 20, 20, false);
        ctx.restore();
      });

      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(frameX, 180);
      ctx.lineTo(frameX + frameW, 180);
      ctx.stroke();
    } else if (card.rank === 14) {
      if (card.suit === 'spades') {
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(128, 180, 56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = goldAccent;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(128, 180, 62, 0, Math.PI * 2);
        ctx.stroke();
        drawPip(128, 182, 92, false);
      } else {
        ctx.strokeStyle = 'rgba(143, 29, 29, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(128, 180, 50, 0, Math.PI * 2);
        ctx.stroke();
        drawPip(128, 182, 88, false);
      }
    } else {
      const colL = 86;
      const colR = 170;
      const colM = 128;
      const pipSize = 38;

      if (card.rank === 6) {
        [82, 180].forEach((y) => {
          drawPip(colL, y, pipSize, false);
          drawPip(colR, y, pipSize, false);
        });
        drawPip(colL, 278, pipSize, true);
        drawPip(colR, 278, pipSize, true);
      } else if (card.rank === 7) {
        [82, 180].forEach((y) => {
          drawPip(colL, y, pipSize, false);
          drawPip(colR, y, pipSize, false);
        });
        drawPip(colM, 130, pipSize, false);
        drawPip(colL, 278, pipSize, true);
        drawPip(colR, 278, pipSize, true);
      } else if (card.rank === 8) {
        [82, 180].forEach((y) => {
          drawPip(colL, y, pipSize, false);
          drawPip(colR, y, pipSize, false);
        });
        drawPip(colM, 130, pipSize, false);
        drawPip(colM, 230, pipSize, true);
        drawPip(colL, 278, pipSize, true);
        drawPip(colR, 278, pipSize, true);
      } else if (card.rank === 9) {
        [76, 145].forEach((y) => {
          drawPip(colL, y, 34, false);
          drawPip(colR, y, 34, false);
        });
        drawPip(colM, 180, 36, false);
        [215, 284].forEach((y) => {
          drawPip(colL, y, 34, true);
          drawPip(colR, y, 34, true);
        });
      } else if (card.rank === 10) {
        [76, 145].forEach((y) => {
          drawPip(colL, y, 34, false);
          drawPip(colR, y, 34, false);
        });
        drawPip(colM, 110, 34, false);
        drawPip(colM, 250, 34, true);
        [215, 284].forEach((y) => {
          drawPip(colL, y, 34, true);
          drawPip(colR, y, 34, true);
        });
      }
    }
  }

  return canvas;
}

export function createCardFaceTexture(card: any): any {
  if (cardTextureCache[card.id]) return cardTextureCache[card.id];
  const canvas = drawOldSchoolCardCanvas(card);
  const tex = srgb(new THREE.CanvasTexture(canvas));
  tex.anisotropy = 4;
  cardTextureCache[card.id] = tex;
  return tex;
}


let cachedCardBackTexture = null;
export function createCardBackTexture() {
  if (cachedCardBackTexture) return cachedCardBackTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e6d8b8';
  drawRoundedRect(ctx, 3, 3, 250, 354, 16);
  ctx.fill();

  ctx.fillStyle = '#6b1818';
  drawRoundedRect(ctx, 14, 14, 228, 332, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(235, 214, 168, 0.55)';
  ctx.lineWidth = 1.2;
  for (let y = 24; y < 336; y += 14) {
    for (let x = 24; x < 232; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x + 7, y);
      ctx.lineTo(x + 14, y + 7);
      ctx.lineTo(x + 7, y + 14);
      ctx.lineTo(x, y + 7);
      ctx.closePath();
      ctx.stroke();
    }
  }

  ctx.strokeStyle = '#d9b36c';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, 20, 216, 320);

  ctx.fillStyle = '#4a1010';
  ctx.beginPath();
  ctx.arc(128, 180, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9b36c';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 180, 32, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ebd6a8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ჯოკერი', 128, 186);

  cachedCardBackTexture = srgb(new THREE.CanvasTexture(canvas));
  return cachedCardBackTexture;
}

// ============================================================================
// 5. ARTICULATED 3D CHARACTER BUILDER (MALE & FEMALE + DETAILED HAIRSTYLES)
// ============================================================================
export function buildArticulatedCharacter(config: any, isHuman = false): any {
  const root = new THREE.Group();
  const isFemale = config.gender === 'female';

  const skinMat = new THREE.MeshStandardMaterial({
    color: config.skinTone || '#dfb18c',
    roughness: 0.56,
    metalness: 0.04
  });
  const warmCheekMat = new THREE.MeshStandardMaterial({
    color: isFemale ? '#d88c7e' : '#c98d72',
    roughness: 0.6,
    transparent: true,
    opacity: isFemale ? 0.35 : 0.16
  });

  const outfitStyles = {
    tracksuit_black: { main: '#16181d', stripe: '#f8fafc', trim: '#cbd5e1', metal: false },
    tracksuit_navy: { main: '#172554', stripe: '#38bdf8', trim: '#e2e8f0', metal: false },
    tracksuit_burgundy: { main: '#4c0519', stripe: '#fbbf24', trim: '#fef3c7', metal: false },
    leather_jacket: { main: '#1c1917', stripe: '#57534e', trim: '#d6d3d1', metal: true },
    turtleneck_olive: { main: '#365314', stripe: '#3f6212', trim: '#d9f99d', metal: false },
    velour_pink: { main: '#831843', stripe: '#f9a8d4', trim: '#fce7f3', metal: false },
    denim_jacket: { main: '#1e3a8a', stripe: '#93c5fd', trim: '#dbeafe', metal: false }
  };
  const style = outfitStyles[config.outfit] || outfitStyles.tracksuit_black;

  const torsoMat = new THREE.MeshStandardMaterial({
    color: style.main,
    roughness: style.metal ? 0.32 : 0.72,
    metalness: style.metal ? 0.28 : 0.04
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: style.stripe,
    roughness: 0.45
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isFemale && config.outfit === 'velour_pink' ? '#701a75' : '#111317',
    roughness: 0.8
  });

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.19 : 0.21, isFemale ? 0.2 : 0.21, 0.15, 16),
    pantsMat
  );
  pelvis.scale.set(1, 1, 0.72);
  pelvis.position.set(0, 0.52, 0);
  pelvis.castShadow = true;
  root.add(pelvis);

  const leftLegGroup = new THREE.Group();
  leftLegGroup.position.set(isFemale ? -0.11 : -0.13, 0.52, 0.1);
  const thighL = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.072 : 0.082, isFemale ? 0.062 : 0.07, 0.42, 14),
    pantsMat
  );
  thighL.rotation.x = Math.PI / 2;
  thighL.position.set(0, 0, 0.2);
  const shinL = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.058 : 0.065, isFemale ? 0.046 : 0.055, 0.44, 14),
    pantsMat
  );
  shinL.position.set(0, -0.22, 0.38);
  const shoeL = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.095 : 0.11, 0.08, 0.23),
    new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.38 })
  );
  shoeL.position.set(0, -0.44, 0.43);
  leftLegGroup.add(thighL, shinL, shoeL);
  root.add(leftLegGroup);

  const rightLegGroup = leftLegGroup.clone();
  rightLegGroup.position.set(isFemale ? 0.11 : 0.13, 0.52, 0.1);
  root.add(rightLegGroup);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.58, 0);
  root.add(torsoPivot);

  const baseWidth = config.faceStructure === 'broad' ? 0.48 : config.faceStructure === 'angular' ? 0.42 : 0.45;
  const chestWidth = isFemale ? baseWidth * 0.82 : baseWidth;
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(chestWidth * 0.55, chestWidth * (isFemale ? 0.4 : 0.45), 0.52, 20),
    torsoMat
  );
  chest.position.set(0, 0.26, 0);
  chest.scale.set(1, 1, isFemale ? 0.64 : 0.68);
  chest.castShadow = true;
  torsoPivot.add(chest);

  [-1, 1].forEach((side) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.068 : 0.082, 14, 14), torsoMat);
    cap.position.set(side * (chestWidth * 0.52), 0.48, 0);
    torsoPivot.add(cap);
  });

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.098 : 0.115, isFemale ? 0.12 : 0.138, 0.085, 16),
    torsoMat
  );
  collar.position.set(0, 0.53, 0.01);
  torsoPivot.add(collar);

  if (config.outfit?.startsWith('tracksuit') || config.outfit === 'velour_pink') {
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.46, 0.02), stripeMat);
    zip.position.set(0, 0.27, chestWidth * 0.34);
    torsoPivot.add(zip);
  }

  if (config.chain && config.chain !== 'none') {
    const chainMat = new THREE.MeshStandardMaterial({
      color: config.chain === 'gold' ? '#f59e0b' : '#e2e8f0',
      metalness: 0.9,
      roughness: 0.18
    });
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(isFemale ? 0.095 : 0.11, isFemale ? 0.007 : 0.01, 10, 28),
      chainMat
    );
    chain.rotation.x = Math.PI * 0.36;
    chain.position.set(0, 0.46, 0.082);
    torsoPivot.add(chain);
  }

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.052 : 0.064, isFemale ? 0.062 : 0.076, 0.13, 16),
    skinMat
  );
  neck.position.set(0, 0.57, 0.01);
  torsoPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.66, 0.02);
  torsoPivot.add(headPivot);

  const baseHeadX = config.faceStructure === 'broad' ? 1.05 : config.faceStructure === 'angular' ? 0.93 : 0.98;
  const headScaleX = isFemale ? baseHeadX * 0.91 : baseHeadX;

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132, 28, 24), skinMat);
  cranium.scale.set(headScaleX, isFemale ? 1.08 : 1.1, 1.02);
  cranium.position.set(0, 0.092, -0.004);
  cranium.castShadow = true;
  headPivot.add(cranium);

  const jaw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112 * headScaleX, isFemale ? 0.058 : 0.072, 0.11, 20),
    skinMat
  );
  jaw.scale.set(1, 1, 0.92);
  jaw.position.set(0, 0.032, 0.014);
  headPivot.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.044 : 0.054, 16, 14), skinMat);
  chin.scale.set(isFemale ? 0.95 : 1.15, 0.85, 0.95);
  chin.position.set(0, -0.014, 0.048);
  headPivot.add(chin);

  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), warmCheekMat);
    cheek.position.set(side * 0.068 * headScaleX, 0.058, 0.092);
    headPivot.add(cheek);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), skinMat);
    ear.scale.set(0.42, 1.15, 0.72);
    ear.position.set(side * 0.128 * headScaleX, 0.075, -0.008);
    headPivot.add(ear);
  });

  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.052, 10), skinMat);
  noseBridge.rotation.x = -0.24;
  noseBridge.position.set(0, 0.082, 0.124);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.015 : 0.018, 12, 12), skinMat);
  noseTip.position.set(0, 0.058, 0.135);
  headPivot.add(noseBridge, noseTip);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.15 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: isFemale ? '#3b2f2f' : '#29201c',
    roughness: 0.12
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.05 });
  const browMat = new THREE.MeshStandardMaterial({
    color: config.hairColor || '#1c1917',
    roughness: 0.75
  });

  const createEye = (side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.044 * headScaleX, 0.095, 0.112);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.02 : 0.0185, 14, 14), eyeWhiteMat);
    sclera.scale.set(1.08, 0.86, 0.85);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 12, 12), irisMat);
    iris.position.set(0, 0, 0.011);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 10), pupilMat);
    pupil.position.set(0, 0, 0.0145);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(isFemale ? 0.0212 : 0.0195, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
      skinMat
    );
    lid.scale.set(1.1, 0.88, 0.9);
    lid.rotation.x = -0.18;

    eyeGroup.add(sclera, iris, pupil, lid);
    return eyeGroup;
  };

  const leftEye = createEye(-1);
  const rightEye = createEye(1);

  const leftBrow = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, isFemale ? 0.006 : 0.0095, 0.014),
    browMat
  );
  leftBrow.position.set(-0.045 * headScaleX, 0.118, 0.118);
  leftBrow.rotation.z = 0.07;

  const rightBrow = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, isFemale ? 0.006 : 0.0095, 0.014),
    browMat
  );
  rightBrow.position.set(0.045 * headScaleX, 0.118, 0.118);
  rightBrow.rotation.z = -0.07;

  const lipMat = new THREE.MeshStandardMaterial({
    color: isFemale ? '#be185d' : '#9a5b52',
    roughness: isFemale ? 0.35 : 0.55
  });
  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.023 : 0.025, 14, 10), lipMat);
  upperLip.scale.set(1.25, 0.32, 0.55);
  upperLip.position.set(0, 0.028, 0.116);

  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.021 : 0.023, 14, 10), lipMat);
  lowerLip.scale.set(1.15, 0.36, 0.55);
  lowerLip.position.set(0, 0.021, 0.115);

  headPivot.add(leftEye, rightEye, leftBrow, rightBrow, upperLip, lowerLip);

  if (isFemale && config.earrings && config.earrings !== 'none') {
    const earMat = new THREE.MeshStandardMaterial({
      color: config.earrings === 'gold_hoops' ? '#f59e0b' : '#e2e8f0',
      metalness: 0.92,
      roughness: 0.15
    });
    const earGeo =
      config.earrings === 'gold_hoops'
        ? new THREE.TorusGeometry(0.02, 0.003, 10, 20)
        : new THREE.SphereGeometry(0.01, 10, 10);
    const earL = new THREE.Mesh(earGeo, earMat);
    earL.position.set(-0.132 * headScaleX, 0.054, -0.008);
    earL.rotation.y = Math.PI / 2;
    const earR = earL.clone();
    earR.position.set(0.132 * headScaleX, 0.054, -0.008);
    headPivot.add(earL, earR);
  }

  const hairColor = config.hairColor || '#171515';
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.55,
    metalness: 0.08
  });
  const hairGroup = new THREE.Group();
  headPivot.add(hairGroup);

  if (isFemale) {
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.138, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    crown.scale.set(headScaleX * 1.03, 1.1, 1.05);
    crown.position.set(0, 0.095, -0.012);
    hairGroup.add(crown);

    for (let f = -3; f <= 3; f++) {
      const bang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.007, 0.068, 8), hairMat);
      bang.position.set(f * 0.018 * headScaleX, 0.145, 0.108 - Math.abs(f) * 0.008);
      bang.rotation.set(0.32, 0, f * -0.08);
      hairGroup.add(bang);
    }

    if (config.hairStyle === 'ponytail') {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.026, 0.007, 10, 18),
        new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.4 })
      );
      band.position.set(0, 0.145, -0.135);
      band.rotation.x = 0.4;
      hairGroup.add(band);

      for (let s = 0; s < 7; s++) {
        const ang = (s / 7) * Math.PI * 2;
        const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.006, 0.28, 10), hairMat);
        strand.position.set(
          Math.cos(ang) * 0.016,
          0.02 - (s % 2) * 0.015,
          -0.168 + Math.sin(ang) * 0.016
        );
        strand.rotation.set(0.24 + Math.sin(ang) * 0.06, 0, Math.cos(ang) * 0.08);
        hairGroup.add(strand);
      }
      [-1, 1].forEach((side) => {
        const tendril = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.14, 8), hairMat);
        tendril.position.set(side * 0.105 * headScaleX, 0.06, 0.065);
        tendril.rotation.z = side * -0.08;
        hairGroup.add(tendril);
      });
    } else if (config.hairStyle === 'bob_2000s') {
      for (let i = 0; i < 16; i++) {
        const theta = Math.PI * 0.22 + (i / 15) * Math.PI * 1.56;
        const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.21, 10), hairMat);
        lock.position.set(
          Math.sin(theta) * 0.128 * headScaleX,
          0.025,
          Math.cos(theta) * 0.124 - 0.01
        );
        lock.rotation.z = Math.sin(theta) * -0.08;
        hairGroup.add(lock);
      }
    } else {
      for (let i = 0; i < 18; i++) {
        const theta = Math.PI * 0.25 + (i / 17) * Math.PI * 1.5;
        const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.015, 0.42, 10), hairMat);
        lock.position.set(
          Math.sin(theta) * 0.132 * headScaleX,
          -0.075,
          Math.cos(theta) * 0.126 - 0.015
        );
        lock.rotation.z = Math.sin(theta) * -0.06;
        hairGroup.add(lock);
      }
    }
  } else {
    [-1, 1].forEach((side) => {
      const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.022), hairMat);
      sideburn.position.set(side * 0.124 * headScaleX, 0.082, 0.022);
      hairGroup.add(sideburn);
    });

    if (config.hairStyle === 'buzzcut') {
      const fade = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.47),
        hairMat
      );
      fade.scale.set(headScaleX * 1.01, 1.09, 1.03);
      fade.position.set(0, 0.095, -0.008);
      hairGroup.add(fade);
    } else if (config.hairStyle === 'slicked') {
      const base = new THREE.Mesh(
        new THREE.SphereGeometry(0.138, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5),
        hairMat
      );
      base.scale.set(headScaleX * 1.02, 1.11, 1.06);
      base.position.set(0, 0.097, -0.014);
      hairGroup.add(base);

      for (let r = -3; r <= 3; r++) {
        const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.19, 10), hairMat);
        ridge.rotation.x = Math.PI * 0.46;
        ridge.position.set(r * 0.022 * headScaleX, 0.215 - Math.abs(r) * 0.008, -0.005);
        hairGroup.add(ridge);
      }
    } else if (config.hairStyle === 'curls') {
      for (let c = 0; c < 26; c++) {
        const u = (c * 0.618) % 1;
        const v = (c / 26) * 0.48;
        const theta = u * Math.PI * 2;
        const phi = v * Math.PI;
        const curl = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), hairMat);
        curl.position.set(
          Math.sin(phi) * Math.cos(theta) * 0.138 * headScaleX,
          0.1 + Math.cos(phi) * 0.145,
          Math.sin(phi) * Math.sin(theta) * 0.138 - 0.01
        );
        hairGroup.add(curl);
      }
    } else {
      const topBase = new THREE.Mesh(
        new THREE.SphereGeometry(0.138, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5),
        hairMat
      );
      topBase.scale.set(headScaleX * 1.02, 1.1, 1.05);
      topBase.position.set(0, 0.096, -0.01);
      hairGroup.add(topBase);

      for (let t = 0; t < 16; t++) {
        const row = Math.floor(t / 4);
        const col = (t % 4) - 1.5;
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 8), hairMat);
        tuft.position.set(
          col * 0.036 * headScaleX,
          0.215 - row * 0.012,
          0.065 - row * 0.048
        );
        tuft.rotation.set(0.45 - row * 0.28, 0, col * -0.15);
        hairGroup.add(tuft);
      }
    }
  }

  if (config.hat === 'kepka_black' || config.hat === 'kepka_gray' || config.hat === 'kepka') {
    const capColor = config.hat === 'kepka_gray' ? '#57534e' : '#1c1917';
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.82 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.136, 0.058, 20), capMat);
    crown.scale.set(headScaleX * 1.04, 1, 1.12);
    crown.position.set(0, 0.2, 0.008);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.122, 0.122, 0.012, 20, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      capMat
    );
    brim.position.set(0, 0.175, 0.112);
    headPivot.add(crown, brim);
  }

  if (!isFemale && config.facialHair === 'stubble') {
    const stubbleMat = new THREE.MeshStandardMaterial({
      color: '#262322',
      roughness: 0.9,
      transparent: true,
      opacity: 0.4
    });
    const jawStubble = new THREE.Mesh(
      new THREE.CylinderGeometry(0.114 * headScaleX, 0.062, 0.088, 20),
      stubbleMat
    );
    jawStubble.scale.set(1, 1, 0.94);
    jawStubble.position.set(0, 0.024, 0.017);
    headPivot.add(jawStubble);
  } else if (!isFemale && config.facialHair === 'mustache') {
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.015, 0.02), hairMat);
    stache.position.set(0, 0.04, 0.128);
    headPivot.add(stache);
  } else if (!isFemale && config.facialHair === 'beard') {
    const fullBeard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118 * headScaleX, 0.068, 0.105, 20),
      hairMat
    );
    fullBeard.scale.set(1.02, 1, 0.98);
    fullBeard.position.set(0, 0.02, 0.02);
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.016, 0.022), hairMat);
    stache.position.set(0, 0.04, 0.129);
    headPivot.add(fullBeard, stache);
  }

  if (config.glasses === 'shades' || config.glasses === 'wire') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: config.glasses === 'shades' ? '#09090b' : '#d4af37',
      metalness: 0.85,
      roughness: 0.2
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: config.glasses === 'shades' ? '#18181b' : '#bae6fd',
      transparent: true,
      opacity: config.glasses === 'shades' ? 0.92 : 0.35,
      roughness: 0.1,
      metalness: 0.5
    });
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.01), lensMat);
    lensL.position.set(-0.045 * headScaleX, 0.095, 0.136);
    const lensR = lensL.clone();
    lensR.position.set(0.045 * headScaleX, 0.095, 0.136);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.125 * headScaleX, 0.007, 0.012), frameMat);
    bridge.position.set(0, 0.1, 0.138);
    headPivot.add(lensL, lensR, bridge);
  }

  function createArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (chestWidth * 0.56), 0.47, 0);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.3, 14), torsoMat);
    upperArm.position.set(0, -0.14, 0);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    if (config.outfit?.startsWith('tracksuit')) {
      const armStripe = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.28, 0.02), stripeMat);
      armStripe.position.set(side * 0.05, -0.14, 0);
      shoulder.add(armStripe);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.036, 0.28, 14), torsoMat);
    forearm.position.set(0, -0.13, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.275, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.055, 0.026), skinMat);
    handGroup.add(palm);
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.034, 8), skinMat);
      finger.position.set((-1.5 + f) * 0.013, -0.042, 0.004);
      finger.rotation.x = 0.25;
      handGroup.add(finger);
    }
    elbow.add(handGroup);

    if (side === 1 && config.ring) {
      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.014, 0.004, 8, 14),
        new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.92, roughness: 0.15 })
      );
      ringMesh.position.set(0.013, -0.295, 0.015);
      elbow.add(ringMesh);
    }

    return { shoulder, elbow, hand: handGroup };
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoPivot.add(leftArm.shoulder, rightArm.shoulder);

  const cardFanGroup = new THREE.Group();
  cardFanGroup.position.set(0, -0.02, 0.06);
  leftArm.hand.add(cardFanGroup);

  const cardBackTex = createCardBackTexture();
  const heldCardMeshes = [];
  for (let i = 0; i < 9; i++) {
    const cm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.088, 0.128),
      new THREE.MeshStandardMaterial({ map: cardBackTex, roughness: 0.4, side: THREE.DoubleSide })
    );
    cm.visible = false;
    cardFanGroup.add(cm);
    heldCardMeshes.push(cm);
  }

  root.userData = {
    torsoPivot,
    headPivot,
    leftBrow,
    rightBrow,
    leftArm,
    rightArm,
    rightLegGroup,
    cardFanGroup,
    heldCardMeshes,
    habit: config.habit || 'stoic',
    isHuman
  };

  return root;
}

// ============================================================================
// 6. 3D GARAGE ENVIRONMENT & PROPS BUILDER
// ============================================================================
export function buildGarageEnvironment(scene: any, legendNames: string[] = []): any {
  const floorTex = createConcreteFloorTextures();
  const wallTex = createCinderblockWallTextures();
  const doorTex = createCorrugatedMetalTextures();
  const baizeTex = createBaizeTableTexture();
  const flagTex = createGeorgianFlagTexture();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.02,
      roughness: 0.88,
      metalness: 0.06
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshStandardMaterial({ color: '#24211e', roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.7;
  ceiling.userData.overhead = true;
  scene.add(ceiling);

  const beamMat = new THREE.MeshStandardMaterial({ color: '#38281c', roughness: 0.85 });
  for (let z = -4; z <= 4; z += 2) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11, 0.16, 0.14), beamMat);
    beam.position.set(0, 3.62, z);
    beam.userData.overhead = true;
    scene.add(beam);
  }

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.86
  });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.7), wallMat);
  backWall.position.set(0, 1.85, -4.6);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.7), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4.6, 1.85, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.7), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(4.6, 1.85, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  const doorMat = new THREE.MeshStandardMaterial({
    map: doorTex.map,
    bumpMap: doorTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.55,
    metalness: 0.65
  });
  const garageDoor = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 3.3), doorMat);
  garageDoor.rotation.y = Math.PI;
  garageDoor.position.set(0, 1.65, 4.58);
  scene.add(garageDoor);

  // Courtyard daylight sliver revealed when the metal garage door rattles slightly open
  const doorLightSliver = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 0.42),
    new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.0 })
  );
  doorLightSliver.rotation.y = Math.PI;
  doorLightSliver.position.set(0, 0.21, 4.61);
  scene.add(doorLightSliver);

  const windowFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.9, 1.8),
    new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.8 })
  );
  windowFrame.position.set(4.55, 2.75, -0.6);
  const windowPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 0.78),
    new THREE.MeshBasicMaterial({ color: '#47688a' })
  );
  windowPane.rotation.y = -Math.PI / 2;
  windowPane.position.set(4.48, 2.75, -0.6);
  scene.add(windowFrame, windowPane);

  const tableGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#452715', roughness: 0.65 });
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 1.78), woodMat);
  tabletop.position.y = 0.74;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  tableGroup.add(tabletop);

  const baizeTop = new THREE.Mesh(
    new THREE.PlaneGeometry(1.64, 1.64),
    new THREE.MeshStandardMaterial({ map: baizeTex, roughness: 0.92 })
  );
  baizeTop.rotation.x = -Math.PI / 2;
  baizeTop.position.y = 0.777;
  baizeTop.receiveShadow = true;
  tableGroup.add(baizeTop);

  [
    [-0.76, -0.76],
    [0.76, -0.76],
    [-0.76, 0.76],
    [0.76, 0.76]
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), woodMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });
  scene.add(tableGroup);

  const chairConfigs = [
    { pos: [0, 0, 1.24], rotY: Math.PI, color: '#3b2416' },
    { pos: [-1.24, 0, 0], rotY: Math.PI / 2, color: '#1e293b' },
    { pos: [0, 0, -1.24], rotY: 0, color: '#52525b' },
    { pos: [1.24, 0, 0], rotY: -Math.PI / 2, color: '#4c1d1d' }
  ];
  chairConfigs.forEach((ch) => {
    const cg = new THREE.Group();
    cg.position.set(...ch.pos);
    cg.rotation.y = ch.rotY;
    const cMat = new THREE.MeshStandardMaterial({ color: ch.color, roughness: 0.75 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), cMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.05), cMat);
    back.position.set(0, 0.72, -0.2);
    cg.add(seat, back);
    [
      [-0.19, -0.18],
      [0.19, -0.18],
      [-0.19, 0.18],
      [0.19, 0.18]
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), cMat);
      leg.position.set(x, 0.23, z);
      cg.add(leg);
    });
    scene.add(cg);
  });

  // Lightweight glass material (avoids multi-pass transmission bottleneck for instant preview)
  const bottleGlass = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.18,
    metalness: 0.15,
    transparent: true,
    opacity: 0.62
  });
  const vodkaBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.24, 16), bottleGlass);
  vodkaBottle.position.set(-0.56, 0.9, -0.52);
  vodkaBottle.userData.interactiveProp = 'bottle';
  const bottleNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.08, 12), bottleGlass);
  bottleNeck.position.set(-0.56, 1.05, -0.52);
  bottleNeck.userData.interactiveProp = 'bottle';
  const bottleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12),
    new THREE.MeshStandardMaterial({ color: '#dc2626', metalness: 0.6 })
  );
  bottleCap.position.set(-0.56, 1.1, -0.52);
  bottleCap.userData.interactiveProp = 'bottle';
  scene.add(vodkaBottle, bottleNeck, bottleCap);

  [
    [-0.44, -0.46],
    [-0.48, -0.62],
    [0.54, 0.52],
    [0.44, 0.62]
  ].forEach(([sx, sz]) => {
    const shot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.017, 0.052, 12), bottleGlass);
    shot.position.set(sx, 0.805, sz);
    shot.userData.interactiveProp = 'bottle';
    scene.add(shot);
  });

  const ashtray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.048, 0.024, 16),
    new THREE.MeshStandardMaterial({ color: '#57534e', metalness: 0.5, roughness: 0.4 })
  );
  ashtray.position.set(0.56, 0.79, -0.52);
  ashtray.userData.interactiveProp = 'ashtray';
  const cig = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.065, 8),
    new THREE.MeshStandardMaterial({ color: '#f8fafc' })
  );
  cig.rotation.z = Math.PI / 2.3;
  cig.position.set(0.56, 0.808, -0.52);
  cig.userData.interactiveProp = 'ashtray';
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.0045, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#f97316' })
  );
  ember.position.set(0.59, 0.815, -0.52);
  ember.userData.interactiveProp = 'ashtray';
  scene.add(ashtray, cig, ember);

  // Rising Cigarette Smoke Wisps above the Ashtray
  const smokeCount = 26;
  const smokeGeo = new THREE.BufferGeometry();
  const smokePos = new Float32Array(smokeCount * 3);
  const smokeMeta = [];
  for (let i = 0; i < smokeCount; i++) {
    const phase = i / smokeCount;
    smokePos[i * 3] = 0.59 + Math.sin(phase * 6) * 0.015;
    smokePos[i * 3 + 1] = 0.825 + phase * 0.85;
    smokePos[i * 3 + 2] = -0.52 + Math.cos(phase * 6) * 0.015;
    smokeMeta.push({ phase, speed: 0.16 + Math.random() * 0.08 });
  }
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokeParticles = new THREE.Points(
    smokeGeo,
    new THREE.PointsMaterial({
      color: '#cbd5e1',
      size: 0.036,
      transparent: true,
      opacity: 0.24
    })
  );
  smokeParticles.userData = { smokeMeta };
  scene.add(smokeParticles);

  // Physical 3D Brass Dealer Button ("D") on the Table
  const dealerToken = new THREE.Group();
  const tokenDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.012, 20),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.85, roughness: 0.22 })
  );
  const tokenInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.014, 16),
    new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.5 })
  );
  dealerToken.add(tokenDisc, tokenInner);
  dealerToken.position.set(-0.22, 0.784, 0.58);
  scene.add(dealerToken);

  // Subtle Illuminated Center Table Ring (pulses gold/sky during Joker/Bez)
  const centerTableRing = new THREE.Mesh(
    new THREE.RingGeometry(0.41, 0.425, 48),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    })
  );
  centerTableRing.rotation.x = -Math.PI / 2;
  centerTableRing.position.set(0, 0.779, 0);
  scene.add(centerTableRing);

  // Georgian Flag & Tbilisi Garage Hall of Fame Board on Back Cinderblock Wall
  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.92),
    new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.85 })
  );
  flagMesh.position.set(-1.65, 2.25, -4.57);
  scene.add(flagMesh);

  const legendBoardTex = createLegendaryBoardTexture(legendNames);
  const legendBoardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.16),
    new THREE.MeshStandardMaterial({ map: legendBoardTex, roughness: 0.65 })
  );
  legendBoardMesh.position.set(1.55, 2.2, -4.57);
  scene.add(legendBoardMesh);

  // Stack of 4 Old Tires in the Back-Left Garage Corner
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.88 });
  for (let t = 0; t < 4; t++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 12, 24), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(-3.85, 0.08 + t * 0.16, -3.85);
    tire.castShadow = true;
    tire.receiveShadow = true;
    scene.add(tire);
  }

  // Stray courtyard cat watching from top of the tire stack during Garage Door Cameo
  const strayCatGroup = new THREE.Group();
  strayCatGroup.position.set(-3.85, 0.64, -3.85);
  strayCatGroup.rotation.y = Math.PI * 0.25;
  strayCatGroup.visible = false;

  const catFurMat = new THREE.MeshStandardMaterial({ color: '#3f3b37', roughness: 0.85 });
  const catBellyMat = new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 0.85 });
  const catEyeMat = new THREE.MeshBasicMaterial({ color: '#a3e635' });

  const catBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.26, 12), catFurMat);
  catBody.position.set(0, 0.13, 0);
  catBody.rotation.x = 0.18;
  const catChest = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), catBellyMat);
  catChest.position.set(0, 0.15, 0.045);

  const catHead = new THREE.Group();
  catHead.position.set(0, 0.29, 0.04);
  const catSkull = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), catFurMat);
  catSkull.scale.set(1.08, 0.95, 1.02);
  catHead.add(catSkull);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.055, 4), catFurMat);
    ear.position.set(side * 0.042, 0.068, 0);
    ear.rotation.z = side * -0.22;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), catEyeMat);
    eye.position.set(side * 0.026, 0.012, 0.064);
    catHead.add(ear, eye);
  });

  const catTail = new THREE.Group();
  catTail.position.set(0, 0.05, -0.09);
  const tailSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.18, 8), catFurMat);
  tailSeg1.position.set(0, 0.07, -0.04);
  tailSeg1.rotation.x = -0.55;
  const tailSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.14, 8), catFurMat);
  tailSeg2.position.set(0, 0.17, -0.08);
  tailSeg2.rotation.x = -0.15;
  catTail.add(tailSeg1, tailSeg2);

  strayCatGroup.add(catBody, catChest, catHead, catTail);
  strayCatGroup.traverse((child) => {
    child.userData.interactiveProp = 'cat';
  });
  strayCatGroup.userData = { catHead, catTail, interactiveProp: 'cat' };
  scene.add(strayCatGroup);

  const nardi = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.56, 0.54),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.45 })
  );
  nardi.rotation.z = -0.18;
  nardi.position.set(4.42, 0.28, -2.5);
  scene.add(nardi);

  const shelfUnit = new THREE.Group();
  const shelfWood = new THREE.MeshStandardMaterial({ color: '#422817', roughness: 0.8 });
  [0.6, 1.35, 2.1].forEach((sy) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 1.5), shelfWood);
    plank.position.y = sy;
    shelfUnit.add(plank);
  });
  shelfUnit.position.set(4.25, 0, -2.2);
  scene.add(shelfUnit);

  const boombox = new THREE.Group();
  const bbBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.24, 0.56),
    new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.45, metalness: 0.35 })
  );
  boombox.add(bbBody);
  [-0.18, 0.18].forEach((sz) => {
    const speaker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.8 })
    );
    speaker.rotation.z = Math.PI / 2;
    speaker.position.set(-0.11, 0, sz);
    boombox.add(speaker);
  });
  const vuLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.03, 0.14),
    new THREE.MeshBasicMaterial({ color: '#22c55e' })
  );
  vuLed.position.set(-0.11, 0.06, 0);
  boombox.add(vuLed);
  boombox.position.set(4.22, 1.49, -2.2);
  boombox.rotation.y = 0.25;
  boombox.traverse((child) => {
    child.userData.interactiveProp = 'boombox';
  });
  scene.add(boombox);

  const heater = new THREE.Group();
  const heaterCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.38, 0.52),
    new THREE.MeshStandardMaterial({ color: '#78716c', metalness: 0.5, roughness: 0.5 })
  );
  const heaterCoil = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.22),
    new THREE.MeshBasicMaterial({ color: '#ff5500' })
  );
  heaterCoil.rotation.y = -Math.PI / 2;
  heaterCoil.position.set(-0.125, 0, 0);
  heater.add(heaterCase, heaterCoil);
  heater.position.set(3.95, 0.22, 1.45);
  heater.rotation.y = 0.45;
  scene.add(heater);

  const potMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.5 });

  const ficusPot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 14), potMat);
  ficusPot.position.set(3.6, 0.16, 3.5);
  const ficusTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.035, 0.75, 8),
    new THREE.MeshStandardMaterial({ color: '#451a03' })
  );
  ficusTrunk.position.set(3.6, 0.55, 3.5);
  scene.add(ficusPot, ficusTrunk);
  for (let l = 0; l < 10; l++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), leafMat);
    leaf.scale.set(1.2, 0.5, 1);
    leaf.position.set(
      3.6 + Math.cos(l * 1.1) * 0.18,
      0.75 + (l % 4) * 0.12,
      3.5 + Math.sin(l * 1.1) * 0.18
    );
    scene.add(leaf);
  }

  const gerPot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 12), potMat);
  gerPot.position.set(4.35, 2.2, -1.8);
  const gerBush = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), leafMat);
  gerBush.position.set(4.35, 2.34, -1.8);
  const gerBloom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), flowerMat);
  gerBloom.position.set(4.3, 2.45, -1.78);
  scene.add(gerPot, gerBush, gerBloom);

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 1.45, 6),
    new THREE.MeshBasicMaterial({ color: '#09090b' })
  );
  cord.position.set(0, 2.95, 0);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.14, 18, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.4,
      metalness: 0.6,
      side: THREE.DoubleSide
    })
  );
  shade.position.set(0, 2.24, 0);
  const bulbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  bulbMesh.position.set(0, 2.17, 0);
  cord.userData.overhead = true;
  shade.userData.overhead = true;
  scene.add(cord, shade, bulbMesh);

  const hemiLight = new THREE.HemisphereLight('#94a3b8', '#292524', 0.55);
  scene.add(hemiLight);

  const tableLight = new THREE.PointLight('#ffbe6b', 2.45, 8.5, 1.4);
  tableLight.position.set(0, 2.1, 0);
  tableLight.castShadow = true;
  tableLight.shadow.mapSize.width = 512;
  tableLight.shadow.mapSize.height = 512;
  tableLight.shadow.bias = -0.001;
  scene.add(tableLight);

  const windowLight = new THREE.DirectionalLight('#60a5fa', 0.65);
  windowLight.position.set(4.4, 2.75, -0.6);
  windowLight.target.position.set(0, 0.8, 0);
  scene.add(windowLight, windowLight.target);

  const heaterLight = new THREE.PointLight('#ff5500', 0.9, 3.5);
  heaterLight.position.set(3.6, 0.4, 1.45);
  scene.add(heaterLight);

  const moteCount = 100;
  const moteGeo = new THREE.BufferGeometry();
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 4.2;
    motePositions[i * 3 + 1] = 0.7 + Math.random() * 2.2;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 4.2;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const dustMotes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: '#fde68a',
      size: 0.018,
      transparent: true,
      opacity: 0.45
    })
  );
  scene.add(dustMotes);

  return {
    tableLight,
    heaterLight,
    hemiLight,
    bulbMesh,
    garageDoor,
    doorLightSliver,
    strayCatGroup,
    dustMotes,
    vuLed,
    smokeParticles,
    dealerToken,
    centerTableRing,
    ember,
    legendBoardMesh
  };
}

