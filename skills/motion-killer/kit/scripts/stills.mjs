#!/usr/bin/env node
// Render several stills of a web composition in one browser session (fast look-dev).
// usage: node scripts/stills.mjs <composition dir> <outdir> t1 t2 ... [--scale 0.5] [--debug]
import { createServer } from 'vite';
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
const argv = process.argv.slice(2); const flags = {}; const pos = [];
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { const k = argv[i].slice(2); flags[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else pos.push(argv[i]); }
const [root0, outDir, ...ts] = pos; const root = path.resolve(root0); fs.mkdirSync(outDir, { recursive: true });
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' }, configFile: false });
await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/index.html`;
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--hide-scrollbars'] });
const probe = await browser.newPage(); await probe.goto(url); await probe.waitForFunction(() => window.__videolab, null, { timeout: 90000 });
const meta = await probe.evaluate(async () => { const v = window.__videolab; await v.ready; await document.fonts.ready; return { width: v.width, height: v.height, debug: v.debug }; });
await probe.close();
const ctx = await browser.newContext({ viewport: { width: meta.width, height: meta.height }, deviceScaleFactor: parseFloat(flags.scale || 1) });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(url); await page.waitForFunction(() => window.__videolab, null, { timeout: 90000 }); await page.evaluate(async () => { await window.__videolab.ready; await document.fonts.ready; });
if (flags.debug) console.log(JSON.stringify(meta.debug));
for (const t of ts) {
  const t0 = Date.now(); await page.evaluate(async t => { await window.__videolab.seek(t); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, parseFloat(t));
  const f = path.join(outDir, `still_${String(t).padStart(5, '0')}.png`); await page.screenshot({ path: f }); console.log(f, Date.now() - t0, 'ms');
}
errs.forEach(e => console.log('[page error]', e));
await browser.close(); await server.close();
