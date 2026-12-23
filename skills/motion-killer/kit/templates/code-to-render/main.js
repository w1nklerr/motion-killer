// The 10 most starred new motion-design repos for Claude Opus 5.6, in a warm orange theme.
// v02: every repo gets its own scene that goes from code to render (typed code over a copper edge
// ghost, a scan line reveals the render, a lens shows the code under the cursor, a film strip below).
// GSAP timeline + DOM + Canvas 2D, seekable frame by frame.
import gsap from 'gsap';
import './brand/brand.css';
import './style.css';
import { SCENES, CODE, VW, VH } from './scenes.js';

const cfg = Object.values(import.meta.glob('../project.json', { eager: true }))[0]?.default ?? {};
const W = cfg.width ?? 1080, H = cfg.height ?? 1350, FPS = cfg.fps ?? 60, DURATION = cfg.duration ?? 29;
const stage = document.getElementById('stage');
Object.assign(stage.style, { width: W + 'px', height: H + 'px' });
document.body.style.width = W + 'px'; document.body.style.height = H + 'px';

// ------------------------------------------------------------------ content
// Stars: GitHub search API, 2026-12-23. Descriptions checked against each README.
const TABS = ['Everything', 'Video', 'Motion', '3D', 'Effects', 'Tools'];
const REPOS = [
  ['OpenMontageInc', 'OpenMontage', 'OpenMontage', 'Turns your coding agent into a full video production studio', 'Video', '90.6k', 'six shots of a coastal sunrise, cut on the beat', [200, 110, 520, 230]],
  ['lemomo-ai', 'lemo-opuscar', 'Lemo-Opuscar', '99 film styles made entirely in code, built for Claude', 'Video', '32.5k', 'the same shot in noir, super 8 and neon', [180, 130, 460, 200]],
  ['Vincentwei1021', 'video-shotcraft', 'Video Shotcraft', 'Product promos from 150 tuned motion shots, cut to the beat', 'Video', '28.6k', 'a launch promo for a phone app, slow push in', [240, 100, 520, 210]],
  ['nexu-io', 'openmotion', 'OpenMotion', 'Turns a reference video into editable motion', 'Motion', '20.7k', 'rebuild this reference as editable layers', [160, 110, 360, 200]],
  ['kajisho5', 'ffmpeg-skill', 'FFmpeg Skill', 'A local video editor with 41 FFmpeg tools that checks its own output', 'Tools', '18.6k', 'reframe to vertical and add pop captions', [220, 90, 480, 200]],
  ['patch-gg', 'pixelfx', 'pixelfx', '244 pixel art effects, plus a skill that makes new ones', 'Effects', '13.8k', 'a pixel fireball that hits and explodes', [220, 110, 520, 220]],
  ['arjun988', 'blender-skills', 'Blender Skills', '95 Blender skills that act like a technical art team', '3D', '9.2k', 'a studio turntable, glossy, matte and metal', [200, 100, 460, 220]],
  ['doorlessai', 'explainer-video', 'Explainer Video', '132 Three.js and Canvas templates for explainer videos', '3D', '5.7k', 'explain how the moon orbits, in 3D', [180, 100, 420, 220]],
  ['NiazMorshed2007', 'reanimate', 'reanimate', 'Reverse-engineers any animation and rebuilds it in your code', 'Motion', '4.3k', 'copy this card animation until it matches', [160, 110, 400, 200]],
  ['bangtutorial', 'bang-motion', 'Bang Motion', 'Openers, promos and kinetic type that play like video', 'Motion', '3.9k', 'a kinetic type opener that slams in', [200, 100, 440, 170]],
].map(([owner, repo, name, desc, tab, stars, ask, lens], i) => ({ owner, repo, name, desc, tab, stars, ask, lens, n: String(i + 1).padStart(2, '0') }));
const ASK0 = 'Find motion repos for Opus 5.6';

// beat grid: 60 / bpm of the music bed in audio/audio.json (tech_pulse_120 -> 0.5 s). Measure it again for your own track.
const BEAT = 0.5, bt = n => +(n * BEAT).toFixed(4);
const T_SORT = bt(3), TC = REPOS.map((_, i) => bt(4 + 4 * i)), T_FINAL = bt(44), T_SAVE = bt(48);
// phases inside one repo (seconds from its start): type code, scan reveal, lens
const P_SCAN = 0.62, P_SCAN_END = 1.1, P_LENS = 1.22, P_LENS_END = 2.0, SCENE_T0 = 0.4;
const ORANGE = { '--bg': '#F4EFE6', '--gmin': 'rgba(217,119,87,0.10)', '--gmaj': 'rgba(217,119,87,0.24)', '--panel': '#FFFDF9', '--line': '#E6DCCB',
  '--ink': '#1F1E1B', '--dim': '#7D766B', '--soft': '#4C4740', '--acc': '#D97757', '--shadow': '#D97757', '--hlbg': '#D97757', '--hlfg': '#FFFFFF',
  '--mute': '#B7AB99', '--field': '#AFA493' };
const ACC = '#D97757';
const PANEL_X = 40, PANEL_Y = 486;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeIO = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const el = (tag, cls, html = '', parent = stage) => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; parent.appendChild(e); return e; };
const canvas = (w, h, parent, cls = '') => { const c = el('canvas', cls, '', parent); c.width = w; c.height = h; return c; };
const ARROW = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const STAR = (fill = 'currentColor') => `<svg class="st" viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="${fill}"/></svg>`;

// draw a scene into any canvas region (scaled from the 1000x562 virtual frame)
function sceneInto(ctx, i, t, x, y, w, h, crop = false) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const s = crop ? h / VH : Math.min(w / VW, h / VH), ox = x + (w - VW * s) / 2, oy = y + (h - VH * s) / 2;
  ctx.transform(s, 0, 0, s, ox, oy); SCENES[i](ctx, t); ctx.restore();
}

// ------------------------------------------------------------------ chrome
const top = el('div', 'top', `<span class="mono dim">@yourhandle / 10 REPOS</span>
<span class="built"><span class="mono dim">BUILT WITH</span><span class="model"><i class="dot"></i>Claude Opus 5.6</span></span>`);
const prompt = el('div', 'prompt', `<span class="chip" id="chip">${STAR()}<span>Most starred</span></span><span class="ask" id="ask"></span><span class="send">${ARROW}</span>`);
const ask = prompt.querySelector('#ask'), chip = prompt.querySelector('#chip');
const hero = el('div', 'hero', `<div class="kicker mono">10 REPOS / CLAUDE OPUS 5.6 / SORTED BY STARS</div><div class="hrow"><span class="title outline">Opus 5.6</span><span class="sub">Motion repos</span></div>`);
const strip = el('div', 'strip');
const strips = REPOS.map(r => { const s = el('div', 'scontent', `<div class="sthumb"></div><div class="smain"><div class="srow"><span class="sname">${r.name}</span><span class="sstars mono">${STAR()}${r.stars}</span></div>
<div class="sdesc">${r.desc}</div></div><div class="sside"><div class="scount mono dim">${r.n} / 10</div><div class="spath mono"><span class="dim">github.com/</span>${r.owner}/${r.repo}</div><span class="open">Open ↗</span></div>`, strip);
  s.thumb = canvas(150, 84, s.querySelector('.sthumb')); return s; });
const deck = el('div', 'deck');
const panels = REPOS.map(() => { const p = el('div', 'mpanel', '', deck); p.cv = canvas(VW, VH, p); return p; });
const film = el('div', 'film');
const films = REPOS.map(() => canvas(1000, 62, film, 'fcv'));
const playhead = el('div', 'playhead', '<i></i>', film);
const pipe = el('div', 'pipe mono', ['BRIEF', 'REFERENCE', 'STORYBOARD', 'ANIMATE', 'RENDER', 'SHIP'].join(' <b>→</b> '));
const bar = el('div', 'tabbar', `<span class="hl" id="hl"></span>${TABS.map(t => `<span class="tab">${t}</span>`).join('')}<span class="count mono"><i class="dot"></i><span id="cnt"></span></span>`);
const tabEls = [...bar.querySelectorAll('.tab')], hl = bar.querySelector('#hl'), cnt = bar.querySelector('#cnt');

// ------------------------------------------------------------------ final: all ten, live
const fin = el('div', 'final');
const fhead = el('div', 'fhead', `<div class="kicker mono">CLAUDE OPUS 5.6 / 10 REPOS / SORTED BY STARS</div><div class="frow"><span class="ftitle outline">Opus 5.6</span><span class="fsub">Motion repos</span></div>`, fin);
const grid = el('div', 'grid', '', fin);
const minis = REPOS.map(r => { const m = el('div', 'mini', '', grid); m.cv = canvas(196, 196, el('div', 'mart', '', m));
  el('div', 'mcap', `<div class="mn">${r.name}</div><div class="mo mono"><span>${r.owner}</span><span class="cs">${STAR()}${r.stars}</span></div>`, m); return m; });
const foot = el('div', 'foot mono', `<span class="dim">made with </span>motion-killer`, fin);
const credit = el('div', 'credit mono', 'Stars from GitHub, Dec 23 2026 / Music and sound: original, generated in code', fin);
const pill = el('div', 'pill', `<span class="pp">Brief → reference → storyboard → animate → render → ship</span>
<span class="save"><svg viewBox="0 0 24 24" width="22" height="22"><path id="star" d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="none" stroke="${ACC}" stroke-width="2" stroke-linejoin="round"/></svg><span class="s1">Save this</span><span class="s2">Saved</span></span>`);
const star = pill.querySelector('#star'), s1 = pill.querySelector('.s1'), s2 = pill.querySelector('.s2'), saveBtn = pill.querySelector('.save');
const sparks = Array.from({ length: 8 }, () => el('i', 'spk'));
const cursor = el('div', 'cursor', `<svg viewBox="0 0 28 34" width="30" height="36"><path d="M3 2L3 27L9.5 21L14 31L18.5 29L14 19.5L23 19.5Z" fill="#FFFDF9" stroke="#1F1E1B" stroke-width="2" stroke-linejoin="round"/></svg>`);

// ------------------------------------------------------------------ code layer, copper ghost, film strips
const KW = /\b(const|let|for|while|if|of|new|return)\b/;
function codeLine(ctx, s, x, y) {
  const re = /("[^"]*"|\/\/.*$|\b\d+(?:\.\d+)?\b|\b(?:const|let|for|while|if|of|new|return)\b|[^"\d/]+|.)/g; let m;
  while ((m = re.exec(s))) { const tok = m[0];
    ctx.fillStyle = tok.startsWith('"') ? '#F0B48F' : tok.startsWith('//') ? '#8A8074' : /^\d/.test(tok) ? '#E8906F' : KW.test(tok) && /^[a-z]+$/.test(tok) ? ACC : '#EDE4D6';
    ctx.fillText(tok, x, y); x += ctx.measureText(tok).width; }
  return x;
}
function drawCode(ctx, i, chars, caret = true) {
  ctx.font = `400 21px "JetBrains Mono"`; ctx.textBaseline = 'alphabetic';
  let left = chars; const lines = CODE[i];
  for (let k = 0; k < lines.length + 3; k++) {
    const y = 74 + k * 38; ctx.fillStyle = 'rgba(237,228,214,.32)'; ctx.fillText(String(k + 1).padStart(2, ' '), 26, y);
    if (k >= lines.length) continue;
    const vis = lines[k].slice(0, Math.max(0, left)); left -= lines[k].length + 1;
    const xe = codeLine(ctx, vis, 82, y);
    if (caret && vis.length < lines[k].length && vis.length >= 0 && left < 0 && left > -lines[k].length - 2) { ctx.fillStyle = ACC; ctx.fillRect(xe + 2, y - 19, 11, 24); caret = false; }
  }
}
const totalChars = i => CODE[i].reduce((a, l) => a + l.length + 1, 0);
const ghosts = [];
function buildGhost(i) {
  const w = 500, h = 281, src = document.createElement('canvas'); src.width = w; src.height = h;
  const sx = src.getContext('2d'); sceneInto(sx, i, SCENE_T0, 0, 0, w, h);
  const d = sx.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) L[p] = (d[p * 4] * 0.3 + d[p * 4 + 1] * 0.59 + d[p * 4 + 2] * 0.11) / 255;
  const out = new ImageData(w, h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x, gx = L[p - w + 1] + 2 * L[p + 1] + L[p + w + 1] - L[p - w - 1] - 2 * L[p - 1] - L[p + w - 1];
    const gy = L[p + w - 1] + 2 * L[p + w] + L[p + w + 1] - L[p - w - 1] - 2 * L[p - w] - L[p - w + 1], m = Math.min(1, Math.hypot(gx, gy) * 1.6);
    out.data[p * 4] = 217; out.data[p * 4 + 1] = 128; out.data[p * 4 + 2] = 96; out.data[p * 4 + 3] = m * 255;
  }
  const g = document.createElement('canvas'); g.width = w; g.height = h; g.getContext('2d').putImageData(out, 0, 0); return g;
}
function paintPanel(i, lt) {
  const ctx = panels[i].cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#17120F'; ctx.fillRect(0, 0, VW, VH);
  const bx = VW * easeIO((lt - P_SCAN) / (P_SCAN_END - P_SCAN)), st = SCENE_T0 + Math.max(0, lt - P_SCAN);
  if (bx < VW) {
    ctx.globalAlpha = 0.8; ctx.drawImage(ghosts[i], 0, 0, VW, VH); ctx.globalAlpha = 1;
    const typed = Math.round(totalChars(i) * clamp(lt / 0.6)); if (lt > -0.05) drawCode(ctx, i, typed);
  }
  if (bx > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, bx, VH); ctx.clip(); SCENES[i](ctx, st); ctx.restore();
    if (bx < VW) {
      const g = ctx.createLinearGradient(bx, 0, bx + 120, 0); g.addColorStop(0, 'rgba(217,119,87,.75)'); g.addColorStop(1, 'rgba(217,119,87,0)');
      ctx.fillStyle = g; ctx.fillRect(bx, 0, 120, VH); ctx.fillStyle = '#FFF3E8'; ctx.fillRect(bx - 1.5, 0, 3, VH);
    }
  }
  if (lt > P_LENS && lt < P_LENS_END + 0.2) {
    const a = clamp((lt - P_LENS) / 0.18) * clamp((P_LENS_END + 0.2 - lt) / 0.18), c = lensAt(i, lt), r = 92 * (0.6 + 0.4 * a);
    ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(23,18,15,.9)'; ctx.fillRect(0, 0, VW, VH); drawCode(ctx, i, totalChars(i), false); ctx.restore();
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#FFF6EC'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}
function lensAt(i, lt) { const [x0, y0, x1, y1] = REPOS[i].lens, p = easeIO((lt - P_LENS) / (P_LENS_END - P_LENS)); return { x: x0 + (x1 - x0) * p, y: y0 + (y1 - y0) * p }; }
function buildFilm(i) {
  const ctx = films[i].getContext('2d'), n = 9, w = 1000 / n;
  for (let k = 0; k < n; k++) { sceneInto(ctx, i, SCENE_T0 + k * 0.21, k * w, 0, w - 2, 62, true); }
}

// ------------------------------------------------------------------ timeline
const cues = []; const cue = (t, sfx, o = {}) => cues.push({ t: +t.toFixed(4), sfx, ...o });
const tl = gsap.timeline({ paused: true });
const S = { ask0: 0, saved: 0, burst: 0 };
const SLOT = k => ({ x: 0, y: -14 * Math.min(k, 2), scale: 1 - 0.035 * Math.min(k, 2), rotation: 0, autoAlpha: k < 3 ? 1 : 0, filter: `brightness(${1 - 0.25 * k})` });
const rel = (e) => { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
function tabTo(name, t) { const tb = tabEls[TABS.indexOf(name)]; tl.to(hl, { x: tb.offsetLeft - 6, width: tb.offsetWidth + 12, duration: 0.32, ease: 'power3.inOut' }, t); }

function build() {
  gsap.set(stage, ORANGE);
  REPOS.forEach((_, i) => { ghosts[i] = buildGhost(i); buildFilm(i); paintPanel(i, -1); });
  panels.forEach((p, i) => gsap.set(p, { ...SLOT(i), zIndex: 50 - i }));
  gsap.set(deck, { y: 90, autoAlpha: 0 });
  gsap.set(strips, { autoAlpha: 0 }); gsap.set([strip, film], { autoAlpha: 0 }); gsap.set(films, { autoAlpha: 0 });
  gsap.set([fin, pill], { autoAlpha: 0 });
  gsap.set(minis, { autoAlpha: 0, y: 60 });
  const heads = [fhead, foot, credit]; gsap.set(heads, { autoAlpha: 0, y: 24 });
  gsap.set(s2, { autoAlpha: 0 }); gsap.set(sparks, { autoAlpha: 0 });
  gsap.set(cursor, { x: 980, y: 1400, autoAlpha: 0 });
  const tb0 = tabEls[0]; gsap.set(hl, { x: tb0.offsetLeft - 6, width: tb0.offsetWidth + 12 });

  // --- intro
  tl.from(top, { y: -30, autoAlpha: 0, duration: 0.4, ease: 'power3.out' }, 0.05)
    .from(prompt, { y: -24, autoAlpha: 0, duration: 0.45, ease: 'power3.out' }, 0.12)
    .from(hero.querySelector('.kicker'), { y: 30, autoAlpha: 0, duration: 0.4, ease: 'power3.out' }, 0.2)
    .from(hero.querySelector('.title'), { y: 60, autoAlpha: 0, scale: 0.94, transformOrigin: '0% 100%', duration: 0.55, ease: 'back.out(1.6)' }, 0.25)
    .from(hero.querySelector('.sub'), { y: 40, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, 0.4)
    .from(bar, { y: 60, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, 0.3)
    .from(pipe, { autoAlpha: 0, duration: 0.4 }, TC[0] - 0.1)
    .to(S, { ask0: 1, duration: 0.9, ease: 'none' }, 0.45);
  cue(0.05, 'ui_hover', { gain_db: -14 });
  cue(0.25, 'whoosh_short', { gain_db: -12, align: 'end', pan: -0.2 });
  cue(0.4, 'mech_snap', { gain_db: -12, align: 'peak' });
  cue(0.5, 'ui_typing', { gain_db: -15 });

  // --- cursor clicks "Most starred", the deck rises
  const cr = rel(chip), click = { x: cr.x + cr.w * 0.55, y: cr.y + cr.h * 0.6 };
  tl.to(cursor, { autoAlpha: 1, duration: 0.2 }, 0.55)
    .fromTo(cursor, { x: 760, y: 420 }, { x: click.x, y: click.y, duration: 0.85, ease: 'power3.inOut', immediateRender: false }, T_SORT - 0.9)
    .to(cursor, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, T_SORT - 0.04)
    .to(chip, { scale: 0.92, duration: 0.08, yoyo: true, repeat: 1 }, T_SORT - 0.04)
    .to(deck, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' }, TC[0] - 0.55)
    .to(strip, { autoAlpha: 1, duration: 0.3 }, TC[0] - 0.08)
    .to(film, { autoAlpha: 1, duration: 0.35 }, TC[0] - 0.3);
  cue(T_SORT - 0.04, 'ui_click', { gain_db: -7 });
  cue(T_SORT + 0.02, 'ui_toggle', { gain_db: -12 });
  cue(TC[0] - 0.3, 'whoosh_short', { gain_db: -11, align: 'end' });

  // --- each repo: hand-off, type, scan, lens
  REPOS.forEach((r, i) => {
    const t = TC[i];
    if (i > 0) {
      tl.to(panels[i - 1], { x: -1180, y: 18, scale: 0.94, autoAlpha: 0, duration: 0.42, ease: 'power2.in' }, t - 0.24);
      for (let m = i; m < Math.min(i + 3, REPOS.length); m++) tl.to(panels[m], { ...SLOT(m - i), duration: 0.42, ease: 'power3.out' }, t - 0.22);
      tl.to(strips[i - 1], { autoAlpha: 0, y: -14, duration: 0.16, ease: 'power2.in' }, t - 0.2)
        .set(films[i - 1], { autoAlpha: 0 }, t - 0.05);
      cue(t - 0.06, 'whoosh_short', { gain_db: -11, align: 'end', pan: -0.35, rate: 1 + (i % 3) * 0.04 });
    }
    tl.fromTo(strips[i], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.32, ease: 'power2.out', immediateRender: false }, t - 0.02)
      .set(films[i], { autoAlpha: 1 }, t - 0.05);
    if (i === 0 || r.tab !== REPOS[i - 1].tab) { tabTo(r.tab, t - 0.05); cue(t, 'ui_tap_soft', { gain_db: -16, pan: 0.3 }); }
    cue(t + 0.05, 'ui_typing', { gain_db: -17, rate: 1 + (i % 4) * 0.03 });
    cue(t + P_SCAN, 'scan_beam', { gain_db: -14, pan: -0.3 });
    cue(t + P_SCAN_END - 0.02, 'data_blip', { gain_db: -16, rate: 1 + (i % 5) * 0.04 });
    // cursor brings the lens
    const a = lensAt(i, P_LENS), b = lensAt(i, P_LENS_END);
    tl.to(cursor, { x: PANEL_X + a.x, y: PANEL_Y + a.y, duration: 0.42, ease: 'power3.inOut' }, t + P_LENS - 0.42)
      .to(cursor, { x: PANEL_X + b.x, y: PANEL_Y + b.y, duration: P_LENS_END - P_LENS, ease: 'power1.inOut' }, t + P_LENS)
      .to(cursor, { x: 980, y: 1150, duration: 0.45, ease: 'power2.inOut' }, t + P_LENS_END + 0.02);
    cue(t + P_LENS, 'ui_hover', { gain_db: -16 });
  });

  // --- final: all ten, save the pipeline
  tl.to([top, prompt], { y: -12, autoAlpha: 0, duration: 0.2, ease: 'power2.in', stagger: 0.02 }, T_FINAL - 0.12)
    .to([hero, strip, deck, film, pipe], { y: -70, autoAlpha: 0, duration: 0.24, ease: 'power2.in', stagger: 0.02 }, T_FINAL - 0.12)
    .to(bar, { y: 60, autoAlpha: 0, duration: 0.25, ease: 'power2.in' }, T_FINAL - 0.1)
    .to(cursor, { autoAlpha: 0, duration: 0.15 }, T_FINAL - 0.1)
    .set(fin, { autoAlpha: 1 }, T_FINAL + 0.12)
    .to(heads, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out', stagger: 0.06 }, T_FINAL + 0.2)
    .to(minis, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', stagger: 0.05 }, T_FINAL + 0.3)
    .fromTo(pill, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)', immediateRender: false }, T_FINAL + 1.0);
  cue(T_FINAL + 0.25, 'whoosh_long', { gain_db: -10, align: 'end' });
  cue(T_FINAL + 0.3, 'impact_heavy', { gain_db: -17, align: 'peak' });
  [0, 1, 2, 3].forEach(k => cue(T_FINAL + 0.35 + k * 0.13, 'ui_tap_soft', { gain_db: -16, pan: -0.45 + k * 0.3 }));
  cue(T_FINAL + 1.05, 'notification_pop', { gain_db: -12 });
  const sv = rel(saveBtn), st = rel(star);
  const p = { x: sv.x + sv.w * 0.55, y: sv.y + sv.h * 0.55 };
  tl.set(cursor, { x: 900, y: 1240 }, T_FINAL + 1.0)
    .to(cursor, { autoAlpha: 1, duration: 0.2 }, T_FINAL + 1.3)
    .to(cursor, { x: p.x, y: p.y, duration: 0.75, ease: 'power3.inOut' }, T_SAVE - 0.85)
    .to(cursor, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, T_SAVE)
    .to(saveBtn, { scale: 0.9, duration: 0.08, yoyo: true, repeat: 1 }, T_SAVE)
    .to(S, { saved: 1, duration: 0.25 }, T_SAVE + 0.02)
    .to(s1, { autoAlpha: 0, duration: 0.12 }, T_SAVE + 0.02)
    .to(s2, { autoAlpha: 1, duration: 0.2 }, T_SAVE + 0.12)
    .to(pill, { borderColor: ACC, duration: 0.3 }, T_SAVE + 0.02)
    .to(S, { burst: 1, duration: 0.7, ease: 'power2.out' }, T_SAVE + 0.02)
    .to(cursor, { x: p.x + 90, y: p.y + 150, duration: 1.4, ease: 'power2.inOut' }, T_SAVE + 0.5);
  sparks.forEach(s => gsap.set(s, { left: st.x + st.w / 2 - 4, top: st.y + st.h / 2 - 4 }));
  cue(T_SAVE, 'ui_click', { gain_db: -7 });
  cue(T_SAVE + 0.04, 'particle_sparkle', { gain_db: -12 });
  cue(T_SAVE + 0.06, 'complete_chime', { gain_db: -9, duck: true });
  tl.set({}, {}, DURATION);
}

// ------------------------------------------------------------------ per-frame state
function idxAt(t) { let k = 0; for (let i = 0; i < TC.length; i++) if (t >= TC[i] - 0.05) k = i; return k; }
function draw(t) {
  const k = idxAt(t), lt = t - TC[k];
  // active panel, and the outgoing one while it flies out
  if (t < T_FINAL) {
    paintPanel(k, lt);
    if (k > 0 && t < TC[k] + 0.25) paintPanel(k - 1, t - TC[k - 1]);
    const sc = strips[k].thumb.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sceneInto(sc, k, SCENE_T0 + Math.max(0, lt - P_SCAN), 0, 0, 150, 84, true);
    gsap.set(playhead, { x: 1000 * clamp((lt - P_SCAN) / (TC[1] - TC[0] - P_SCAN + 0.05)), autoAlpha: lt > P_SCAN - 0.1 ? 1 : 0 });
  }
  if (t >= T_FINAL) minis.forEach((m, i) => { const c = m.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); sceneInto(c, i, SCENE_T0 + (t - T_FINAL) + i * 0.13, 0, 0, 196, 196, true); });
  let n, s;
  if (t < TC[0] - 0.05) { n = Math.round(S.ask0 * ASK0.length); s = ASK0; }
  else { s = REPOS[k].ask; n = Math.round(s.length * clamp((lt + 0.05) / 0.5)); }
  ask.textContent = n ? s.slice(0, n) : 'Ask for a motion scene...'; ask.classList.toggle('ph', !n);
  chip.classList.toggle('on', t >= T_SORT);
  cnt.textContent = `${String(t < TC[0] - 0.05 ? 0 : k + 1).padStart(2, '0')} / 10`;
  const cur = t < TC[0] + 0.1 ? 'Everything' : REPOS[idxAt(t - 0.15)].tab;
  tabEls.forEach((e, i) => e.classList.toggle('on', TABS[i] === cur));
  star.setAttribute('fill', S.saved > 0.5 ? ACC : 'none');
  sparks.forEach((sp, j) => { const a = (j / sparks.length) * Math.PI * 2, d = 10 + S.burst * 46;
    gsap.set(sp, { x: Math.cos(a) * d, y: Math.sin(a) * d, autoAlpha: S.burst > 0 && S.burst < 1 ? 1 - S.burst : 0, scale: 1 - S.burst * 0.6 }); });
}

let built = false;
const ready = document.fonts.ready.then(() => { if (!built) { build(); built = true; } window.__videolab.seek(0); });
window.__videolab = {
  width: W, height: H, fps: FPS, duration: DURATION, cues, ready,
  seek(t) { if (!built) return; tl.seek(t, false); draw(t); },
};
