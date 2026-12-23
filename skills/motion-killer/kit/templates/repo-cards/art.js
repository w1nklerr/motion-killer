// Original line drawings for the repo cards (SVG, 300x300). Each has svg(uid) and upd(root, t),
// where t is the composition time in seconds: every loop is a pure function of t (seekable).
const INK = '#F2F2EE', PINK = '#FF3EA5', DEEP = '#C2187A', PANEL = '#0B0B0D', DIM = '#8B8B8B', CORAL = '#FF7A59', OK = '#3DDC97', WARN = '#FFB547';
const MONO = `font-family="JetBrains Mono" font-weight="700"`, HEAD = `font-family="Space Grotesk" font-weight="700"`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (p, a, b) => ease((p - a) / (b - a));
const K = (root, k) => (root._k ??= {})[k] ??= root.querySelector(`[data-k="${k}"]`);

function wrap(uid, inner, defs = '', over = '') {
  return `<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
<defs><pattern id="g${uid}" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" fill="none" stroke="rgba(255,62,165,.17)" stroke-width="1"/></pattern>
<filter id="s${uid}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feDropShadow dx="5" dy="5" stdDeviation="0" flood-color="#3A3A3A" flood-opacity="1"/></filter>${defs}</defs>
<rect width="300" height="300" fill="#050507"/><rect width="300" height="300" fill="url(#g${uid})"/>
<g filter="url(#s${uid})" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="${PANEL}">${inner}</g>${over}</svg>`;
}
const folder = (x, y, w, h, tab = PANEL) =>
  `<path d="M${x} ${y + 16}V${y + 7}Q${x} ${y} ${x + 7} ${y}H${x + 50}L${x + 64} ${y + 16}Z" fill="${tab}"/><rect x="${x}" y="${y + 14}" width="${w}" height="${h}" rx="10"/>`;

export const ART = [
  // 1 anthropics/skills: a stack of skill folders, a SKILL.md sheet rising out of the front one
  {
    svg: u => wrap(u, `${folder(104, 52, 150, 110)}${folder(82, 76, 166, 120)}
<g data-k="paper"><rect x="96" y="70" width="112" height="124" rx="7"/><path d="M112 94H190M112 112H178M112 130H186M112 148H160" stroke="${DIM}" stroke-width="3"/></g>
${folder(52, 110, 196, 146, PINK)}
<text x="74" y="236" ${MONO} font-size="21" fill="${INK}" stroke="none">SKILL.md</text>
<path data-k="spark" d="M0 -18L5 -5L18 0L5 5L0 18L-5 5L-18 0L-5 -5Z" fill="${PINK}" stroke="${INK}" stroke-width="2.5"/>`),
    upd(r, t) {
      K(r, 'paper').setAttribute('transform', `translate(0 ${(-10 - 12 * Math.sin(t * 2.1)).toFixed(2)})`);
      K(r, 'spark').setAttribute('transform', `translate(258 52) rotate(${(t * 70).toFixed(1)}) scale(${(0.85 + 0.2 * Math.sin(t * 4)).toFixed(3)})`);
    },
  },
  // 2 anthropics/claude-plugins-official: a plug that seats into a wall plate, the plate lights pink
  {
    svg: u => wrap(u, `<rect data-k="glow" x="190" y="66" width="92" height="168" rx="22" fill="none" stroke="${PINK}" stroke-width="5"/>
<rect x="200" y="76" width="72" height="148" rx="16"/>
<rect x="198" y="126" width="14" height="12" rx="3" fill="#050507" stroke="none"/><rect x="198" y="162" width="14" height="12" rx="3" fill="#050507" stroke="none"/>
<circle cx="246" cy="150" r="9" fill="none" stroke="${DIM}" stroke-width="3"/>
<g data-k="plug"><path d="M-40 268C30 262 20 150 70 150" fill="none" stroke-width="9"/><path d="M-40 268C30 262 20 150 70 150" fill="none" stroke="${PANEL}" stroke-width="3"/>
<rect x="66" y="112" width="84" height="76" rx="14"/><path d="M82 130H134" stroke="${DIM}" stroke-width="3"/><circle cx="90" cy="166" r="5" data-k="led" fill="${DIM}" stroke="none"/>
<path d="M150 132H182M150 168H182" stroke-width="8"/></g>`),
    upd(r, t) {
      const p = (t % 2) / 2, e = p < 0.35 ? seg(p, 0, 0.35) : p < 0.82 ? 1 : 1 - seg(p, 0.82, 1);
      K(r, 'plug').setAttribute('transform', `translate(${(e * 24).toFixed(2)} 0)`);
      const on = e > 0.97 ? 1 : 0;
      K(r, 'glow').setAttribute('opacity', on); K(r, 'led').setAttribute('fill', on ? PINK : DIM);
    },
  },
  // 3 obra/superpowers: a clipboard checklist that ticks itself (plan, debug, verify) with a bolt
  {
    svg: u => wrap(u, `<rect x="62" y="56" width="168" height="214" rx="16"/><rect x="108" y="40" width="76" height="30" rx="9" fill="${PINK}"/>
${['plan', 'debug', 'verify'].map((w, i) => { const y = 112 + i * 54; return `<rect x="84" y="${y - 17}" width="34" height="34" rx="8"/>
<text x="134" y="${y + 9}" ${HEAD} font-size="25" fill="${INK}" stroke="none">${w}</text>
<path data-k="c${i}" d="M91 ${y}L99 ${y + 9}L113 ${y - 9}" pathLength="1" stroke-dasharray="1" fill="none" stroke="${PINK}" stroke-width="5.5"/>`; }).join('')}
<path data-k="bolt" d="M262 26L238 72H256L244 112L280 58H260Z" fill="${WARN}"/>`),
    upd(r, t) {
      const p = (t % 3.6) / 3.6, out = p > 0.88 ? 1 - seg(p, 0.88, 0.98) : 1;
      for (let i = 0; i < 3; i++) { const d = seg(p, 0.12 + 0.22 * i, 0.3 + 0.22 * i) * out; K(r, 'c' + i).setAttribute('stroke-dashoffset', (1 - d).toFixed(3)); }
      K(r, 'bolt').setAttribute('transform', `translate(0 ${(3 * Math.sin(t * 5)).toFixed(2)})`);
    },
  },
  // 4 robonuggets/skill-creator-plus: a lens audits a SKILL.md page, the lines it covers turn pink
  {
    svg: u => wrap(u, `<rect x="52" y="40" width="172" height="222" rx="12"/>
<text x="72" y="76" ${MONO} font-size="18" fill="${INK}" stroke="none">SKILL.md</text>
<path d="M72 104H196M72 126H176M72 148H200M72 170H158M72 192H190M72 214H170M72 236H140" stroke="${DIM}" stroke-width="4"/>
<g clip-path="url(#cp${u})"><path d="M72 104H196M72 126H176M72 148H200M72 170H158M72 192H190M72 214H170M72 236H140" stroke="${PINK}" stroke-width="4"/></g>
<g data-k="lens"><circle r="36" fill="none" stroke-width="6"/><path d="M26 26L58 58" stroke-width="11"/></g>
<g data-k="badge"><circle r="25" fill="${OK}"/><path d="M-10 0L-3 8L11 -8" fill="none" stroke="${PANEL}" stroke-width="5"/></g>`,
    `<clipPath id="cp${u}"><circle data-k="clipc" r="33"/></clipPath>`),
    upd(r, t) {
      const cx = 136 + 46 * Math.sin(t * 1.25), cy = 160 + 58 * Math.sin(t * 0.85 + 1);
      K(r, 'lens').setAttribute('transform', `translate(${cx.toFixed(2)} ${cy.toFixed(2)})`);
      const c = K(r, 'clipc'); c.setAttribute('cx', cx.toFixed(2)); c.setAttribute('cy', cy.toFixed(2));
      const p = (t % 2.5) / 2.5, s = p < 0.15 ? 0.6 + 0.4 * seg(p, 0, 0.15) + 0.15 * Math.sin(seg(p, 0, 0.15) * Math.PI) : 1;
      K(r, 'badge').setAttribute('transform', `translate(242 238) scale(${s.toFixed(3)})`);
    },
  },
  // 5 heygen-com/hyperframes: an HTML tag feeding a rolling film strip
  {
    svg: u => wrap(u, `<text x="24" y="172" ${MONO} font-size="62" fill="${INK}" stroke="none">&lt;/&gt;</text>
<path d="M150 150H182M172 140L184 150L172 160" fill="none" stroke="${PINK}" stroke-width="5"/>
<rect x="194" y="22" width="88" height="256" rx="6"/>
<g clip-path="url(#fc${u})"><g data-k="strip">${[-2, -1, 0, 1, 2, 3].map(k => { const y = 30 + k * 80, m = ((k % 2) + 2) % 2;
      return `<rect x="208" y="${y + 8}" width="60" height="60" rx="5" fill="#050507"/>
${m ? `<circle cx="238" cy="${y + 38}" r="14" fill="${PINK}"/>` : `<path d="M220 ${y + 56}L236 ${y + 26}L256 ${y + 56}Z" fill="${PANEL}"/>`}
${[0, 1, 2, 3, 4].map(j => `<rect x="199" y="${y + 4 + j * 16}" width="5" height="8" rx="1.5" fill="${INK}" stroke="none"/><rect x="272" y="${y + 4 + j * 16}" width="5" height="8" rx="1.5" fill="${INK}" stroke="none"/>`).join('')}`; }).join('')}</g></g>`,
    `<clipPath id="fc${u}"><rect x="196" y="24" width="84" height="252" rx="5"/></clipPath>`),
    upd(r, t) { K(r, 'strip').setAttribute('transform', `translate(0 ${((t * 90) % 160).toFixed(2)})`); },
  },
  // 6 remotion-dev/skills: a video timeline with clips, keyframes and a sweeping playhead
  {
    svg: u => wrap(u, `<rect x="24" y="58" width="252" height="190" rx="14"/>
<path d="M44 76L60 86L44 96Z" fill="${PINK}"/>
<text data-k="tc" x="74" y="93" ${MONO} font-size="17" fill="${INK}" stroke="none">00:00</text>
<path d="M44 112H256" stroke="${DIM}" stroke-width="2"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<path d="M${44 + i * 21.2} 106V112" stroke="${DIM}" stroke-width="2"/>`).join('')}
<rect x="48" y="124" width="92" height="26" rx="6"/><rect x="148" y="124" width="96" height="26" rx="6" fill="${PINK}"/>
<rect x="72" y="160" width="132" height="26" rx="6" fill="${DEEP}"/>
${[64, 112, 168, 226].map(x => `<rect x="${x - 8}" y="${208 - 8}" width="16" height="16" rx="2" transform="rotate(45 ${x} 208)" fill="${PANEL}"/>`).join('')}
<g data-k="ph"><path d="M0 102V232" stroke="${PINK}" stroke-width="3.5"/><path d="M-8 98H8L0 108Z" fill="${PINK}" stroke-width="2"/></g>`),
    upd(r, t) {
      const p = (t % 3) / 3; K(r, 'ph').setAttribute('transform', `translate(${(46 + p * 208).toFixed(2)} 0)`);
      const tc = K(r, 'tc'), s = `00:0${Math.floor(p * 3)}`; if (tc.textContent !== s) tc.textContent = s;
    },
  },
  // 7 glebis/claude-skills: a reference strip cut into shots that drop onto a numbered storyboard
  {
    svg: u => {
      const mini = (x, y, k) => [`<circle cx="${x + 22}" cy="${y + 26}" r="11" fill="${PINK}" stroke-width="2.5"/><path d="M${x + 6} ${y + 46}H${x + 60}" stroke-width="2.5"/>`,
        `<path d="M${x + 33} ${y + 12}V${y + 40}M${x + 24} ${y + 24}H${x + 42}" stroke-width="3"/><circle cx="${x + 33}" cy="${y + 12}" r="5" fill="${INK}" stroke="none"/>`,
        `<path d="M${x + 6} ${y + 44}L${x + 24} ${y + 18}L${x + 38} ${y + 34}L${x + 48} ${y + 24}L${x + 62} ${y + 44}Z" fill="${DEEP}" stroke-width="2.5"/>`][k];
      return wrap(u, `<rect x="20" y="36" width="260" height="78" rx="8"/>
${[0, 1, 2].map(k => `<rect x="${32 + k * 86}" y="48" width="66" height="54" rx="5" fill="#050507"/>`).join('')}
<path data-k="cut" d="M108 26V124M194 26V124" stroke="${PINK}" stroke-width="3" stroke-dasharray="7 7"/>
${[0, 1, 2].map(k => `<rect x="${32 + k * 86}" y="164" width="66" height="54" rx="5" fill="none" stroke="${DIM}" stroke-width="2.5" stroke-dasharray="6 6"/>
<text x="${48 + k * 86}" y="250" ${MONO} font-size="17" fill="${INK}" stroke="none">0${k + 1}</text>`).join('')}
${[0, 1, 2].map(k => `<g data-k="f${k}"><rect x="${32 + k * 86}" y="48" width="66" height="54" rx="5" fill="#050507"/>${mini(32 + k * 86, 48, k)}</g>`).join('')}`);
    },
    upd(r, t) {
      const p = (t % 3.6) / 3.6, back = p > 0.86 ? 1 - seg(p, 0.86, 1) : 1;
      for (let k = 0; k < 3; k++) {
        const d = seg(p, 0.15 + k * 0.12, 0.38 + k * 0.12) * back, f = K(r, 'f' + k);
        f.setAttribute('transform', `translate(0 ${(d * 116).toFixed(2)})`);
        f.firstElementChild.setAttribute('stroke', d > 0.98 ? PINK : INK);
      }
      K(r, 'cut').setAttribute('stroke-dashoffset', (-t * 30).toFixed(1));
    },
  },
  // 8 vishalsachdev/claude-skills: a turning cube with six prompt levers beside it
  {
    svg: u => wrap(u, `<g data-k="cube"></g>
${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${196 + i * 15} 84V226" stroke="${DIM}" stroke-width="3"/><rect data-k="k${i}" x="${189 + i * 15}" y="0" width="14" height="10" rx="3" fill="${PINK}" stroke-width="2.5"/>
<text x="${192 + i * 15}" y="252" ${MONO} font-size="13" fill="${INK}" stroke="none">${i + 1}</text>`).join('')}`),
    upd(r, t) {
      const a = t * 0.8, b = -0.55, S = 50, cx = 102, cy = 158;
      const V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([x, y, z]) => {
        const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a);
        const y2 = y * Math.cos(b) - z1 * Math.sin(b), z2 = y * Math.sin(b) + z1 * Math.cos(b);
        return [cx + x1 * S, cy + y2 * S, z2];
      });
      const F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]];
      const fill = [PANEL, PANEL, PINK, PANEL, DEEP, PANEL];
      const vis = F.map((f, i) => ({ f, i, z: f.reduce((s, k) => s + V[k][2], 0) / 4 })).sort((p, q) => p.z - q.z).slice(3);
      K(r, 'cube').innerHTML = vis.map(({ f, i }) => `<path d="M${f.map(k => V[k][0].toFixed(1) + ' ' + V[k][1].toFixed(1)).join('L')}Z" fill="${fill[i]}"/>`).join('');
      for (let i = 0; i < 6; i++) K(r, 'k' + i).setAttribute('y', (150 + 58 * Math.sin(t * 1.3 + i * 1.1)).toFixed(2));
    },
  },
  // 9 vercel-labs/skills: a terminal runs "npx skills add", a skill drops into the box
  {
    svg: u => wrap(u, `<rect x="22" y="34" width="256" height="140" rx="12"/><path d="M22 64H278" stroke-width="3"/>
<circle cx="42" cy="49" r="5" fill="${PINK}" stroke="none"/><circle cx="58" cy="49" r="5" fill="${DIM}" stroke="none"/><circle cx="74" cy="49" r="5" fill="${DIM}" stroke="none"/>
<text data-k="cmd" x="40" y="100" ${MONO} font-size="18" fill="${INK}" stroke="none">$</text>
<rect x="40" y="128" width="220" height="14" rx="7" fill="none" stroke-width="2.5"/><rect data-k="bar" x="40" y="128" width="0" height="14" rx="7" fill="${PINK}" stroke="none"/>
<path data-k="arr" d="M150 0V26M138 16L150 28L162 16" fill="none" stroke="${PINK}" stroke-width="5"/>
<path d="M98 222L84 206H216L202 222" fill="${PANEL}"/><rect x="98" y="218" width="104" height="58" rx="6"/><path d="M128 238H172" stroke="${DIM}" stroke-width="3"/>`),
    upd(r, t) {
      const p = (t % 3) / 3, full = '$ npx skills add', n = 2 + Math.round(seg(p, 0.02, 0.34) * (full.length - 2));
      const c = K(r, 'cmd'), s = full.slice(0, n) + (p < 0.36 ? '_' : ''); if (c.textContent !== s) c.textContent = s;
      K(r, 'bar').setAttribute('width', (seg(p, 0.38, 0.7) * 220).toFixed(1));
      const d = seg(p, 0.7, 0.92); K(r, 'arr').setAttribute('transform', `translate(0 ${(170 + d * 36).toFixed(2)})`);
      K(r, 'arr').setAttribute('opacity', p < 0.66 || p > 0.95 ? 0 : 1);
    },
  },
  // 10 a coral mascot bobbing on the beat over a waveform
  {
    svg: u => wrap(u, `<g data-k="bot"><path d="M196 74L206 44" stroke-width="4"/><circle cx="207" cy="40" r="8" fill="${PINK}"/>
<rect x="66" y="112" width="18" height="40" rx="7" fill="${PANEL}"/><rect x="216" y="112" width="18" height="40" rx="7" fill="${PANEL}"/>
<rect x="80" y="72" width="140" height="112" rx="32" fill="${CORAL}"/>
<rect x="100" y="98" width="100" height="52" rx="18" fill="#050507"/>
<rect data-k="e0" x="124" y="110" width="18" height="28" rx="9" fill="${INK}" stroke="none"/><rect data-k="e1" x="158" y="110" width="18" height="28" rx="9" fill="${INK}" stroke="none"/>
<rect x="116" y="184" width="68" height="18" rx="6" fill="${CORAL}"/></g>
${Array.from({ length: 15 }, (_, i) => `<rect data-k="w${i}" x="${46 + i * 14.5}" y="240" width="8" height="10" rx="4" fill="${PINK}" stroke="none"/>`).join('')}`),
    upd(r, t) {
      K(r, 'bot').setAttribute('transform', `translate(0 ${(-5 * Math.abs(Math.sin(t * Math.PI * 2))).toFixed(2)})`);
      const bp = (t % 2.6) / 2.6, bl = bp > 0.9 && bp < 0.96 ? 0.15 : 1;
      for (const e of ['e0', 'e1']) K(r, e).setAttribute('transform', `translate(0 ${(124 * (1 - bl)).toFixed(2)}) scale(1 ${bl})`);
      for (let i = 0; i < 15; i++) {
        const h = 8 + 34 * Math.abs(Math.sin(t * 4.2 + i * 0.75)) * (0.45 + 0.55 * Math.sin((i / 14) * Math.PI));
        const w = K(r, 'w' + i); w.setAttribute('height', h.toFixed(1)); w.setAttribute('y', (252 - h / 2).toFixed(1));
      }
    },
  },
  // 11 openai/plugins: a tray of plugin tiles, the last one drops in and snaps into place
  {
    svg: u => wrap(u, `${[[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]].map(([c, r], i) => { const x = 46 + c * 74, y = 58 + r * 74;
      const ic = [`<rect x="${x + 16}" y="${y + 16}" width="32" height="32" rx="3" fill="none" stroke-width="3"/><path d="M${x + 10} ${y + 22}H${x + 54}M${x + 22} ${y + 10}V${y + 54}" stroke-width="2.5"/>`,
        `<path d="M${x + 24} ${y + 18}L${x + 46} ${y + 32}L${x + 24} ${y + 46}Z" fill="${PINK}" stroke-width="2.5"/>`,
        `<rect x="${x + 14}" y="${y + 20}" width="30" height="22" rx="3" stroke-width="2.5"/><rect x="${x + 20}" y="${y + 26}" width="30" height="22" rx="3" fill="${PINK}" stroke-width="2.5"/>`,
        `<path d="M${x + 22} ${y + 20}L${x + 12} ${y + 32}L${x + 22} ${y + 44}M${x + 42} ${y + 20}L${x + 52} ${y + 32}L${x + 42} ${y + 44}" fill="none" stroke-width="3"/>`,
        `<circle cx="${x + 32}" cy="${y + 32}" r="14" fill="none" stroke-width="3"/><path d="M${x + 18} ${y + 32}H${x + 46}M${x + 32} ${y + 18}C${x + 24} ${y + 26} ${x + 24} ${y + 38} ${x + 32} ${y + 46}M${x + 32} ${y + 18}C${x + 40} ${y + 26} ${x + 40} ${y + 38} ${x + 32} ${y + 46}" fill="none" stroke-width="2"/>`][i];
      return `<rect x="${x}" y="${y}" width="64" height="64" rx="14"/>${ic}`; }).join('')}
<rect x="194" y="132" width="64" height="64" rx="14" fill="none" stroke="${DIM}" stroke-width="2.5" stroke-dasharray="6 6"/>
<g data-k="t"><rect x="194" y="132" width="64" height="64" rx="14" fill="${PINK}"/><path d="M226 150V178M212 164H240" stroke-width="5"/></g>
<text x="46" y="246" ${MONO} font-size="20" fill="${INK}" stroke="none">plugin.json</text>`),
    upd(r, t) {
      const p = (t % 2.4) / 2.4, d = p < 0.3 ? 1 - seg(p, 0, 0.3) : p > 0.9 ? seg(p, 0.9, 1) : 0;
      const g = K(r, 't'); g.setAttribute('transform', `translate(0 ${(-90 * d).toFixed(2)})`); g.setAttribute('opacity', (1 - d * 0.9).toFixed(3));
    },
  },
  // 12 greensock/gsap-skills: an ease curve, a dot riding it and a box moving with the same easing
  {
    svg: u => wrap(u, `<rect x="34" y="46" width="232" height="168" rx="12"/>
<path d="M54 196H250M54 196V62" stroke="${DIM}" stroke-width="2.5"/>
<path d="M54 196C134 196 170 62 250 62" fill="none" stroke="${PINK}" stroke-width="4.5"/>
<circle data-k="dot" r="9" fill="${INK}" stroke-width="3"/>
<path d="M54 254H250" stroke="${DIM}" stroke-width="3"/><rect data-k="box" x="0" y="238" width="32" height="32" rx="8" fill="${PINK}"/>`, '',
`<text x="54" y="36" ${MONO} font-size="16" fill="${INK}">power3.inOut</text>`),
    upd(r, t) {
      const p = (t % 2.2) / 2.2, u = clamp(p / 0.75), e = ease(u);
      const bz = (a, b, c, d, s) => (1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * b + 3 * (1 - s) * s * s * c + s ** 3 * d;
      const dot = K(r, 'dot'); dot.setAttribute('cx', bz(54, 134, 170, 250, u).toFixed(2)); dot.setAttribute('cy', bz(196, 196, 62, 62, u).toFixed(2));
      K(r, 'box').setAttribute('x', (38 + 196 * e).toFixed(2));
    },
  },
  // 13 EL4CTEO/blender-skills: a rigged armature waving under a spot light
  {
    svg: u => wrap(u, `<path d="M56 40L30 112M56 40L104 104" stroke="${DIM}" stroke-width="2.5" stroke-dasharray="5 6"/>
<path d="M44 26H70L64 46H50Z" fill="${PANEL}"/>
<g data-k="rig"></g>`),
    upd(r, t) {
      const bone = (a, b, w = 9) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), px = -dy / L * w, py = dx / L * w, mx = a[0] + dx * 0.2, my = a[1] + dy * 0.2;
        return `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${(mx + px).toFixed(1)} ${(my + py).toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}L${(mx - px).toFixed(1)} ${(my - py).toFixed(1)}Z"/>`; };
      const j = (p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6" fill="${PINK}" stroke-width="2.5"/>`;
      const hip = [170, 196], chest = [170, 128], head = [170, 96];
      const a1 = -2.2 + 0.55 * Math.sin(t * 3), a2 = a1 + 0.6 + 0.5 * Math.sin(t * 3 + 0.8);
      const el = [chest[0] + 46 * Math.cos(a1), chest[1] + 46 * Math.sin(a1)], wr = [el[0] + 40 * Math.cos(a2), el[1] + 40 * Math.sin(a2)];
      const el2 = [chest[0] - 34, chest[1] + 36], wr2 = [el2[0] + 2, el2[1] + 40];
      const k1 = [150, 232], k2 = [192, 232], f1 = [146, 272], f2 = [198, 272];
      K(r, 'rig').innerHTML = bone(hip, chest, 11) + bone(chest, el) + bone(el, wr, 7) + bone(chest, el2) + bone(el2, wr2, 7)
        + bone(hip, k1) + bone(k1, f1, 8) + bone(hip, k2) + bone(k2, f2, 8)
        + `<circle cx="${head[0]}" cy="${head[1]}" r="18"/>` + [hip, chest, el, wr, el2, wr2, k1, k2].map(j).join('');
    },
  },
  // 14 nexu-io/openmotion: a reference clip splits into editable layers with keyframes
  {
    svg: u => wrap(u, `<rect x="24" y="62" width="112" height="84" rx="10"/><path d="M68 88L96 104L68 120Z" fill="${PINK}"/>
<path d="M24 160H136" stroke="${DIM}" stroke-width="3"/><circle data-k="ph" cx="24" cy="160" r="6" fill="${INK}" stroke="none"/>
<path data-k="arr" d="M146 104H168M160 96L170 104L160 112" fill="none" stroke="${PINK}" stroke-width="5"/>
${[0, 1, 2].map(i => `<g data-k="l${i}"><rect x="178" y="${50 + i * 48}" width="102" height="36" rx="8"/>
<path d="M192 ${68 + i * 48}H${236 - i * 12}" stroke="${DIM}" stroke-width="3"/><path data-k="k${i}" d="M0 -8L8 0L0 8L-8 0Z" fill="${PINK}" stroke-width="2.5"/></g>`).join('')}
<path d="M178 236H280" stroke="${DIM}" stroke-width="3"/><path d="M24 236H136" stroke="${DIM}" stroke-width="3"/>`, '',
`<text x="24" y="224" ${MONO} font-size="16" fill="${DIM}">ref.mp4</text><text x="178" y="224" ${MONO} font-size="16" fill="${DIM}">layers</text>`),
    upd(r, t) {
      const p = (t % 2.4) / 2.4;
      K(r, 'ph').setAttribute('cx', (24 + 112 * p).toFixed(1));
      K(r, 'arr').setAttribute('transform', `translate(${(4 * Math.sin(t * 6)).toFixed(2)} 0)`);
      for (let i = 0; i < 3; i++) {
        const d = seg(p, 0.1 + i * 0.12, 0.3 + i * 0.12) * (p > 0.9 ? 1 - seg(p, 0.9, 1) : 1);
        K(r, 'l' + i).setAttribute('transform', `translate(${((1 - d) * -40).toFixed(1)} 0)`); K(r, 'l' + i).setAttribute('opacity', d.toFixed(3));
        K(r, 'k' + i).setAttribute('transform', `translate(${(250 + 14 * Math.sin(t * 3 + i)).toFixed(1)} ${68 + i * 48})`);
      }
    },
  },
  // 15 patch-gg/pixelfx: a pixel-art flame flickering on a log, pixel sparks rising
  {
    svg: u => wrap(u, `<rect x="74" y="232" width="152" height="26" rx="6"/><path d="M96 245H130M150 245H196" stroke="${DIM}" stroke-width="3"/>
<g data-k="fire" stroke="none"></g>`),
    upd(r, t) {
      const f = Math.floor(t * 10), px = 12, cols = 9, base = 220, out = [];
      for (let c = 0; c < cols; c++) {
        const centre = 1 - Math.abs(c - 4) / 4.6, h = Math.max(1, Math.round(9 * centre + 2 * Math.sin(f * 1.7 + c * 2.3)));
        for (let k = 0; k < h; k++) {
          const col = k < h * 0.45 ? '#C2187A' : k < h * 0.8 ? '#FF3EA5' : '#FFB547';
          out.push(`<rect x="${96 + c * px * 1.0 + 0}" y="${base - (k + 1) * px}" width="${px - 1}" height="${px - 1}" fill="${col}"/>`);
        }
      }
      for (let s = 0; s < 4; s++) { const ph = ((t * 0.8 + s * 0.27) % 1), x = 110 + ((s * 37) % 80), y = 120 - ph * 90;
        out.push(`<rect x="${(x + 6 * Math.sin(ph * 9)).toFixed(0)}" y="${y.toFixed(0)}" width="8" height="8" fill="#FFB547" opacity="${(1 - ph).toFixed(2)}"/>`); }
      K(r, 'fire').innerHTML = out.join('');
    },
  },
  // 16 bangtutorial/bang-motion: kinetic type, letters slam in one by one and settle
  {
    svg: u => wrap(u, `${'MOVE'.split('').map((ch, i) => `<g data-k="g${i}"><text x="0" y="0" ${HEAD} font-size="64" text-anchor="middle" fill="${i === 3 ? PINK : PANEL}" stroke="${INK}" stroke-width="3.5" paint-order="stroke">${ch}</text></g>`).join('')}
<path data-k="ul" d="M44 206H256" stroke="${PINK}" stroke-width="7" pathLength="1" stroke-dasharray="1"/>
<path d="M44 246H170" stroke="${DIM}" stroke-width="3"/><path d="M44 266H132" stroke="${DIM}" stroke-width="3"/>`),
    upd(r, t) {
      const p = (t % 2.6) / 2.6, xs = [64, 124, 186, 244];
      for (let i = 0; i < 4; i++) {
        const a = seg(p, 0.05 + i * 0.09, 0.2 + i * 0.09), o = p > 0.9 ? 1 - seg(p, 0.9, 1) : 1;
        const y = 176 - (1 - a) * 90 + Math.sin(a * Math.PI) * 10, sc = 0.6 + 0.4 * a, rot = (1 - a) * (i % 2 ? 18 : -18);
        const g = K(r, 'g' + i); g.setAttribute('transform', `translate(${xs[i]} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`); g.setAttribute('opacity', (Math.min(1, a * 2) * o).toFixed(3));
      }
      K(r, 'ul').setAttribute('stroke-dashoffset', (1 - seg(p, 0.45, 0.62) * (p > 0.9 ? 1 - seg(p, 0.9, 1) : 1)).toFixed(3));
    },
  },
  // 17 kajisho5/ffmpeg-skill: a terminal runs the editor, a clip gets trimmed on a strip
  {
    svg: u => wrap(u, `<rect x="22" y="34" width="256" height="120" rx="12"/><path d="M22 64H278" stroke-width="3"/>
<circle cx="42" cy="49" r="5" fill="${PINK}" stroke="none"/><circle cx="58" cy="49" r="5" fill="${DIM}" stroke="none"/><circle cx="74" cy="49" r="5" fill="${DIM}" stroke="none"/>
<text data-k="cmd" x="40" y="100" ${MONO} font-size="17" fill="${INK}" stroke="none">$</text>
<text data-k="ok" x="40" y="132" ${MONO} font-size="15" fill="${DIM}" stroke="none">checked ✓</text>
<rect x="22" y="190" width="256" height="64" rx="8"/>
${Array.from({ length: 7 }, (_, i) => `<rect x="${34 + i * 35}" y="202" width="27" height="40" rx="4" fill="none" stroke="${DIM}" stroke-width="2.5"/>`).join('')}
<rect data-k="sel" x="104" y="186" width="96" height="72" rx="8" fill="none" stroke="${PINK}" stroke-width="5"/>`),
    upd(r, t) {
      const p = (t % 3) / 3, full = '$ npx ffmpeg-skill', n = 2 + Math.round(seg(p, 0.02, 0.36) * (full.length - 2));
      const c = K(r, 'cmd'), s = full.slice(0, n) + (p < 0.38 ? '_' : ''); if (c.textContent !== s) c.textContent = s;
      K(r, 'ok').setAttribute('opacity', p > 0.78 && p < 0.97 ? 1 : 0);
      const a = seg(p, 0.42, 0.62), b = seg(p, 0.62, 0.78), sel = K(r, 'sel');
      sel.setAttribute('x', (34 + a * 70).toFixed(1)); sel.setAttribute('width', (250 - a * 70 - b * 110).toFixed(1));
    },
  },
  // 18 NiazMorshed2007/reanimate: the rebuilt motion curve converges on the original until they match
  {
    svg: u => wrap(u, `<rect x="30" y="40" width="240" height="190" rx="12"/>
<path d="M50 206C118 206 150 64 250 64" fill="none" stroke="${DIM}" stroke-width="4" stroke-dasharray="9 8"/>
<path data-k="copy" fill="none" stroke="${PINK}" stroke-width="4.5"/>
<g data-k="badge"><circle r="22" fill="${OK}"/><path d="M-9 0L-3 7L10 -7" fill="none" stroke="${PANEL}" stroke-width="5"/></g>`, '',
`<text x="34" y="268" ${MONO} font-size="17" fill="${DIM}">original</text><text x="150" y="268" ${MONO} font-size="17" fill="${PINK}">rebuild</text>`),
    upd(r, t) {
      const p = (t % 2.8) / 2.8, rounds = Math.min(3, Math.floor(p / 0.22)), k = [1, 0.55, 0.25, 0][rounds] * (1 - 0.3 * seg(p % 0.22 / 0.22, 0, 1));
      const c1x = 118 + 60 * k, c1y = 206 - 70 * k, c2x = 150 - 40 * k, c2y = 64 + 90 * k;
      K(r, 'copy').setAttribute('d', `M50 206C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} 250 64`);
      const b = p > 0.7 ? (p < 0.76 ? 0.6 + 0.4 * seg(p, 0.7, 0.76) : 1) : 0;
      K(r, 'badge').setAttribute('transform', `translate(240 196) scale(${b.toFixed(3)})`);
    },
  },
  // 19 Tonejs/Tone.js: a synth keyboard, keys press on the beat, the waveform above follows the note
  {
    svg: u => wrap(u, `<rect x="30" y="40" width="240" height="104" rx="12"/>
<path data-k="wave" fill="none" stroke="${PINK}" stroke-width="4"/>
<rect x="30" y="168" width="240" height="96" rx="10"/>
<g data-k="keys"></g>`),
    upd(r, t) {
      const B = 0.549, n = Math.floor(t / B), ph = (t % B) / B, seq = [0, 4, 2, 5, 3, 6, 1, 4], k = seq[n % seq.length], hit = Math.max(0, 1 - ph * 2.2);
      const keys = []; for (let i = 0; i < 7; i++) { const on = i === k; keys.push(`<rect x="${40 + i * 32.5}" y="${178 + (on ? 4 * hit : 0)}" width="28" height="76" rx="5" fill="${on && hit > 0 ? PINK : PANEL}"/>`); }
      for (const i of [0, 1, 3, 4, 5]) keys.push(`<rect x="${62 + i * 32.5}" y="178" width="18" height="44" rx="4" fill="${INK}" stroke-width="2.5"/>`);
      K(r, 'keys').innerHTML = keys.join('');
      const f = 2 + k * 0.6, a = 10 + 26 * hit, pts = [];
      for (let x = 0; x <= 200; x += 5) pts.push(`${x ? 'L' : 'M'}${(50 + x).toFixed(0)} ${(92 - a * Math.sin(x / 200 * f * Math.PI * 2 + t * 6) * Math.sin(x / 200 * Math.PI)).toFixed(1)}`);
      K(r, 'wave').setAttribute('d', pts.join(''));
    },
  },
  // 20 dimforge/rapier: a ball drops and bounces with real-looking decay, a crate stack takes the hit
  {
    svg: u => wrap(u, `<path d="M24 252H276" stroke-width="4"/>
<g data-k="stack"><rect x="196" y="204" width="46" height="46" rx="6"/><rect x="196" y="158" width="46" height="46" rx="6"/><rect data-k="top" x="196" y="112" width="46" height="46" rx="6" fill="${PINK}"/></g>
<ellipse data-k="sh" cx="0" cy="254" rx="26" ry="5" fill="${DIM}" stroke="none" opacity=".5"/>
<g data-k="ball"><circle r="24" fill="${INK}"/><path d="M-24 0A24 24 0 0 0 24 0" fill="none" stroke="${PANEL}" stroke-width="3"/></g>`),
    upd(r, t) {
      const p = (t % 2.6) / 2.6, x = 54 + 128 * Math.min(1, p / 0.62), T = p * 2.6;
      let y = 228, h = 0; const bounces = [[0, 0.5, 170], [0.5, 0.86, 90], [0.86, 1.12, 44], [1.12, 1.3, 18]];
      for (const [a, b, H] of bounces) if (T >= a && T < b) { const q = (T - a) / (b - a); h = H * 4 * q * (1 - q); if (a === 0) h = 170 * (1 - q * q); }
      y = 228 - h; const sq = h < 4 && T < 1.3 ? 0.82 : 1;
      K(r, 'ball').setAttribute('transform', `translate(${x.toFixed(1)} ${(y + 24 * (1 - sq)).toFixed(1)}) scale(${(2 - sq).toFixed(2)} ${sq})`);
      K(r, 'sh').setAttribute('cx', x.toFixed(1)); K(r, 'sh').setAttribute('rx', (14 + 14 * (1 - h / 170)).toFixed(1));
      const hit = clamp((T - 1.6) / 0.35), fall = T > 1.6 ? hit : 0;
      K(r, 'top').setAttribute('transform', `rotate(${(fall * 72).toFixed(1)} 242 158) translate(${(fall * 10).toFixed(1)} ${(fall * fall * 60).toFixed(1)})`);
      K(r, 'top').setAttribute('opacity', (1 - clamp((T - 2.2) / 0.2) + clamp((T - 2.45) / 0.1)).toFixed(2));
    },
  },
  // 21 pmndrs/postprocessing: one scene, a divider sweeps across and adds bloom, vignette and grain
  {
    svg: u => wrap(u, `<rect x="30" y="44" width="240" height="190" rx="12"/>
<path d="M30 200L92 142L130 176L188 118L270 192V222Q270 234 258 234H42Q30 234 30 222Z" fill="${PANEL}" stroke-width="3.5"/>
<circle cx="150" cy="104" r="26" fill="none"/>
<g clip-path="url(#c${u})" data-k="fx" stroke="none">
<circle cx="150" cy="104" r="58" fill="${PINK}" opacity=".12"/><circle cx="150" cy="104" r="42" fill="${PINK}" opacity=".22"/><circle cx="150" cy="104" r="26" fill="${PINK}"/>
<rect x="30" y="44" width="240" height="190" fill="none" stroke="#050507" stroke-width="34" opacity=".55"/>
<g data-k="grain"></g></g>
<path data-k="div" d="M0 36V242" stroke="${INK}" stroke-width="4"/>`, `<clipPath id="c${u}"><rect data-k="clip" x="0" y="44" width="0" height="190"/></clipPath>`,
`<text x="34" y="268" ${MONO} font-size="17" fill="${DIM}">raw</text><text x="172" y="268" ${MONO} font-size="17" fill="${PINK}">film look</text>`),
    upd(r, t) {
      const p = (t % 2.4) / 2.4, e = p < 0.5 ? ease(p / 0.5) : p < 0.85 ? 1 : 1 - ease((p - 0.85) / 0.15), x = 270 - 240 * e;
      K(r, 'clip').setAttribute('x', x.toFixed(1)); K(r, 'clip').setAttribute('width', (270 - x).toFixed(1));
      K(r, 'div').setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
      const f = Math.floor(t * 12), g = [];
      for (let i = 0; i < 26; i++) { const a = Math.sin(f * 12.9 + i * 78.2) * 43758.5, b = Math.sin(f * 4.1 + i * 39.3) * 24634.6;
        g.push(`<rect x="${(40 + (a - Math.floor(a)) * 220).toFixed(0)}" y="${(54 + (b - Math.floor(b)) * 170).toFixed(0)}" width="3" height="3" fill="${INK}" opacity=".35"/>`); }
      K(r, 'grain').innerHTML = g.join('');
    },
  },
  // 22 iart-ai/motion-skills: a title card types in, chart bars grow and a lower third slides under
  {
    svg: u => wrap(u, `<rect x="30" y="40" width="240" height="200" rx="12"/>
<rect data-k="t1" x="52" y="62" width="0" height="14" rx="7" fill="${INK}" stroke="none"/><rect data-k="t2" x="52" y="86" width="0" height="10" rx="5" fill="${DIM}" stroke="none"/>
<path d="M52 196H248" stroke="${DIM}" stroke-width="2.5"/>
<g data-k="bars" stroke-width="3"></g>
<g data-k="lt"><rect x="0" y="208" width="150" height="22" rx="6" fill="${PINK}" stroke-width="3"/><path d="M14 219H104" stroke="${PANEL}" stroke-width="4"/></g>`),
    upd(r, t) {
      const p = (t % 2.6) / 2.6, out = 1 - seg(p, 0.86, 0.98);
      K(r, 't1').setAttribute('width', (140 * seg(p, 0, 0.18) * out).toFixed(1));
      K(r, 't2').setAttribute('width', (96 * seg(p, 0.08, 0.26) * out).toFixed(1));
      const H = [46, 70, 58, 92, 80], b = [];
      H.forEach((h, i) => { const v = h * seg(p, 0.18 + i * 0.06, 0.4 + i * 0.06) * out; if (v > 1) b.push(`<rect x="${62 + i * 37}" y="${(194 - v).toFixed(1)}" width="26" height="${v.toFixed(1)}" rx="4" fill="${i === 3 ? PINK : PANEL}"/>`); });
      K(r, 'bars').innerHTML = b.join('');
      K(r, 'lt').setAttribute('transform', `translate(${(-160 + 200 * seg(p, 0.5, 0.66) * out).toFixed(1)} 0)`);
    },
  },
];
