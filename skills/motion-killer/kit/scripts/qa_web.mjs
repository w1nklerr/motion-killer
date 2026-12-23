#!/usr/bin/env node
/**
 * Browser QA for a web composition (Playwright), run before rendering.
 * Samples the timeline and fails on: text overlapping other text, text outside the frame, clipped text,
 * fonts that fell back to a system font, page errors, and an invalid __videolab contract.
 *   node scripts/qa_web.mjs projects/<p>/src [--samples 16] [--out report.json]
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const root = path.resolve(argv[0] || '.');
const samples = parseInt(opt('samples', '16'));
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' }, configFile: false });
await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/index.html`;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], warnings = [], pageErrors = [];
const page = await browser.newPage();
page.on('pageerror', e => pageErrors.push(e.message));
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__videolab, null, { timeout: 60000 });
const meta = await page.evaluate(async () => { const v = window.__videolab; if (v.ready) await v.ready; await document.fonts.ready;
  return { width: v.width, height: v.height, fps: v.fps, duration: v.duration, hasSeek: typeof v.seek === 'function', cues: (v.cues || []).length }; });
await page.setViewportSize({ width: meta.width, height: meta.height });
for (const k of ['width', 'height', 'fps', 'duration']) if (!(meta[k] > 0)) errors.push(`__videolab.${k} missing or invalid`);
if (!meta.hasSeek) errors.push('__videolab.seek(t) missing');
if (!meta.cues) warnings.push('no timeline audio cues: sound will be music only');

for (let i = 0; i <= samples; i++) {
  const t = Math.min(meta.duration - 1e-3, (meta.duration * i) / samples);
  const r = await page.evaluate(async (t) => {
    await window.__videolab.seek(t); await new Promise(r => requestAnimationFrame(() => r()));
    const W = window.__videolab.width, H = window.__videolab.height;
    const vis = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false; } return true; };
    const texts = [...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && vis(e));
    // clip each text box by its ancestors' overflow (text scrolled out of a clipped panel is not on screen)
    const clipOf = e => { let L = -1e9, T = -1e9, R = 1e9, B = 1e9;
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a);
        if (cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const r = a.getBoundingClientRect();
          L = Math.max(L, r.left); T = Math.max(T, r.top); R = Math.min(R, r.right); B = Math.min(B, r.bottom); } }
      return { L, T, R, B }; };
    const boxes = texts.map(e => { const rg = document.createRange(); rg.selectNodeContents(e); const r0 = rg.getBoundingClientRect(), c = clipOf(e);
      const l = Math.max(r0.left, c.L), t = Math.max(r0.top, c.T), r = Math.min(r0.right, c.R), bt = Math.min(r0.bottom, c.B);
      const b = r > l && bt > t ? { left: l, top: t, right: r, bottom: bt, width: r - l, height: bt - t } : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
      return { el: e, id: e.id || e.className || e.tagName, text: e.textContent.trim().slice(0, 40), b, font: getComputedStyle(e).fontFamily,
        weight: getComputedStyle(e).fontWeight, size: getComputedStyle(e).fontSize, clipped: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' }; });
    const out = { errors: [], warnings: [], fonts: [] };
    for (const x of boxes) {
      const { b } = x;
      if (b.width && (b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1)) out.errors.push(`text outside frame: "${x.text}"`);
      if (x.clipped) out.warnings.push(`text clipped: "${x.text}"`);
      const fam = x.font.split(',')[0].replace(/["']/g, '').trim();
      if (!document.fonts.check(`${x.weight} ${x.size} "${fam}"`)) out.errors.push(`font not loaded: ${fam} ${x.weight} for "${x.text}"`);
      out.fonts.push(`${fam} ${x.weight}`);
    }
    // text over opaque 3D/canvas pixels (canvases must use preserveDrawingBuffer and a transparent clear)
    for (const cv of document.querySelectorAll('canvas')) {
      const cb = cv.getBoundingClientRect(); if (!cb.width || !vis(cv)) continue;
      const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
      const ctx = off.getContext('2d'); try { ctx.drawImage(cv, 0, 0); } catch { continue; }
      const sx = cv.width / cb.width, sy = cv.height / cb.height;
      for (const x of boxes) {
        // callouts (data-callout) carry their own opaque background, so they may sit over 3D content;
        // they are still checked for bounds, fonts and overlaps with other text
        if (x.el.closest('[data-callout]')) { const bg = getComputedStyle(x.el.closest('[data-callout]')).backgroundColor.match(/[\d.]+/g) || [];
          if ((bg.length === 4 ? +bg[3] : bg.length === 3 ? 1 : 0) >= 0.7) continue; }
        // sample only where the text box actually overlaps the canvas (text beside a canvas is fine)
        const L = Math.max(x.b.left, cb.left), T = Math.max(x.b.top, cb.top), R = Math.min(x.b.right, cb.right), B = Math.min(x.b.bottom, cb.bottom);
        if (R - L < 2 || B - T < 2) continue;
        const l = (L - cb.left) * sx, t2 = (T - cb.top) * sy, w = Math.max(1, Math.floor((R - L) * sx)), h = Math.max(1, Math.floor((B - T) * sy));
        const d = ctx.getImageData(l, t2, w, h).data; let hit = 0;
        for (let k = 3; k < d.length; k += 4) if (d[k] > 160) hit++;
        if (hit / (d.length / 4) > 0.02) out.errors.push(`text over 3D/canvas content: "${x.text}" (${(100 * hit / (d.length / 4)).toFixed(1)}% covered)`);
      }
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = boxes[i], B = boxes[j]; if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      const ix = Math.max(0, Math.min(A.b.right, B.b.right) - Math.max(A.b.left, B.b.left));
      const iy = Math.max(0, Math.min(A.b.bottom, B.b.bottom) - Math.max(A.b.top, B.b.top));
      const small = Math.min(A.b.width * A.b.height, B.b.width * B.b.height);
      if (small > 0 && ix * iy > 0.04 * small) out.errors.push(`text overlap: "${A.text}" x "${B.text}"`);
    }
    return out;
  }, t);
  r.errors.forEach(e => errors.push(`t=${t.toFixed(2)}s ${e}`)); r.warnings.forEach(w => warnings.push(`t=${t.toFixed(2)}s ${w}`));
  if (i === samples) meta.fonts = [...new Set(r.fonts)];
}
pageErrors.forEach(e => errors.push('page error: ' + e));
const uniq = a => [...new Set(a)];
const report = { composition: root, ...meta, pass: errors.length === 0, errors: uniq(errors), warnings: uniq(warnings) };
if (opt('out')) fs.writeFileSync(opt('out'), JSON.stringify(report, null, 1));
console.log(`browser QA ${report.pass ? 'PASS' : 'FAIL'}: ${meta.width}x${meta.height} @${meta.fps}fps ${meta.duration}s, ${meta.cues} cues, fonts: ${(meta.fonts || []).join(', ')}`);
report.errors.slice(0, 20).forEach(e => console.log('  [FAIL] ' + e)); report.warnings.slice(0, 10).forEach(w => console.log('  [WARN] ' + w));
await browser.close(); await server.close();
process.exit(report.pass ? 0 : 1);
