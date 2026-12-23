// Ten original animated scenes, one per repo, drawn with Canvas 2D in a 1000x562 virtual frame.
// draw(ctx, t) is a pure function of t (seconds), so every frame is seekable.
export const VW = 1000, VH = 562;
const TAU = Math.PI * 2;
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
const fbm = x => vnoise(x) * 0.55 + vnoise(x * 2.07 + 17) * 0.28 + vnoise(x * 4.3 + 5) * 0.17;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rad = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const MONO = '"JetBrains Mono"', HEAD = '"Space Grotesk"';
const off = {}; const buf = (k, w, h) => { let c = off[k]; if (!c) { c = off[k] = document.createElement('canvas'); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
const vignette = (ctx, a = 0.55) => { ctx.fillStyle = rad(ctx, VW / 2, VH / 2, VH * 0.35, VW * 0.72, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); ctx.fillRect(0, 0, VW, VH); };
function ridge(ctx, base, amp, freq, shift, fill) {
  ctx.beginPath();
  ctx.moveTo(-320, VH + 300); for (let x = -320; x <= VW + 320; x += 6) ctx.lineTo(x, base - amp * fbm((x + 320) * freq + shift));
  ctx.lineTo(VW + 320, VH + 300); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

// 1 OpenMontage: a coastal sunrise, the camera cuts to a new framing on every beat
function sunrise(ctx, t) {
  const cuts = [[1, 500, 300], [1.22, 640, 330], [1.08, 380, 300], [1.35, 560, 360]], k = Math.floor(t / 0.549) % 4, [z, fx, fy] = cuts[k];
  const push = 1 + 0.025 * ((t % 0.549) / 0.549);
  ctx.save(); ctx.translate(VW / 2, VH / 2); ctx.scale(z * push, z * push); ctx.translate(-fx, -fy);
  ctx.fillStyle = lin(ctx, 0, 0, 0, 420, [[0, '#1D2550'], [0.45, '#6B4A78'], [0.78, '#E38A5E'], [1, '#F7C98B']]); ctx.fillRect(-200, -200, 1400, 1000);
  const sy = 352 - 30 * clamp(t / 3);
  ctx.fillStyle = rad(ctx, 620, sy, 10, 260, [[0, 'rgba(255,224,170,.95)'], [0.25, 'rgba(255,170,110,.45)'], [1, 'rgba(255,140,90,0)']]); ctx.fillRect(-200, -200, 1400, 1000);
  ctx.beginPath(); ctx.arc(620, sy, 44, 0, TAU); ctx.fillStyle = '#FFE7BE'; ctx.fill();
  for (let i = 0; i < 4; i++) { const bx = (120 + i * 70 + t * 40) % 1100 - 50, by = 150 + 26 * Math.sin(i * 2.1) + 4 * Math.sin(t * 6 + i);
    ctx.strokeStyle = 'rgba(40,30,50,.7)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(bx - 9, by - 3 * Math.sin(t * 9 + i)); ctx.quadraticCurveTo(bx - 4, by - 6, bx, by); ctx.quadraticCurveTo(bx + 4, by - 6, bx + 9, by - 3 * Math.sin(t * 9 + i)); ctx.stroke(); }
  ridge(ctx, 400, 150, 0.004, 3 + t * 0.05, 'rgba(120,78,112,.85)');
  ridge(ctx, 412, 110, 0.006, 9 + t * 0.12, '#4E3558');
  ctx.fillStyle = lin(ctx, 0, 405, 0, 600, [[0, '#E39A73'], [0.3, '#8A5370'], [1, '#231B36']]); ctx.fillRect(-200, 405, 1400, 400);
  for (let i = 0; i < 26; i++) { const y = 412 + i * 7, w = (60 - i * 1.6) * (0.6 + 0.4 * vnoise(i * 3 + t * 4));
    ctx.fillStyle = `rgba(255,214,160,${0.55 - i * 0.018})`; ctx.fillRect(620 - w / 2 + 6 * Math.sin(t * 3 + i), y, w, 2.5); }
  ridge(ctx, 520, 70, 0.009, 21 + t * 0.3, '#1B1427');
  ctx.fillStyle = lin(ctx, 0, 330, 0, 430, [[0, 'rgba(255,200,160,0)'], [0.6, 'rgba(255,200,160,.18)'], [1, 'rgba(255,200,160,0)']]); ctx.fillRect(-200, 330, 1400, 100);
  ctx.restore(); vignette(ctx, 0.5);
}

// 2 Lemo-Opuscar: one lighthouse shot graded in three film styles
function lighthouseRaw(ctx, t) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, 380, [[0, '#0B1430'], [1, '#2C4A78']]); ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 70; i++) { const x = hash(i) * VW, y = hash(i + 99) * 300, a = 0.4 + 0.6 * vnoise(i + t * 3); ctx.fillStyle = `rgba(255,255,240,${a})`; ctx.fillRect(x, y, 2, 2); }
  ctx.beginPath(); ctx.arc(830, 90, 30, 0, TAU); ctx.fillStyle = '#F4F0DC'; ctx.fill();
  const ang = -0.5 + 1.25 * Math.sin(t * 1.6), lx = 360, ly = 168;
  ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang);
  ctx.fillStyle = lin(ctx, 0, 0, 720, 0, [[0, 'rgba(255,240,190,.75)'], [1, 'rgba(255,240,190,0)']]);
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(760, -110); ctx.lineTo(760, 110); ctx.lineTo(0, 6); ctx.fill(); ctx.restore();
  ctx.fillStyle = lin(ctx, 0, 380, 0, VH, [[0, '#24406A'], [1, '#081022']]); ctx.fillRect(0, 380, VW, VH);
  for (let i = 0; i < 14; i++) { const y = 392 + i * 12; ctx.strokeStyle = `rgba(160,190,230,${0.35 - i * 0.02})`; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= VW; x += 20) ctx.lineTo(x, y + 3 * Math.sin(x * 0.03 + t * 2.4 + i)); ctx.stroke(); }
  ctx.fillStyle = '#0A0E18'; ctx.beginPath(); ctx.moveTo(200, VH); ctx.lineTo(240, 400); ctx.lineTo(300, 360); ctx.lineTo(430, 350); ctx.lineTo(500, 390); ctx.lineTo(560, VH); ctx.fill();
  ctx.fillStyle = '#ECE6D6'; ctx.beginPath(); ctx.moveTo(330, 360); ctx.lineTo(344, 190); ctx.lineTo(376, 190); ctx.lineTo(390, 360); ctx.fill();
  ctx.fillStyle = '#C8452F'; [[214, 236], [270, 294], [326, 352]].forEach(([a, b]) => { const w0 = 16 + (a - 190) * 0.08, w1 = 16 + (b - 190) * 0.08; ctx.beginPath(); ctx.moveTo(360 - w0, a); ctx.lineTo(360 + w0, a); ctx.lineTo(360 + w1, b); ctx.lineTo(360 - w1, b); ctx.fill(); });
  ctx.fillStyle = '#1A1A22'; ctx.fillRect(340, 150, 40, 40); ctx.fillStyle = rad(ctx, lx, ly, 2, 60, [[0, 'rgba(255,250,210,1)'], [1, 'rgba(255,240,190,0)']]); ctx.fillRect(lx - 60, ly - 60, 120, 120);
  ctx.fillStyle = '#1A1A22'; ctx.beginPath(); ctx.moveTo(334, 150); ctx.lineTo(360, 128); ctx.lineTo(386, 150); ctx.fill();
}
const STYLES = [['noir', 'grayscale(1) contrast(1.45) brightness(1.05)'], ['super 8', 'sepia(.75) saturate(1.5) contrast(1.1)'], ['neon', 'saturate(2.2) hue-rotate(-38deg) contrast(1.15)']];
function filmStyles(ctx, t) {
  const c = buf('lh', VW, VH), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); lighthouseRaw(x, t);
  const k = Math.floor(t / 0.732) % 3; ctx.save(); ctx.filter = STYLES[k][1]; ctx.drawImage(c, 0, 0, VW, VH); ctx.restore();
  if (k === 1) for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(255,240,210,${0.12 * hash(i + Math.floor(t * 24) * 7)})`; ctx.fillRect(hash(i * 3 + Math.floor(t * 24)) * VW, hash(i * 5 + 1 + Math.floor(t * 24)) * VH, 2, 2); }
  vignette(ctx, k === 1 ? 0.7 : 0.45);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, 44); ctx.fillRect(0, VH - 44, VW, 44);
  ctx.font = `400 17px ${MONO}`; ctx.fillStyle = 'rgba(255,245,225,.9)'; ctx.fillText(`style: ${STYLES[k][0]}`, 34, VH - 16);
}

// 3 Video Shotcraft: a phone app launch promo, slow push in and a light sweep
function phonePromo(ctx, t) {
  ctx.fillStyle = lin(ctx, 0, 0, VW, VH, [[0, '#231629'], [1, '#0F0D16']]); ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 9; i++) { const x = (hash(i) * 1100 + t * (14 + i * 3)) % 1100 - 50, y = hash(i + 40) * VH, r = 30 + 50 * hash(i + 7);
    ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, i % 2 ? 'rgba(217,119,87,.35)' : 'rgba(140,110,230,.28)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const s = 0.86 + 0.06 * clamp(t / 2.2), rot = -0.16 + 0.08 * Math.sin(t * 0.9);
  ctx.fillStyle = rad(ctx, 560, 508, 10, 190, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(360, 460, 400, 100);
  ctx.save(); ctx.translate(560, 280); ctx.rotate(rot); ctx.scale(s, s);
  rr(ctx, -118, -236, 236, 472, 40); ctx.fillStyle = lin(ctx, -118, 0, 118, 0, [[0, '#3A3740'], [0.5, '#16151A'], [1, '#2C2A31']]); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, -106, -224, 212, 448, 30); ctx.save(); ctx.clip();
  ctx.fillStyle = '#FFF8F1'; ctx.fillRect(-106, -224, 212, 448);
  ctx.fillStyle = '#1F1E1B'; ctx.font = `700 20px ${HEAD}`; ctx.fillText('Today', -88, -170);
  rr(ctx, -88, -150, 176, 120, 16); ctx.fillStyle = lin(ctx, -88, -150, 88, -30, [[0, '#F0A276'], [1, '#C4573A']]); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(-52, -96, 18 + 3 * Math.sin(t * 4), 0, TAU); ctx.fill();
  const sc = (t * 40) % 60;
  for (let i = 0; i < 5; i++) { const y = -10 + i * 60 - sc; rr(ctx, -88, y, 176, 48, 12); ctx.fillStyle = '#F1E6DA'; ctx.fill();
    ctx.fillStyle = i % 2 ? '#D97757' : '#8C6BE6'; ctx.beginPath(); ctx.arc(-66, y + 24, 12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#CDBFAF'; ctx.fillRect(-44, y + 16, 90, 7); ctx.fillRect(-44, y + 28, 56, 6); }
  const p = (t % 1.8) / 1.8, sx = -300 + 600 * p;
  ctx.fillStyle = lin(ctx, sx - 60, 0, sx + 60, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
  ctx.save(); ctx.rotate(0.4); ctx.fillRect(sx - 60, -400, 120, 800); ctx.restore();
  ctx.restore(); ctx.restore();
  const a = clamp((t - 0.3) / 0.5); ctx.globalAlpha = a; ctx.fillStyle = '#FFF4EA'; ctx.font = `700 54px ${HEAD}`; ctx.fillText('Launch', 90, 250 + 20 * (1 - a)); ctx.fillText('day', 90, 312 + 20 * (1 - a));
  ctx.fillStyle = '#D97757'; ctx.fillRect(92, 336, 80 * a, 6); ctx.globalAlpha = 1;
  vignette(ctx, 0.45);
}

// 4 OpenMotion: a blurred reference on the left, the same motion as clean editable layers on the right
function shapesAt(t) { const p = (t % 2) / 2, e = ease(p < 0.5 ? p * 2 : 2 - p * 2);
  return [{ k: 'c', x: 90 + 160 * e, y: 170, r: 46, c: '#D97757' }, { k: 'r', x: 120, y: 300 - 60 * e, w: 150, h: 64, c: '#5B7CF0', rot: e * 0.5 }, { k: 't', x: 330 - 60 * e, y: 330, r: 52, c: '#F2B544', rot: -e * 1.2 }]; }
function drawShape(ctx, s) { ctx.fillStyle = s.c; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot || 0); ctx.beginPath();
  if (s.k === 'c') ctx.arc(0, 0, s.r, 0, TAU); else if (s.k === 'r') ctx.roundRect(-s.w / 2, -s.h / 2, s.w, s.h, 14); else { ctx.moveTo(0, -s.r); ctx.lineTo(s.r * 0.95, s.r * 0.6); ctx.lineTo(-s.r * 0.95, s.r * 0.6); ctx.closePath(); }
  ctx.fill(); ctx.restore(); }
function openMotion(ctx, t) {
  ctx.fillStyle = '#F3EEE6'; ctx.fillRect(0, 0, VW, VH);
  const c = buf('om', 460, VH), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = lin(x, 0, 0, 460, VH, [[0, '#2A2236'], [1, '#43304A']]); x.fillRect(0, 0, 460, VH); shapesAt(t).forEach(s => drawShape(x, s));
  ctx.save(); ctx.filter = 'blur(7px) saturate(1.2)'; ctx.drawImage(c, 20, 20, 440, VH - 120); ctx.restore();
  for (let i = 0; i < 180; i++) { ctx.fillStyle = `rgba(255,255,255,${0.12 * hash(i + Math.floor(t * 20))})`; ctx.fillRect(20 + hash(i * 3 + Math.floor(t * 20)) * 440, 20 + hash(i * 7) * (VH - 120), 2, 2); }
  ctx.font = `400 16px ${MONO}`; ctx.fillStyle = '#7D766B'; ctx.fillText('reference.mp4', 24, VH - 76);
  ctx.fillStyle = '#FFFDF9'; ctx.fillRect(520, 20, 460, VH - 120); ctx.strokeStyle = '#E2D7C6'; ctx.lineWidth = 2; ctx.strokeRect(520, 20, 460, VH - 120);
  ctx.save(); ctx.translate(530, 20); ctx.scale(440 / 460, (VH - 120) / VH);
  shapesAt(t).forEach(s => { drawShape(ctx, s); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot || 0); const hw = s.w ? s.w / 2 + 8 : s.r + 8, hh = s.h ? s.h / 2 + 8 : s.r + 8;
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#1F1E1B'; ctx.lineWidth = 2; ctx.strokeRect(-hw, -hh, 2 * hw, 2 * hh); ctx.setLineDash([]);
    [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].forEach(([a, b]) => { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(a - 5, b - 5, 10, 10); ctx.strokeRect(a - 5, b - 5, 10, 10); }); ctx.restore(); });
  ctx.restore();
  ctx.font = `400 16px ${MONO}`; ctx.fillStyle = '#7D766B'; ctx.fillText('editable layers', 524, VH - 76);
  const ph = (t % 2) / 2;
  ['circle', 'card', 'triangle'].forEach((n, i) => { const y = VH - 56 + i * 16; ctx.fillStyle = '#E8DFD2'; ctx.fillRect(130, y, 850, 10);
    ctx.fillStyle = ['#D97757', '#5B7CF0', '#F2B544'][i]; [0, 0.5, 1].forEach(k => { ctx.save(); ctx.translate(130 + 850 * k, y + 5); ctx.rotate(Math.PI / 4); ctx.fillRect(-5, -5, 10, 10); ctx.restore(); });
    ctx.fillStyle = '#7D766B'; ctx.font = `400 12px ${MONO}`; ctx.fillText(n, 24, y + 10); });
  ctx.fillStyle = '#D97757'; ctx.fillRect(130 + 850 * ph - 1.5, VH - 62, 3, 52);
}

// 5 FFmpeg Skill: a wide clip is reframed to 9:16 and gets word-by-word captions
function rider(ctx, x, y, t) {
  const w = (a) => { ctx.beginPath(); ctx.arc(a, y, 22, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(a + 22 * Math.cos(t * 9), y + 22 * Math.sin(t * 9)); ctx.stroke(); };
  ctx.strokeStyle = '#140F1C'; ctx.lineWidth = 4; w(x - 34); w(x + 34);
  ctx.beginPath(); ctx.moveTo(x - 34, y); ctx.lineTo(x - 6, y - 36); ctx.lineTo(x + 24, y - 36); ctx.lineTo(x + 34, y); ctx.moveTo(x - 6, y - 36); ctx.lineTo(x, y); ctx.lineTo(x + 24, y - 36); ctx.stroke();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x - 4, y - 44); ctx.lineTo(x + 10, y - 86); ctx.lineTo(x + 30, y - 50); ctx.stroke();
  ctx.fillStyle = '#140F1C'; ctx.beginPath(); ctx.arc(x + 14, y - 100, 13, 0, TAU); ctx.fill();
  const k = Math.sin(t * 9) * 12; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 4, y - 50); ctx.lineTo(x + k, y - 22); ctx.lineTo(x + 4 + k * 0.4, y - 6); ctx.stroke();
}
function ffmpegReframe(ctx, t) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, VH, [[0, '#F5B27A'], [0.55, '#F08C6A'], [0.56, '#5A3B52'], [1, '#2D2033']]); ctx.fillRect(0, 0, VW, VH);
  ctx.beginPath(); ctx.arc(760, 250, 70, 0, TAU); ctx.fillStyle = '#FFE2B8'; ctx.fill();
  ridge(ctx, 310, 120, 0.005, 40, 'rgba(160,80,100,.55)');
  ctx.fillStyle = '#2B1E2E'; ctx.fillRect(0, 372, VW, 16); for (let x = 20; x < VW; x += 60) ctx.fillRect(x, 300, 6, 76);
  ctx.fillRect(0, 300, VW, 5);
  const px = 120 + ((t * 230) % 900); rider(ctx, px, 350, t);
  const cw = 316, cx = clamp(px - cw / 2 + 10, 0, VW - cw);
  ctx.fillStyle = 'rgba(15,10,20,.62)'; ctx.fillRect(0, 0, cx, VH); ctx.fillRect(cx + cw, 0, VW - cx - cw, VH);
  ctx.strokeStyle = '#D97757'; ctx.lineWidth = 4; ctx.strokeRect(cx, 2, cw, VH - 4);
  ctx.font = `400 14px ${MONO}`; ctx.fillStyle = '#FFE9DA'; ctx.fillText('9:16', cx + 10, 24);
  const words = ['every', 'cut', 'checked'], k = Math.floor(t / 0.36) % 3;
  ctx.font = `700 34px ${HEAD}`; ctx.textAlign = 'center';
  const tw = words.map(w => ctx.measureText(w).width), tot = tw.reduce((a, b) => a + b, 0) + 16 * 2; let x = cx + cw / 2 - tot / 2;
  words.forEach((w, i) => { const pop = i === k ? 1 + 0.18 * (1 - clamp(((t % 0.36) / 0.36) * 3)) : 1;
    ctx.save(); ctx.translate(x + tw[i] / 2, 470); ctx.scale(pop, pop); ctx.lineWidth = 6; ctx.strokeStyle = '#140F1C'; ctx.strokeText(w, 0, 0); ctx.fillStyle = i === k ? '#F2B544' : '#FFFFFF'; ctx.fillText(w, 0, 0); ctx.restore(); x += tw[i] + 16; });
  ctx.textAlign = 'start';
}

// 6 pixelfx: a pixel wizard winds up, a fireball hits a slime, the slime recovers
const WIZ = ['...222....', '..22222...', '.2222222..', '...333....', '..33333...', '..44444...', '.4444444..', '.4444444..', '..44444...', '..4...4...', '..5...5...'];
const SLIME = ['..6666..', '.666666.', '66766766', '66666666', '66666666', '.666666.'];
const PAL = { 2: '#4A3FA8', 3: '#F1C9A4', 4: '#6C5CE0', 5: '#2B2440', 6: '#58C46B', 7: '#1B1B22' };
function sprite(x, map, ox, oy, sx = 1, sy = 1) { map.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = PAL[ch]; x.fillRect(Math.round(ox + i * sx), Math.round(oy + j * sy), Math.ceil(sx), Math.ceil(sy)); } })); }
function pixelfx(ctx, t) {
  const c = buf('px', 200, 112), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
  ['#1D1838', '#2A2350', '#3B2F68', '#55407A', '#7A5A92'].forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * 17, 200, 17); });
  for (let i = 0; i < 24; i++) { x.fillStyle = hash(i + Math.floor(t * 3)) > 0.5 ? '#FFFFFF' : '#B8A8F0'; x.fillRect(Math.floor(hash(i) * 200), Math.floor(hash(i + 50) * 60), 1, 1); }
  x.fillStyle = '#2E5E3A'; x.fillRect(0, 84, 200, 28); x.fillStyle = '#3E7A4A'; for (let i = 0; i < 200; i += 8) x.fillRect(i, 84, 4, 2);
  x.fillStyle = '#25472E'; for (let i = 4; i < 200; i += 16) x.fillRect(i, 92 + (i % 3) * 5, 6, 2);
  const p = (t % 1.8) / 1.8, wy = 73, wind = p < 0.22 ? Math.sin(p / 0.22 * Math.PI) : 0;
  sprite(x, WIZ, 22, 62 - 3 * wind, 2, 2);
  x.fillStyle = '#8A6A3A'; x.fillRect(42, 58 - 4 * wind, 2, 26); x.fillStyle = p < 0.25 ? '#FFB547' : '#F28C38'; x.fillRect(40, 54 - 4 * wind, 6, 6);
  const hit = p > 0.5 && p < 0.72, sq = hit ? 1 - 0.4 * Math.sin((p - 0.5) / 0.22 * Math.PI) : 1;
  sprite(x, SLIME, 144, 84 - 12 * sq, 2, 2 * sq);
  if (p > 0.22 && p < 0.52) { const q = (p - 0.22) / 0.3, fx = 48 + q * 100, fy = 60 + q * 12 - Math.sin(q * Math.PI) * 12;
    for (let i = 0; i < 8; i++) { x.fillStyle = ['#FFF1A8', '#FFB547', '#F26B38', '#B8302A'][Math.min(3, i >> 1)]; x.fillRect(Math.round(fx - i * 3), Math.round(fy + Math.sin(i + t * 30)), 5 - (i > 3) * 2, 5 - (i > 3) * 2); }
    x.fillStyle = '#FFFFFF'; x.fillRect(Math.round(fx) + 1, Math.round(fy) + 1, 3, 3); }
  if (p > 0.5 && p < 0.85) { const q = (p - 0.5) / 0.35;
    for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, d = q * (10 + 18 * hash(i + 9)); x.fillStyle = ['#FFF1A8', '#FFB547', '#F26B38', '#B8302A'][Math.min(3, Math.floor(q * 4 + hash(i) * 1.5))];
      const s = q < 0.6 ? 3 : 2; x.fillRect(Math.round(152 + Math.cos(a) * d * 1.3), Math.round(76 + Math.sin(a) * d * 0.8 - q * 8), s, s); }
    if (q < 0.25) { x.fillStyle = 'rgba(255,241,168,.85)'; x.fillRect(142, 66, 20, 18); } }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, 200, 112, 0, 0, VW, VH); ctx.restore();
}

// 7 Blender Skills: a studio turntable with glossy, matte and metal spheres
function sphere(ctx, x, y, r, kind) {
  ctx.fillStyle = rad(ctx, x, y + r * 0.9, 2, r * 1.3, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); ctx.save(); ctx.scale(1, 0.25); ctx.beginPath(); ctx.arc(x, (y + r * 0.95) / 0.25, r * 1.2, 0, TAU); ctx.restore(); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (kind === 0) ctx.fillStyle = rad(ctx, x - r * 0.35, y - r * 0.4, r * 0.05, r * 1.15, [[0, '#FFB59A'], [0.35, '#E0603E'], [1, '#4A140C']]);
  if (kind === 1) ctx.fillStyle = rad(ctx, x - r * 0.3, y - r * 0.35, r * 0.1, r * 1.1, [[0, '#E9E1D4'], [0.6, '#B3A794'], [1, '#4E463C']]);
  if (kind === 2) ctx.fillStyle = lin(ctx, x, y - r, x, y + r, [[0, '#FAFAFA'], [0.42, '#8A8E96'], [0.5, '#2A2C31'], [0.56, '#B9B4AA'], [1, '#3A3530']]);
  ctx.fill();
  if (kind !== 1) { ctx.fillStyle = rad(ctx, x - r * 0.38, y - r * 0.45, 0, r * 0.32, [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,220,190,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r - 1, 0.3, 1.4); ctx.stroke();
}
function turntable(ctx, t) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, VH, [[0, '#3C3A40'], [0.62, '#26252A'], [1, '#141317']]); ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = rad(ctx, 230, 60, 10, 420, [[0, 'rgba(255,244,228,.38)'], [1, 'rgba(255,244,228,0)']]); ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(255,248,236,.85)'; rr(ctx, 150, 26, 170, 50, 8); ctx.fill();
  ctx.fillStyle = lin(ctx, 0, 420, 0, 520, [[0, '#4A4650'], [1, '#2A282E']]); ctx.beginPath(); ctx.ellipse(500, 452, 330, 74, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5A5560'; ctx.beginPath(); ctx.ellipse(500, 440, 330, 74, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * 0.9; ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(500 + Math.cos(a) * 300 - 2, 440 + Math.sin(a) * 66 - 1, 4, 2); }
  const objs = [0, 1, 2].map(k => { const a = k / 3 * TAU + t * 0.9; return { k, x: 500 + Math.cos(a) * 190, z: Math.sin(a), y: 440 + Math.sin(a) * 40 - 62 }; }).sort((a, b) => a.z - b.z);
  objs.forEach(o => sphere(ctx, o.x, o.y, 64 * (0.9 + 0.1 * (o.z + 1) / 2), o.k));
  vignette(ctx, 0.5);
}

// 8 Explainer Video: the Earth turns and the Moon orbits it, with callouts
function planet(ctx, t) {
  ctx.fillStyle = '#070A16'; ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * hash(i + 3)})`; ctx.fillRect(hash(i) * VW, hash(i + 77) * VH, 1.6, 1.6); }
  const z = 1 + 0.06 * clamp(t / 2.2), R = 150 * z, cx = 420, cy = 290;
  const ma = t * 1.1, mx = cx + Math.cos(ma) * 300 * z, my = cy + Math.sin(ma) * 70 * z, front = Math.sin(ma) > 0;
  const moon = () => { const r = 26 * z; ctx.beginPath(); ctx.arc(mx, my, r, 0, TAU); ctx.fillStyle = rad(ctx, mx - r * 0.4, my - r * 0.4, 1, r * 1.2, [[0, '#F1EFE8'], [1, '#55534F']]); ctx.fill(); };
  ctx.strokeStyle = 'rgba(217,119,87,.55)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]); ctx.beginPath(); ctx.ellipse(cx, cy, 300 * z, 70 * z, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  if (!front) moon();
  ctx.fillStyle = rad(ctx, cx, cy, R * 0.95, R * 1.2, [[0, 'rgba(120,180,255,.5)'], [1, 'rgba(120,180,255,0)']]); ctx.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  ctx.fillStyle = lin(ctx, cx - R, cy - R, cx + R, cy + R, [[0, '#2F7FD0'], [1, '#123C7A']]); ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  for (let i = 0; i < 7; i++) { const lon = (hash(i) * TAU + t * 0.6) % TAU, lat = (hash(i + 20) - 0.5) * 1.8;
    if (Math.cos(lon) < -0.05) continue; const px = cx + R * Math.sin(lon) * Math.cos(lat), py = cy + R * Math.sin(lat), sx = Math.max(0.15, Math.cos(lon)) * 46, sy = 30 + 20 * hash(i + 5);
    ctx.fillStyle = ['#5FAE5A', '#7DBF62', '#C9B27A'][i % 3]; ctx.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.35) { const n = 0.75 + 0.35 * vnoise(a * 2 + i * 9); ctx.lineTo(px + Math.cos(a) * sx * n, py + Math.sin(a) * sy * n); } ctx.fill(); }
  for (let i = 0; i < 5; i++) { const y = cy - R * 0.7 + i * R * 0.35; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx + ((t * 30 + i * 70) % (2 * R)) - R, y, 40, 6, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = rad(ctx, cx - R * 0.45, cy - R * 0.4, R * 0.2, R * 1.5, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,20,.25)'], [1, 'rgba(0,0,20,.85)']]); ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.restore();
  if (front) moon();
  const call = (x0, y0, x1, y1, s) => { ctx.strokeStyle = '#F4EFE6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1 + 30, y1); ctx.stroke();
    ctx.fillStyle = '#F4EFE6'; ctx.beginPath(); ctx.arc(x0, y0, 4, 0, TAU); ctx.fill(); ctx.font = `700 22px ${HEAD}`; ctx.fillText(s, x1 + 38, y1 + 8); };
  const a = clamp((t - 0.2) / 0.4); ctx.globalAlpha = a; call(cx + R * 0.5, cy - R * 0.6, 700, 120, 'Earth');
  ctx.font = `400 16px ${MONO}`; ctx.fillStyle = '#D97757'; ctx.fillText('one orbit: 27.3 days', 738, 150); ctx.globalAlpha = 1;
}

// 9 reanimate: the rebuilt card animation converges on the original round by round
function cardAnim(ctx, ox, oy, p) {
  const e = back(p), w = 90 + 150 * e, h = 46 + 130 * e;
  rr(ctx, ox - w / 2, oy - h / 2, w, h, 16 + 4 * (1 - e)); ctx.fillStyle = '#D97757'; ctx.fill();
  ctx.globalAlpha = clamp((p - 0.4) * 2.5); ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(ctx, ox - w / 2 + 18, oy - h / 2 + 18, w * 0.5, 12, 6); ctx.fill(); rr(ctx, ox - w / 2 + 18, oy - h / 2 + 40, w * 0.7, 10, 5); ctx.fill(); ctx.globalAlpha = 1;
}
function reanimate(ctx, t) {
  ctx.fillStyle = '#F4EFE6'; ctx.fillRect(0, 0, VW, VH);
  const loop = (t % 0.8) / 0.8, round = Math.min(3, Math.floor(t / 0.8)), lag = [0.22, 0.11, 0.04, 0][round];
  [[250, 'original', 0], [750, 'rebuild', lag]].forEach(([x, name, d], i) => {
    ctx.fillStyle = '#FFFDF9'; rr(ctx, x - 220, 30, 440, 360, 18); ctx.fill(); ctx.strokeStyle = '#E2D7C6'; ctx.lineWidth = 2; ctx.stroke();
    for (let k = 3; k >= 1; k--) { ctx.globalAlpha = 0.12; cardAnim(ctx, x, 210, clamp(loop * 1.4 - d - k * 0.08)); } ctx.globalAlpha = 1;
    cardAnim(ctx, x, 210, clamp(loop * 1.4 - d));
    ctx.font = `400 16px ${MONO}`; ctx.fillStyle = i ? '#D97757' : '#7D766B'; ctx.fillText(name, x - 200, 60);
  });
  ctx.strokeStyle = '#B7AB99'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.beginPath();
  for (let i = 0; i <= 60; i++) { const s = i / 60; ctx.lineTo(60 + 880 * s, 530 - 110 * back(s)); } ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#D97757'; ctx.lineWidth = 4; ctx.beginPath();
  for (let i = 0; i <= 60; i++) { const s = i / 60; ctx.lineTo(60 + 880 * s, 530 - 110 * back(clamp(s - lag * 1.5))); } ctx.stroke();
  if (round === 3) { ctx.fillStyle = '#3DDC97'; ctx.beginPath(); ctx.arc(930, 440, 20, 0, TAU); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(921, 440); ctx.lineTo(928, 447); ctx.lineTo(940, 433); ctx.stroke(); }
  ctx.font = `400 15px ${MONO}`; ctx.fillStyle = '#7D766B'; ctx.fillText(`round ${round + 1}`, 60, 430);
}

// 10 Bang Motion: a kinetic type opener, words slam in over colour blocks
function bang(ctx, t) {
  const words = ['MAKE', 'IT', 'MOVE'], cyc = 1.65, p = t % cyc, k = Math.min(2, Math.floor(p / 0.42));
  const bgs = ['#1F1E1B', '#D97757', '#F4EFE6'], fgs = ['#F4EFE6', '#1F1E1B', '#D97757'];
  const lp = p - k * 0.42, wx = VW * ease(lp / 0.14);
  ctx.fillStyle = k ? bgs[k - 1] : '#1F1E1B'; ctx.fillRect(0, 0, VW, VH);
  if (k > 0 || p > 0.001) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, wx, VH); ctx.clip();
    ctx.fillStyle = bgs[k]; ctx.fillRect(0, 0, VW, VH);
    const q = clamp((lp - 0.06) / 0.2), s = 1 + 0.8 * Math.pow(1 - q, 3), sh = q < 1 ? (hash(Math.floor(t * 60)) - 0.5) * 16 * (1 - q) : 0;
    ctx.globalAlpha = clamp(q * 4); ctx.translate(VW / 2 + sh, VH / 2 + sh * 0.6); ctx.scale(s, s); ctx.font = `700 ${k === 1 ? 250 : 200}px ${HEAD}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fgs[k]; ctx.fillText(words[k], 0, 8); ctx.restore();
    ctx.strokeStyle = fgs[k]; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(60, 480); ctx.lineTo(60 + 300 * clamp(lp / 0.3), 480); ctx.stroke(); }
  ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  if (p > 1.3) { const q = clamp((p - 1.3) / 0.3); ctx.fillStyle = '#1F1E1B'; ctx.beginPath(); ctx.arc(VW / 2, VH / 2, ease(q) * 620, 0, TAU); ctx.fill();
    ctx.globalAlpha = clamp((q - 0.5) * 3); ctx.fillStyle = '#F4EFE6'; ctx.font = `700 64px ${HEAD}`; ctx.textAlign = 'center'; ctx.fillText('launch day', VW / 2, VH / 2 + 22); ctx.textAlign = 'start'; ctx.globalAlpha = 1; }
}

export const SCENES = [sunrise, filmStyles, phonePromo, openMotion, ffmpegReframe, pixelfx, turntable, planet, reanimate, bang];

// the code shown before each render: a trimmed excerpt of the scene's own drawing code above
export const CODE = [
  ['const cuts = [[1, 500], [1.22, 640], [1.08, 380]]', 'const k = Math.floor(t / beat) % cuts.length', 'sky.addColorStop(0.78, "#E38A5E")', 'sun(620, 352 - 30 * rise(t))', 'ridge(400, 150, 0.004, t * 0.05)', 'ridge(520, 70, 0.009, t * 0.3)', 'vignette(ctx, 0.5)'],
  ['const STYLES = [', '  ["noir", "grayscale(1) contrast(1.45)"],', '  ["super 8", "sepia(.75) saturate(1.5)"],', '  ["neon", "saturate(2.2) hue-rotate(-38deg)"]]', 'ctx.filter = STYLES[k][1]', 'beam.rotate(-0.5 + 1.25 * sin(t * 1.6))', 'letterbox(44)'],
  ['const push = 0.86 + 0.06 * clamp(t / 2.2)', 'phone.rotate(-0.16 + 0.08 * sin(t * 0.9))', 'screen.scroll((t * 40) % 60)', 'sweep(-300 + 600 * (t % 1.8) / 1.8)', 'bokeh(9, ["#D97757", "#8C6BE6"])', 'title("Launch day")'],
  ['const ref = blur(reference, 7)', 'for (const s of shapesAt(t)) {', '  drawShape(ctx, s)', '  handles(s.bounds, { dashed: true })', '}', 'track("circle", [0, 0.5, 1])', 'playhead((t % 2) / 2)'],
  ['const crop = { w: 316, h: 562 }  // 9:16', 'crop.x = follow(rider.x, crop.w)', 'dim(outside(crop), 0.62)', 'const words = ["every", "cut", "checked"]', 'karaoke(words, t / 0.36, { pop: 1.18 })'],
  ['const fx = buffer(200, 112)  // pixels', 'sprite(WIZARD, 30, 73 - windup)', 'fireball.lerp(44, 148, q)', 'if (hit) burst(26, ["#FFB547", "#F26B38"])', 'slime.squash(1 - 0.4 * sin(q * PI))', 'ctx.imageSmoothingEnabled = false'],
  ['const studio = softbox(150, 26, 170, 50)', 'turntable.spin(t * 0.9)', 'for (const o of byDepth(objects)) {', '  shade(o, ["glossy", "matte", "metal"][o.k])', '  contactShadow(o)', '}'],
  ['const R = 150 * zoom(t)', 'earth.rotate(t * 0.6)', 'moon.orbit(300, 70, t * 1.1)', 'atmosphere(R * 1.2, "#78B4FF")', 'terminator(0.85)', 'callout("Earth", "one orbit: 27.3 days")'],
  ['const original = record(source)', 'let lag = 0.22', 'while (lag > 0) {', '  const copy = record(rebuild(lag))', '  lag = compare(original, copy)', '}'],
  ['const words = ["MAKE", "IT", "MOVE"]', 'slam(words[k], { from: 2.4, to: 1 })', 'shake(18 * (1 - lp / 0.3))', 'wipe(bgs[k], ease(wp))', 'circleOut("#D97757", 700)'],
];
