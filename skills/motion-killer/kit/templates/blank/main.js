// motion-killer blank template: GSAP timeline + Three.js scene, seekable frame by frame.
// Created per project by scripts/new_project.sh (size/fps/duration come from ../project.json).
// Render: scripts/produce.sh projects/<project> --preview   (then without --preview after approval)
import * as THREE from 'three';
import gsap from 'gsap';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import './brand/brand.css';
import './style.css';
import { BRAND } from './brand/brand.js';

const cfg = Object.values(import.meta.glob('../project.json', { eager: true }))[0]?.default ?? {};
const W = cfg.width ?? 1080, H = cfg.height ?? 1350, FPS = cfg.fps ?? 60, DURATION = cfg.duration ?? 2.5;
const stage = document.getElementById('stage');
Object.assign(stage.style, { width: W + 'px', height: H + 'px' });
document.body.style.width = W + 'px'; document.body.style.height = H + 'px';

// ------------------------------------------------------------------ renderer / scene
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;  // Neutral keeps object hues (coral stays coral)
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
const camera = new THREE.PerspectiveCamera(28, W / H, 0.1, 100);

// neutral light so object colours stay true (the pink lives in the design, not in the light)
scene.add(new THREE.HemisphereLight(0xffffff, 0x202024, 0.35));
const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(3.5, 7, 4.5); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 }); scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(-4, 3, -5); scene.add(rim);

// ------------------------------------------------------------------ materials
const M = {
  coral: new THREE.MeshPhysicalMaterial({ color: BRAND.coral, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.18 }),
  graphite: new THREE.MeshPhysicalMaterial({ color: BRAND.graphite, roughness: 0.45, metalness: 0.2 }),
  alu: new THREE.MeshPhysicalMaterial({ color: BRAND.aluminium, roughness: 0.28, metalness: 1.0 }),
  visor: new THREE.MeshPhysicalMaterial({ color: 0x050507, roughness: 0.06, metalness: 0.4, clearcoat: 1 }),
  eye: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf2f2ee, emissiveIntensity: 1.4 }),
  led: new THREE.MeshStandardMaterial({ color: BRAND.pink, emissive: BRAND.pink, emissiveIntensity: 0.9 }),
};
const mesh = (g, m, p = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.castShadow = o.receiveShadow = true; return o; };

// ------------------------------------------------------------------ pedestal (machined aluminium, lathe profile with chamfers)
const prof = [[0, 0], [1.25, 0], [1.32, 0.04], [1.32, 0.2], [1.26, 0.26], [0, 0.26]].map(([x, y]) => new THREE.Vector2(x, y));
const pedestal = mesh(new THREE.LatheGeometry(prof, 96), M.alu); scene.add(pedestal);
const ring = mesh(new THREE.TorusGeometry(1.1, 0.012, 12, 128), M.led, [0, 0.262, 0]); ring.rotation.x = Math.PI / 2; scene.add(ring);
const pulse = mesh(new THREE.TorusGeometry(1.1, 0.02, 12, 128), new THREE.MeshBasicMaterial({ color: BRAND.pink, transparent: true, opacity: 0 }), [0, 0.27, 0]);
pulse.rotation.x = Math.PI / 2; pulse.castShadow = false; scene.add(pulse);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.55 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ------------------------------------------------------------------ coral mascot (hierarchical rig)
const bot = new THREE.Group(); const root = new THREE.Group(); root.add(bot); root.position.y = 0.26; scene.add(root);
const hips = new THREE.Group(); hips.position.y = 0.62; bot.add(hips);
for (const s of [-1, 1]) {
  const leg = mesh(new THREE.CapsuleGeometry(0.12, 0.34, 8, 24), M.graphite, [s * 0.24, -0.33, 0]); hips.add(leg);
  const foot = mesh(new RoundedBoxGeometry(0.34, 0.14, 0.46, 4, 0.06), M.coral, [s * 0.24, -0.55, 0.06]); hips.add(foot);
}
const torso = new THREE.Group(); torso.position.y = 0.5; hips.add(torso);
torso.add(mesh(new RoundedBoxGeometry(1.05, 0.95, 0.72, 6, 0.2), M.coral));
const panel = mesh(new RoundedBoxGeometry(0.62, 0.34, 0.06, 4, 0.04), M.graphite, [0, -0.05, 0.36]); torso.add(panel);
[-0.17, 0, 0.17].forEach((x, i) => { const l = mesh(new THREE.SphereGeometry(0.035, 16, 12), i === 1 ? M.led : M.eye, [x, -0.05, 0.4]); l.name = 'led' + i; torso.add(l); });
const arms = [];
for (const s of [-1, 1]) {
  const shoulder = new THREE.Group(); shoulder.position.set(s * 0.62, 0.22, 0); torso.add(shoulder);
  shoulder.add(mesh(new THREE.SphereGeometry(0.12, 24, 16), M.alu));
  const upper = mesh(new THREE.CapsuleGeometry(0.1, 0.36, 8, 20), M.coral, [0, -0.3, 0]); shoulder.add(upper);
  const hand = mesh(new THREE.SphereGeometry(0.13, 24, 16), M.graphite, [0, -0.6, 0]); shoulder.add(hand);
  shoulder.rotation.z = s * 0.12; arms.push(shoulder);
}
const neck = mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 32), M.alu, [0, 0.55, 0]); torso.add(neck);
const head = new THREE.Group(); head.position.y = 0.95; torso.add(head);
head.add(mesh(new RoundedBoxGeometry(0.96, 0.68, 0.74, 6, 0.22), M.coral));
head.add(mesh(new RoundedBoxGeometry(0.74, 0.36, 0.08, 5, 0.08), M.visor, [0, 0.02, 0.35]));
const eyes = [-0.16, 0.16].map(x => { const e = mesh(new THREE.CapsuleGeometry(0.045, 0.06, 6, 16), M.eye, [x, 0.03, 0.4]); head.add(e); return e; });
head.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 12), M.graphite, [0.22, 0.46, 0]));
head.add(mesh(new THREE.SphereGeometry(0.055, 20, 14), M.led, [0.22, 0.6, 0]));
for (const s of [-1, 1]) { const ear = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 32), M.alu, [s * 0.5, 0.02, 0]); ear.rotation.z = Math.PI / 2; head.add(ear); }

// ------------------------------------------------------------------ chips (real values only)
const chips = [[`${W} × ${H}`, 'px'], [`${FPS}`, 'fps'], ['48', 'kHz stereo']];
const chipEls = chips.map(([v, u]) => { const d = document.createElement('div'); d.className = 'vl-chip'; d.innerHTML = `<b>${v}</b> ${u}`; document.getElementById('chips').appendChild(d); return d; });

// ------------------------------------------------------------------ animation state + timeline
const S = { drop: 1.5, squash: 1, camAz: -0.38, camDist: 13.8, head: -0.5, wave: 0, blink: 1, pulse: 0 };
const cues = []; const cue = (t, sfx, o = {}) => cues.push({ t: +t.toFixed(4), sfx, ...o });
const LAND = 0.4;
const tl = gsap.timeline({ paused: true });
tl.to(S, { drop: 0, duration: LAND, ease: 'power2.in' }, 0)
  .to(S, { squash: 0.86, duration: 0.07, ease: 'power2.out' }, LAND)
  .to(S, { squash: 1, duration: 0.5, ease: 'elastic.out(1.1, 0.45)' }, LAND + 0.07)
  .to(S, { camAz: 0.32, camDist: 12.6, duration: DURATION, ease: 'sine.inOut' }, 0)
  .to(S, { head: 0.18, duration: 0.5, ease: 'power3.inOut' }, 0.8)
  .to(S, { wave: 1, duration: 0.7, ease: 'none' }, 1.05)
  .to(S, { blink: 0.1, duration: 0.06, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 1.7)
  .to(S, { pulse: 1, duration: 0.6, ease: 'power2.out' }, 1.9)
  .from('#brandmark', { y: -30, opacity: 0, duration: 0.45, ease: 'power3.out' }, 0.15)
  .from('#headline', { y: 40, opacity: 0, duration: 0.55, ease: 'power3.out' }, 0.55)
  .from('#body', { y: 30, opacity: 0, duration: 0.5, ease: 'power3.out' }, 0.75)
  .set({}, {}, DURATION);
chipEls.forEach((el, i) => { tl.from(el, { y: 24, opacity: 0, duration: 0.35, ease: 'back.out(2)' }, 1.2 + i * 0.15); cue(1.2 + i * 0.15, 'ui_click', { gain_db: -11, pan: -0.4 + i * 0.4 }); });

cue(LAND, 'whoosh_short', { gain_db: -12, align: 'end' });     // fall whoosh ends on contact
cue(LAND, 'land', { gain_db: -5, align: 'peak' });              // landing transient exactly on contact
cue(LAND + 0.02, 'mech_clank', { gain_db: -14, align: 'peak' });
cue(0.15, 'ui_hover', { gain_db: -16 });
cue(0.8, 'servo_motor', { gain_db: -20 });
cue(1.05, 'servo_motor', { gain_db: -22, rate: 1.15 });
cue(1.9, 'success', { gain_db: -9, duck: true });

function draw() {
  const a = S.camAz, d = S.camDist;
  camera.position.set(Math.sin(a) * d, 2.4, Math.cos(a) * d); camera.lookAt(0, 1.05, 0);
  camera.setViewOffset(W, H, 0, -H * 0.16, W, H);    // frame the bot below the headline block, above the chips
  root.position.y = 0.26 + S.drop;
  bot.scale.set(1 + (1 - S.squash) * 0.6, S.squash, 1 + (1 - S.squash) * 0.6);
  head.rotation.y = S.head; head.rotation.z = Math.sin(S.wave * Math.PI) * 0.06;
  arms[1].rotation.z = 0.12 + Math.sin(S.wave * Math.PI) * 2.2; arms[1].rotation.x = Math.sin(S.wave * Math.PI * 3) * 0.25 * Math.sin(S.wave * Math.PI);
  eyes.forEach(e => (e.scale.y = S.blink));
  pulse.scale.setScalar(1 + S.pulse * 0.35); pulse.material.opacity = S.pulse > 0 && S.pulse < 1 ? (1 - S.pulse) * 0.9 : 0;
  renderer.render(scene, camera);
}

window.__videolab = {
  width: W, height: H, fps: FPS, duration: DURATION, cues,
  ready: document.fonts.ready,
  seek(t) { tl.seek(t, false); draw(); },
};
window.__videolab.seek(0);
