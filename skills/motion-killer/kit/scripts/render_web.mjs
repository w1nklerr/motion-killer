#!/usr/bin/env node
/**
 * Deterministic frame-by-frame renderer for HTML / GSAP / Three.js / Canvas / SVG pages.
 *
 * Page contract (see templates/web-gsap-three):
 *   window.__videolab = {
 *     width, height, fps, duration,           // composition settings
 *     ready: Promise,                          // optional: resolve when assets/fonts are loaded
 *     seek(t) => void | Promise,               // draw the exact state at time t (seconds)
 *     cues: [{ t, sfx, gain_db, pan, ... }]    // optional: audio events derived from the timeline
 *   }
 * Nothing may depend on wall-clock time: every animation is driven by seek(t).
 *
 * Usage:
 *   node scripts/render_web.mjs projects/demo -o output/demo/video.mp4 [--fps 30] [--scale 1]
 *        [--start 0] [--end <dur>] [--workers 2] [--crf 16] [--audio mix.wav] [--still 2.5 --png out.png] [--cues-only]
 * Preview: --scale 0.5 --fps 15 --crf 26   (fast, for review)
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const argv = process.argv.slice(2);
const opt = (k, d) => { let i = argv.indexOf('--' + k); if (i < 0 && k.length === 1) i = argv.indexOf('-' + k); return i >= 0 ? argv[i + 1] : d; };
const target = path.resolve(argv.find((a, i) => !a.startsWith('-') && (i === 0 || !argv[i - 1].startsWith('-'))) || '.');
const root = fs.statSync(target).isDirectory() ? target : path.dirname(target);
const entry = fs.statSync(target).isDirectory() ? 'index.html' : path.basename(target);
const out = path.resolve(opt('o', opt('out', path.join(root, 'out.mp4'))));
const scale = parseFloat(opt('scale', '1'));
const crf = opt('crf', '16');
const workers = parseInt(opt('workers', String(Math.max(1, Math.min(3, os.cpus().length - 1)))));
const audio = opt('audio');
const still = opt('still');

const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' },
  configFile: false, optimizeDeps: { force: false } });
await server.listen();
const url = `http://127.0.0.1:${server.config.server.port || server.httpServer.address().port}/${entry}`;

const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
  '--use-gl=angle', '--use-angle=swiftshader', '--disable-background-timer-throttling', '--hide-scrollbars'] });

async function openPage() {
  const probe = await browser.newPage();
  await probe.goto(url, { waitUntil: 'load' });
  await probe.waitForFunction(() => window.__videolab, null, { timeout: 60000 });
  const meta = await probe.evaluate(async () => { const v = window.__videolab; if (v.ready) await v.ready; await document.fonts.ready;
    return { width: v.width, height: v.height, fps: v.fps, duration: v.duration, cues: v.cues || [] }; });
  await probe.close();
  return meta;
}
const meta = await openPage();
const fps = parseFloat(opt('fps', meta.fps || 30));
const t0 = parseFloat(opt('start', '0')), t1 = parseFloat(opt('end', meta.duration));
const total = Math.round((t1 - t0) * fps);
fs.mkdirSync(path.dirname(out), { recursive: true });

async function newRenderPage() {
  const ctx = await browser.newContext({ viewport: { width: meta.width, height: meta.height }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('[page error]', e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__videolab);
  await page.evaluate(async () => { const v = window.__videolab; if (v.ready) await v.ready; await document.fonts.ready; });
  return page;
}
async function frameAt(page, t, type = 'jpeg') {
  await page.evaluate(async (t) => { await window.__videolab.seek(t); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, t);
  return page.screenshot({ type, quality: type === 'jpeg' ? 95 : undefined, animations: 'disabled', caret: 'hide' });
}

if (argv.includes('--cues-only')) {
  // only export the timeline's audio cues (fast, no frames)
} else if (still !== undefined) {
  const page = await newRenderPage();
  const png = opt('png', out.replace(/\.mp4$/, '') + `_t${still}.png`);
  fs.writeFileSync(png, await frameAt(page, parseFloat(still), 'png'));
  console.log('still ->', png);
} else {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-render-'));
  const per = Math.ceil(total / workers); const started = Date.now(); let done = 0;
  const segs = await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const a = w * per, b = Math.min(total, a + per); if (a >= b) return null;
    const seg = path.join(tmp, `seg${w}.mp4`); const page = await newRenderPage();
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p', '-threads', '2', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = a; f < b; f++) {
      const buf = await frameAt(page, t0 + f / fps);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (++done % Math.max(1, Math.round(fps)) === 0) process.stdout.write(`\r  frames ${done}/${total}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise((r, j) => ff.on('close', c => c === 0 ? r() : j(new Error('ffmpeg ' + c))));
    return seg;
  }));
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, segs.filter(Boolean).map(s => `file '${s}'`).join('\n'));
  const silent = audio ? path.join(tmp, 'video.mp4') : out;
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', silent]);
  if (audio) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', silent, '-i', path.resolve(audio), '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-t', String(t1 - t0), '-movflags', '+faststart', out]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\nrendered ${total} frames @ ${fps}fps ${Math.floor(meta.width * scale / 2) * 2}x${Math.floor(meta.height * scale / 2) * 2} in ${((Date.now() - started) / 1000).toFixed(1)}s -> ${out}`);
}
if (meta.cues.length) {
  const cuesOut = opt('cues-out', out.replace(/\.(mp4|png)$/, '') + '.cues.json');
  fs.writeFileSync(cuesOut, JSON.stringify({ duration: meta.duration, cues: meta.cues }, null, 1));
  console.log('timeline audio cues ->', cuesOut);
}
await browser.close(); await server.close();
