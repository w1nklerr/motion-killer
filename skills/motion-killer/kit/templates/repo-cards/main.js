// The 10 most starred new motion-design repos for Claude Opus 5.6, in a warm orange theme.
// GSAP timeline + DOM/SVG, seekable frame by frame.
import gsap from 'gsap';
import './brand/brand.css';
import './style.css';
import { ART } from './art.js';

const cfg = Object.values(import.meta.glob('../project.json', { eager: true }))[0]?.default ?? {};
const W = cfg.width ?? 1080, H = cfg.height ?? 1350, FPS = cfg.fps ?? 60, DURATION = cfg.duration ?? 19;
const stage = document.getElementById('stage');
Object.assign(stage.style, { width: W + 'px', height: H + 'px' });
document.body.style.width = W + 'px'; document.body.style.height = H + 'px';

// ------------------------------------------------------------------ content
// Stars: GitHub search API, 2026-12-23. Descriptions checked against each README.
const TABS = ['Everything', 'Video', 'Motion', '3D', 'Effects', 'Tools'];
const REPOS = [
  ['OpenMontageInc', 'OpenMontage', 'OpenMontage', 'Turns your coding agent into a full video production studio', 'Video', 5, '90.6k'],
  ['Tonejs', 'Tone.js', 'Tone.js', 'Synths, effects and a beat clock, so the soundtrack is written in code too', 'Tools', 18, '15.1k'],
  ['lemomo-ai', 'lemo-opuscar', 'Lemo-Opuscar', '99 film styles made entirely in code, built for Claude', 'Video', 4, '32.5k'],
  ['dimforge', 'rapier', 'Rapier', 'Fast 2D and 3D physics, so every drop, bounce and crash looks real', '3D', 19, '6.5k'],
  ['LottieFiles', 'motion-design-skill', 'Motion Design Skill', 'Teaches your agent timing, easing and choreography before it animates', 'Motion', 11, '4.9k'],
  ['patch-gg', 'pixelfx', 'pixelfx', '244 pixel art effects, plus a skill that makes new ones', 'Effects', 14, '13.8k'],
  ['pmndrs', 'postprocessing', 'Postprocessing', 'Bloom, depth of field and film grain for any three.js scene', 'Effects', 20, '3.1k'],
  ['arjun988', 'blender-skills', 'Blender Skills', '95 Blender skills that act like a technical art team', '3D', 12, '9.2k'],
  ['iart-ai', 'motion-skills', 'Motion Skills', '56 skills for kinetic type, animated charts, explainers and Reels', 'Motion', 21, '3.6k'],
  ['anthropics', 'skills', 'Anthropic Skills', 'The official skill pack from Anthropic, from art and music to documents', 'Tools', 0, '211k'],
].map(([owner, repo, name, desc, tab, art, stars], i) => ({ owner, repo, name, desc, tab, art, stars, n: String(i + 1).padStart(2, '0') }));
const ASK = 'Find motion repos for Opus 5.6';

// beat grid: 60 / bpm of the music bed in audio/audio.json (tech_pulse_120 -> 0.5 s). Measure it again for your own track.
const BEAT = 0.5, bt = n => +(n * BEAT).toFixed(4);
const T_SORT = bt(3), TC = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map(bt), T_FINAL = bt(24), T_SAVE = bt(28);
const ORANGE = { '--bg': '#F4EFE6', '--gmin': 'rgba(217,119,87,0.10)', '--gmaj': 'rgba(217,119,87,0.24)', '--panel': '#FFFDF9', '--line': '#E6DCCB',
  '--ink': '#1F1E1B', '--dim': '#7D766B', '--soft': '#4C4740', '--acc': '#D97757', '--shadow': '#D97757', '--hlbg': '#D97757', '--hlfg': '#FFFFFF',
  '--mute': '#B7AB99', '--field': '#AFA493' };
const ACC = '#D97757';

let uid = 0;
const svgs = [];
const art = (i) => { const d = document.createElement('div'); d.className = 'art or'; d.innerHTML = ART[i].svg(uid++); svgs.push([d, i]); return d; };
const el = (tag, cls, html = '', parent = stage) => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; parent.appendChild(e); return e; };
const ARROW = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const STAR = (fill = 'currentColor') => `<svg class="st" viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="${fill}"/></svg>`;

// ------------------------------------------------------------------ chrome
const top = el('div', 'top', `<span class="mono dim">@yourhandle / 10 REPOS</span>
<span class="built"><span class="mono dim">BUILT WITH</span><span class="model"><i class="dot"></i>Claude Opus 5.6</span></span>`);
const prompt = el('div', 'prompt', `<span class="chip" id="chip">${STAR()}<span>Top picks</span></span><span class="ask" id="ask"></span><span class="send">${ARROW}</span>`);
const ask = prompt.querySelector('#ask'), chip = prompt.querySelector('#chip');
const hero = el('div', 'hero', `<div class="kicker mono">10 REPOS / CLAUDE OPUS 5.6 / PICKED FOR MOTION</div><div class="title outline">Opus 5.6</div><div class="sub">Motion repos</div>`);
const pipe = el('div', 'pipe mono', ['BRIEF', 'REFERENCE', 'STORYBOARD', 'ANIMATE', 'RENDER', 'SHIP'].join(' <b>→</b> '));
const bar = el('div', 'tabbar', `<span class="hl" id="hl"></span>${TABS.map(t => `<span class="tab">${t}</span>`).join('')}<span class="count mono"><i class="dot"></i><span id="cnt"></span></span>`);
const tabEls = [...bar.querySelectorAll('.tab')], hl = bar.querySelector('#hl'), cnt = bar.querySelector('#cnt');

const deck = el('div', 'deck');
const cards = REPOS.map(r => { const c = el('div', 'acard', '', deck); c.appendChild(art(r.art));
  el('div', 'cap', `<div class="nm">${r.name}</div><div class="ow mono">${r.owner}</div><div class="ft mono"><span>${r.n}</span><span class="cs">${STAR()}${r.stars}</span></div>`, c); return c; });
const info = el('div', 'info');
const infos = REPOS.map(r => el('div', 'icontent', `<div class="irow mono dim"><span>${r.n} / 10</span><span>GITHUB ↗</span></div>
<div class="iowner mono">${r.owner}</div><div class="iname">${r.name}</div><div class="idesc">${r.desc}</div>
<div class="ispace"></div><div class="igh mono dim">github.com</div><div class="ipath mono">${r.owner}/${r.repo}</div>
<div class="ibot"><span class="istars mono">${STAR()}${r.stars} stars</span><span class="open">Open ↗</span></div>`, info));

// ------------------------------------------------------------------ final: all ten
const fin = el('div', 'final');
const fhead = el('div', 'fhead', `<div class="kicker mono">CLAUDE OPUS 5.6 / 10 REPOS / PICKED FOR MOTION</div><div class="frow"><span class="ftitle outline">Opus 5.6</span><span class="fsub">Motion repos</span></div>`, fin);
const grid = el('div', 'grid', '', fin);
const minis = REPOS.map(r => { const m = el('div', 'mini', '', grid); m.appendChild(art(r.art));
  el('div', 'mcap', `<div class="mn">${r.name}</div><div class="mo mono"><span>${r.owner}</span><span class="cs">${STAR()}${r.stars}</span></div>`, m); return m; });
const foot = el('div', 'foot mono', `<span class="dim">made with </span>motion-killer`, fin);
const credit = el('div', 'credit mono', 'Stars from GitHub, Dec 23 2026 / Music and sound: original, generated in code', fin);
const pill = el('div', 'pill', `<span class="pp">Brief → reference → storyboard → animate → render → ship</span>
<span class="save"><svg viewBox="0 0 24 24" width="22" height="22"><path id="star" d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="none" stroke="${ACC}" stroke-width="2" stroke-linejoin="round"/></svg><span class="s1">Save this</span><span class="s2">Saved</span></span>`);
const star = pill.querySelector('#star'), s1 = pill.querySelector('.s1'), s2 = pill.querySelector('.s2'), saveBtn = pill.querySelector('.save');
const sparks = Array.from({ length: 8 }, () => el('i', 'spk'));
const cursor = el('div', 'cursor', `<svg viewBox="0 0 28 34" width="30" height="36"><path d="M3 2L3 27L9.5 21L14 31L18.5 29L14 19.5L23 19.5Z" fill="#FFFDF9" stroke="#1F1E1B" stroke-width="2" stroke-linejoin="round"/></svg>`);

// ------------------------------------------------------------------ timeline
const cues = []; const cue = (t, sfx, o = {}) => cues.push({ t: +t.toFixed(4), sfx, ...o });
const tl = gsap.timeline({ paused: true });
const S = { ask: 0, saved: 0, burst: 0 };
const POS = { active: { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 1 }, peek: { x: 412, y: 26, scale: 0.82, rotation: -5, autoAlpha: 1 },
  queue: { x: 720, y: 60, scale: 0.8, rotation: -9, autoAlpha: 0 }, gone: { x: -560, y: 10, scale: 0.96, rotation: -7, autoAlpha: 0 } };
const txt = c => c.querySelectorAll('svg text');
const rel = (e) => { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
function tabTo(name, t) { const tb = tabEls[TABS.indexOf(name)]; tl.to(hl, { x: tb.offsetLeft - 6, width: tb.offsetWidth + 12, duration: 0.32, ease: 'power3.inOut' }, t); }

function deckRun(t0, T) {
  tl.fromTo(cards[0], { ...POS.queue, x: 0, y: 300, rotation: 4, scale: 0.9 }, { ...POS.active, duration: 0.6, ease: 'power3.out', immediateRender: false }, t0)
    .set(cards[0], { zIndex: 10 }, t0)
    .fromTo(cards[1], { ...POS.queue, x: 412, y: 320 }, { ...POS.peek, duration: 0.6, ease: 'power3.out', immediateRender: false }, t0 + 0.1)
    .fromTo(info, { y: 300, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', immediateRender: false }, t0 + 0.12)
    .to(cards[0].querySelector('.cap'), { autoAlpha: 1, duration: 0.3 }, t0 + 0.4)
    .set(txt(cards[0]), { autoAlpha: 1 }, t0 + 0.35)
    .fromTo(infos[0], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', immediateRender: false }, t0 + 0.45);
  tabTo(REPOS[0].tab, t0);
  cue(t0 + 0.5, 'whoosh_short', { gain_db: -11, align: 'end', pan: 0.2 });
  cue(t0 + 0.6, 'ui_tap_soft', { gain_db: -10, align: 'peak' });
  for (let i = 1; i < cards.length; i++) {
    const t = T[i], out = cards[i - 1], inn = cards[i], nxt = cards[i + 1];
    tl.to(out.querySelector('.cap'), { autoAlpha: 0, duration: 0.12 }, t - 0.12)
      .set(txt(out), { autoAlpha: 0 }, t - 0.1)
      .to(out, { ...POS.gone, duration: 0.42, ease: 'power2.in' }, t - 0.08).set(out, { zIndex: 2 }, t - 0.08)
      .to(inn, { ...POS.active, duration: 0.55, ease: 'power3.out' }, t).set(inn, { zIndex: 10 }, t)
      .set(txt(inn), { autoAlpha: 1 }, t + 0.3)
      .to(inn.querySelector('.cap'), { autoAlpha: 1, duration: 0.25 }, t + 0.32)
      .to(infos[i - 1], { autoAlpha: 0, y: -16, duration: 0.16, ease: 'power2.in' }, t - 0.1)
      .fromTo(infos[i], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.34, ease: 'power2.out', immediateRender: false }, t + 0.1)
      .to(info, { x: -10, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }, t);
    if (nxt) tl.fromTo(nxt, { ...POS.queue }, { ...POS.peek, duration: 0.5, ease: 'power3.out', immediateRender: false }, t + 0.08);
    if (REPOS[i].tab !== REPOS[i - 1].tab) { tabTo(REPOS[i].tab, t); cue(t + 0.05, 'ui_tap_soft', { gain_db: -16, pan: 0.3 }); }
    cue(t + 0.18, 'whoosh_short', { gain_db: -12, align: 'end', pan: i % 2 ? -0.35 : 0.35, rate: 1 + (i % 3) * 0.04 });
    cue(t + 0.12, 'data_blip', { gain_db: -19, rate: 1 + (i % 5) * 0.03 });
  }
}

function build() {
  gsap.set(stage, ORANGE);
  cards.forEach(c => { gsap.set(c, { ...POS.queue, zIndex: 1 }); gsap.set(c.querySelector('.cap'), { autoAlpha: 0 }); gsap.set(txt(c), { autoAlpha: 0 }); });
  gsap.set(infos, { autoAlpha: 0 }); gsap.set(info, { autoAlpha: 0 });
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
    .from(hero.querySelector('.sub'), { y: 40, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, 0.38)
    .from(bar, { y: 60, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, 0.3)
    .from(pipe, { autoAlpha: 0, duration: 0.5 }, 0.6)
    .to(S, { ask: 1, duration: 0.9, ease: 'none' }, 0.45);
  cue(0.05, 'ui_hover', { gain_db: -14 });
  cue(0.25, 'whoosh_short', { gain_db: -12, align: 'end', pan: -0.2 });
  cue(0.4, 'mech_snap', { gain_db: -12, align: 'peak' });
  cue(0.5, 'ui_typing', { gain_db: -15 });

  // --- cursor clicks "Most starred", the deck sorts in
  const cr = rel(chip), click = { x: cr.x + cr.w * 0.55, y: cr.y + cr.h * 0.6 };
  tl.to(cursor, { autoAlpha: 1, duration: 0.2 }, 0.55)
    .fromTo(cursor, { x: 760, y: 420 }, { x: click.x, y: click.y, duration: 0.85, ease: 'power3.inOut', immediateRender: false }, T_SORT - 0.9)
    .to(cursor, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, T_SORT - 0.04)
    .to(chip, { scale: 0.92, duration: 0.08, yoyo: true, repeat: 1 }, T_SORT - 0.04)
    .to(cursor, { x: 900, y: 1140, duration: 1.1, ease: 'power2.inOut' }, T_SORT + 0.25)
    .to(cursor, { x: 790, y: 1175, duration: 8, ease: 'sine.inOut' }, T_SORT + 1.4);
  cue(T_SORT - 0.04, 'ui_click', { gain_db: -7 });
  cue(T_SORT + 0.02, 'ui_toggle', { gain_db: -12 });
  deckRun(TC[0] - 0.5, TC);

  // --- final: all ten, save the pipeline
  tl.to([top, prompt], { y: -12, autoAlpha: 0, duration: 0.2, ease: 'power2.in', stagger: 0.02 }, T_FINAL - 0.12)
    .to([hero, pipe, deck, info], { y: -70, autoAlpha: 0, duration: 0.24, ease: 'power2.in', stagger: 0.02 }, T_FINAL - 0.1)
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
function idxAt(t, T) { let k = 0; for (let i = 0; i < T.length; i++) if (t >= T[i] + 0.1) k = i; return k; }
function draw(t) {
  for (const [root, i] of svgs) ART[i].upd(root, t);
  const n = Math.round(S.ask * ASK.length);
  ask.textContent = n ? ASK.slice(0, n) : 'Ask for a motion scene...'; ask.classList.toggle('ph', !n);
  chip.classList.toggle('on', t >= T_SORT);
  cnt.textContent = `${String(t < TC[0] - 0.5 ? 0 : idxAt(t, TC) + 1).padStart(2, '0')} / 10`;
  const cur = t < TC[0] - 0.36 ? 'Everything' : REPOS[idxAt(t - 0.14, TC)].tab;
  tabEls.forEach((e, i) => e.classList.toggle('on', TABS[i] === cur));
  star.setAttribute('fill', S.saved > 0.5 ? ACC : 'none');
  sparks.forEach((s, j) => { const a = (j / sparks.length) * Math.PI * 2, d = 10 + S.burst * 46;
    gsap.set(s, { x: Math.cos(a) * d, y: Math.sin(a) * d, autoAlpha: S.burst > 0 && S.burst < 1 ? 1 - S.burst : 0, scale: 1 - S.burst * 0.6 }); });
}

let built = false;
const ready = document.fonts.ready.then(() => { if (!built) { build(); built = true; } window.__videolab.seek(0); });
window.__videolab = {
  width: W, height: H, fps: FPS, duration: DURATION, cues, ready,
  seek(t) { if (!built) return; tl.seek(t, false); draw(t); },
};
