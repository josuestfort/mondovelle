// Random numbers that can be repeated: the same start gives the same cards, tiles and boards on every device.
export const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const shuffle = (list, rand = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** A fair number from 1 to 6, from the device's own source of chance. */
export const roll = () => { const c = globalThis.crypto; if (!c?.getRandomValues) return 1 + Math.floor(Math.random() * 6); const b = new Uint8Array(1); do c.getRandomValues(b); while (b[0] > 251); return 1 + b[0] % 6; };
