// Canvas-painted textures: paper grain, envelope, liner, invitation card, wax monogram.
import * as THREE from 'three';
import { rng } from './models.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function grain(ctx, w, h, amount = 0.06, seed = 2) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const r = rng(seed);
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 255 * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  // fibres
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = '#5a2b2f';
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = r() * h, a = r() * 6.28, l = 6 + r() * 18;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function sprig(ctx, x, y, len, angle, color, mirror = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(mirror, 1);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = len * 0.012;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.08, len, 0); ctx.stroke();
  for (let i = 1; i < 9; i++) {
    const t = i / 9, px = len * t, py = -Math.sin(t * Math.PI) * len * 0.04, r = len * (0.075 - t * 0.045);
    for (const s of [-1, 1]) {
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(px, py + s * r * 1.05, r, r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function backgroundTexture(top, mid, bottom) {
  const [c, x] = canvas(16, 512);
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bottom);
  x.fillStyle = g; x.fillRect(0, 0, 16, 512);
  return tex(c);
}

/** Envelope front: dusty rose paper with the folded pocket drawn in. */
export function envelopeFront() {
  const W = 1024, H = 704;
  const [c, x] = canvas(W, H);
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#e2b8b1'); g.addColorStop(1, '#cf9890');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // side flaps
  x.fillStyle = 'rgba(110,52,57,.07)';
  x.beginPath(); x.moveTo(0, 0); x.lineTo(W * 0.48, H * 0.56); x.lineTo(0, H); x.fill();
  x.beginPath(); x.moveTo(W, 0); x.lineTo(W * 0.52, H * 0.56); x.lineTo(W, H); x.fill();
  // bottom flap (lighter, it sits on top)
  const gb = x.createLinearGradient(0, H * 0.4, 0, H);
  gb.addColorStop(0, '#e8c3bc'); gb.addColorStop(1, '#d9a69e');
  x.fillStyle = gb;
  x.beginPath(); x.moveTo(0, H); x.lineTo(W * 0.5, H * 0.42); x.lineTo(W, H); x.fill();
  x.strokeStyle = 'rgba(90,40,44,.28)'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(0, H); x.lineTo(W * 0.5, H * 0.42); x.lineTo(W, H); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5;
  x.beginPath(); x.moveTo(2, H - 3); x.lineTo(W * 0.5, H * 0.42 + 3); x.lineTo(W - 2, H - 3); x.stroke();
  sprig(x, W * 0.08, H * 0.9, 170, -0.5, 'rgba(94,127,110,.55)');
  sprig(x, W * 0.92, H * 0.9, 170, -Math.PI + 0.5, 'rgba(94,127,110,.55)', -1);
  grain(x, W, H, 0.05, 4);
  return tex(c);
}

export function paperPlain(color = '#d8a59d', seed = 6) {
  const [c, x] = canvas(512, 512);
  x.fillStyle = color; x.fillRect(0, 0, 512, 512);
  grain(x, 512, 512, 0.05, seed);
  return tex(c);
}

/** Envelope liner: rosewood with a delicate eucalyptus pattern. */
export function linerTexture() {
  const W = 1024, H = 704;
  const [c, x] = canvas(W, H);
  x.fillStyle = '#6e3439'; x.fillRect(0, 0, W, H);
  const r = rng(9);
  for (let yy = 0; yy < 7; yy++) {
    for (let xx = 0; xx < 9; xx++) {
      sprig(x, xx * 120 + (yy % 2) * 60 + r() * 10, yy * 110 + 40, 70, -0.6 + r() * 0.3, 'rgba(217,169,163,.32)');
    }
  }
  grain(x, W, H, 0.04, 8);
  return tex(c);
}

/** The invitation card that slides out of the envelope. */
export function cardTexture() {
  const W = 1400, H = 940;
  const [c, x] = canvas(W, H);
  const g = x.createRadialGradient(W / 2, H * 0.35, 50, W / 2, H / 2, W * 0.7);
  g.addColorStop(0, '#fdf9f6'); g.addColorStop(1, '#f3e4de');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(200,130,122,.8)'; x.lineWidth = 3;
  x.strokeRect(40, 40, W - 80, H - 80);
  x.strokeStyle = 'rgba(110,52,57,.25)'; x.lineWidth = 1.5;
  x.strokeRect(58, 58, W - 116, H - 116);
  sprig(x, W / 2 - 18, 150, 210, Math.PI, 'rgba(94,127,110,.8)');
  sprig(x, W / 2 + 18, 150, 210, 0, 'rgba(94,127,110,.8)');
  x.fillStyle = '#c8827a'; x.beginPath(); x.arc(W / 2, 150, 9, 0, 7); x.fill();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#c8827a';
  x.font = '500 30px Cinzel, serif';
  x.letterSpacing = '14px';
  x.fillText('SAVE THE DATE', W / 2 + 7, 240);
  x.letterSpacing = '0px';
  x.fillStyle = '#6e3439';
  x.font = '190px "Pinyon Script", cursive';
  x.fillText('Trisha', W / 2 - 220, 430);
  x.fillText('Uday', W / 2 + 250, 560);
  x.fillStyle = '#c8827a';
  x.font = '120px "Pinyon Script", cursive';
  x.fillText('&', W / 2 + 10, 500);
  x.fillStyle = '#6e3439';
  x.font = '500 46px Cinzel, serif';
  x.letterSpacing = '10px';
  x.fillText('21 · 02 · 2027', W / 2 + 5, 720);
  x.letterSpacing = '6px';
  x.fillStyle = '#5e7f6e';
  x.font = 'italic 40px "Cormorant Garamond", serif';
  x.fillText('Taj Taal Kutir · Kolkata', W / 2, 800);
  x.letterSpacing = '0px';
  grain(x, W, H, 0.025, 12);
  return tex(c);
}

/** Wax seal face: colour + bump from the same embossed monogram drawing. */
export function sealTextures() {
  const S = 512;
  const [c, x] = canvas(S, S);
  x.fillStyle = '#808080'; x.fillRect(0, 0, S, S);
  // raised outer rim
  const rim = x.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.5);
  rim.addColorStop(0, '#7a7a7a'); rim.addColorStop(0.55, '#5a5a5a'); rim.addColorStop(0.8, '#bdbdbd'); rim.addColorStop(1, '#6a6a6a');
  x.fillStyle = rim; x.fillRect(0, 0, S, S);
  // inner sunken disc
  x.fillStyle = '#5c5c5c'; x.beginPath(); x.arc(S / 2, S / 2, S * 0.34, 0, 7); x.fill();
  x.strokeStyle = '#b8b8b8'; x.lineWidth = 6; x.beginPath(); x.arc(S / 2, S / 2, S * 0.36, 0, 7); x.stroke();
  // dotted ring
  x.fillStyle = '#c4c4c4';
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    x.beginPath(); x.arc(S / 2 + Math.cos(a) * S * 0.41, S / 2 + Math.sin(a) * S * 0.41, 4, 0, 7); x.fill();
  }
  // monogram (raised)
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '220px "Pinyon Script", cursive';
  x.shadowColor = '#202020'; x.shadowBlur = 8; x.shadowOffsetY = 4;
  x.fillStyle = '#e4e4e4';
  x.fillText('T', S / 2 - 62, S / 2 + 6);
  x.fillText('U', S / 2 + 70, S / 2 + 14);
  x.font = '110px "Pinyon Script", cursive';
  x.fillText('&', S / 2 + 2, S / 2 + 6);
  x.shadowColor = 'transparent';
  const bump = tex(c, false);

  // colour map: wax with subtle marbling
  const [c2, y] = canvas(S, S);
  const wg = y.createRadialGradient(S * 0.4, S * 0.35, 10, S / 2, S / 2, S * 0.55);
  wg.addColorStop(0, '#a65a5c'); wg.addColorStop(0.6, '#86424a'); wg.addColorStop(1, '#5e2b31');
  y.fillStyle = wg; y.fillRect(0, 0, S, S);
  y.globalAlpha = 0.5; y.drawImage(c, 0, 0); // lighter where the emboss rises
  y.globalCompositeOperation = 'multiply'; y.globalAlpha = 1;
  y.fillStyle = '#b0646a'; y.fillRect(0, 0, S, S);
  y.globalCompositeOperation = 'source-over';
  const map = tex(c2);
  return { bump, map };
}
