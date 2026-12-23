// Default identity tokens (pink grid on black) for Three.js / Canvas (mirror of brand.css).
export const BRAND = {
  bg: 0x000000, ink: 0xf2f2ee, inkDim: 0x8b8b8b, shadow: 0x3a3a3a, panel: 0x0b0b0d,
  pink: 0xff3ea5, pinkSoft: 0xff8cc6, pinkDeep: 0xc2187a,
  coral: 0xff7a59, ok: 0x3ddc97, warn: 0xffb547,
  aluminium: 0xb9bcc2, graphite: 0x2a2b30,
};
// Seeded PRNG: compositions must never call Math.random()
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
